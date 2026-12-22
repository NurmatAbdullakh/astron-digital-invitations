import { createHash, timingSafeEqual } from "node:crypto";
import type { Queryable } from "@/server/invitations/repository";
import type { ClickConfig } from "./config";
import { lockOrderById, lockOrderByNumber, markPaidAndPublish, recordPaymentEvent, releaseOrder } from "./orders";

// Click SHOP API: Click calls Prepare (action 0) and then Complete (action 1) with
// form-encoded bodies signed by md5 over the shared secret. Verify field names and
// codes against the current official documentation during merchant onboarding.

export const ClickErrors = {
  success: { error: 0, error_note: "Success" },
  signFailed: { error: -1, error_note: "SIGN CHECK FAILED!" },
  wrongAmount: { error: -2, error_note: "Incorrect parameter amount" },
  actionNotFound: { error: -3, error_note: "Action not found" },
  alreadyPaid: { error: -4, error_note: "Already paid" },
  orderNotFound: { error: -5, error_note: "Order does not exist" },
  transactionNotFound: { error: -6, error_note: "Transaction does not exist" },
  badRequest: { error: -8, error_note: "Error in request from click" },
  cancelled: { error: -9, error_note: "Transaction cancelled" },
} as const;

type ClickError = (typeof ClickErrors)[keyof typeof ClickErrors];

export type ClickDeps = {
  config: ClickConfig;
  run: <T>(operation: (db: Queryable) => Promise<T>) => Promise<T>;
};

type ClickParams = Record<string, string>;

const md5 = (value: string) => createHash("md5").update(value, "utf8").digest("hex");

export function clickSignature(secret: string, p: ClickParams, action: 0 | 1) {
  const prepareId = action === 1 ? p.merchant_prepare_id ?? "" : "";
  return md5(`${p.click_trans_id}${p.service_id}${secret}${p.merchant_trans_id}${prepareId}${p.amount}${p.action}${p.sign_time}`);
}

function signatureMatches(expected: string, actual: string | undefined) {
  if (!actual || !/^[0-9a-f]{32}$/i.test(actual)) return false;
  return timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(actual.toLowerCase(), "hex"));
}

/** Click sends the amount in sum, possibly with decimals ("49000" or "49000.00"). */
export function clickAmountToMinor(amount: string | undefined) {
  if (!amount || !/^\d+(\.\d{1,2})?$/.test(amount)) return null;
  const [whole, fraction = ""] = amount.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}

export function buildClickPayUrl(config: ClickConfig, orderNumber: string, amountMinor: number, returnUrl: string) {
  const url = new URL(config.payUrl);
  url.searchParams.set("service_id", config.serviceId);
  url.searchParams.set("merchant_id", config.merchantId);
  url.searchParams.set("amount", (amountMinor / 100).toFixed(amountMinor % 100 ? 2 : 0));
  url.searchParams.set("transaction_param", orderNumber);
  url.searchParams.set("return_url", returnUrl);
  return url.toString();
}

type PaymentRow = { id: string; order_id: string; status: string; merchant_seq: string; amount_minor: string };

async function lockClickPayment(db: Queryable, clickTransId: string) {
  const result = await db.query<PaymentRow>(
    `SELECT id, order_id, status, merchant_seq, amount_minor FROM payments
      WHERE provider = 'click' AND provider_transaction_id = $1 FOR UPDATE`,
    [clickTransId],
  );
  return result.rows[0] ?? null;
}

type Outcome = { error: ClickError; prepareId?: string; confirmId?: string; paymentId?: string };

async function prepare(db: Queryable, p: ClickParams): Promise<Outcome> {
  const existing = await lockClickPayment(db, p.click_trans_id);
  if (existing) {
    if (existing.status === "cancelled" || existing.status === "failed") return { error: ClickErrors.cancelled, paymentId: existing.id };
    if (existing.status === "succeeded") return { error: ClickErrors.alreadyPaid, paymentId: existing.id };
    return { error: ClickErrors.success, prepareId: existing.merchant_seq, paymentId: existing.id };
  }
  const order = await lockOrderByNumber(db, p.merchant_trans_id);
  if (!order) return { error: ClickErrors.orderNotFound };
  if (order.status === "paid") return { error: ClickErrors.alreadyPaid };
  if (order.status !== "pending_payment" || !order.invitationComplete) return { error: ClickErrors.orderNotFound };
  if (clickAmountToMinor(p.amount) !== order.amountMinor) return { error: ClickErrors.wrongAmount };

  const created = await db.query<{ id: string; merchant_seq: string }>(
    `INSERT INTO payments (order_id, provider, provider_transaction_id, idempotency_key, amount_minor, currency, status)
     VALUES ($1, 'click', $2, $3, $4, $5, 'pending') RETURNING id, merchant_seq`,
    [order.id, p.click_trans_id, `click:${p.click_trans_id}`, order.amountMinor, order.currency],
  );
  return { error: ClickErrors.success, prepareId: created.rows[0].merchant_seq, paymentId: created.rows[0].id };
}

async function complete(db: Queryable, p: ClickParams): Promise<Outcome> {
  const payment = await lockClickPayment(db, p.click_trans_id);
  if (!payment || payment.merchant_seq !== p.merchant_prepare_id) return { error: ClickErrors.transactionNotFound };
  const order = await lockOrderById(db, payment.order_id);
  if (!order || order.orderNumber !== p.merchant_trans_id) return { error: ClickErrors.orderNotFound, paymentId: payment.id };
  if (clickAmountToMinor(p.amount) !== Number(payment.amount_minor)) return { error: ClickErrors.wrongAmount, paymentId: payment.id };

  // A repeated Complete for the same, already confirmed transaction is answered the same way.
  if (payment.status === "succeeded") return { error: ClickErrors.success, confirmId: payment.merchant_seq, paymentId: payment.id };
  if (payment.status === "cancelled" || payment.status === "failed") return { error: ClickErrors.cancelled, paymentId: payment.id };

  const cancel = async (error: ClickError) => {
    await db.query(`UPDATE payments SET status = 'cancelled', cancelled_at = now(), updated_at = now() WHERE id = $1`, [payment.id]);
    await releaseOrder(db, order.id, "cancelled", "click");
    return { error, paymentId: payment.id };
  };

  // Click reports its own failure (e.g. insufficient funds) through `error` < 0.
  if (Number(p.error) < 0) return cancel(ClickErrors.cancelled);
  // Paid meanwhile through another payment: refuse instead of charging twice.
  if (order.status !== "pending_payment") return cancel(order.status === "paid" ? ClickErrors.alreadyPaid : ClickErrors.cancelled);

  await db.query(
    `UPDATE payments SET status = 'succeeded', verified_at = now(), performed_at = now(), updated_at = now() WHERE id = $1`,
    [payment.id],
  );
  await markPaidAndPublish(db, order.id, "click");
  return { error: ClickErrors.success, confirmId: payment.merchant_seq, paymentId: payment.id };
}

const REQUIRED = ["click_trans_id", "service_id", "merchant_trans_id", "amount", "action", "sign_time", "sign_string"] as const;

/** Handles a Click Prepare (action 0) or Complete (action 1) call; returns the JSON response body. */
export async function handleClickRequest(deps: ClickDeps, action: 0 | 1, rawBody: string) {
  const p: ClickParams = Object.fromEntries(new URLSearchParams(rawBody));
  const base = { click_trans_id: p.click_trans_id ?? null, merchant_trans_id: p.merchant_trans_id ?? null };
  const reply = (outcome: Outcome) => ({
    ...base,
    ...(action === 0 ? { merchant_prepare_id: outcome.prepareId ? Number(outcome.prepareId) : null } : { merchant_confirm_id: outcome.confirmId ? Number(outcome.confirmId) : null }),
    ...outcome.error,
  });

  if (REQUIRED.some((key) => !p[key]) || (action === 1 && !p.merchant_prepare_id)) return reply({ error: ClickErrors.badRequest });
  if (p.click_trans_id.length > 64 || !/^\d+$/.test(p.click_trans_id) || p.merchant_trans_id.length > 32) return reply({ error: ClickErrors.badRequest });
  if (!signatureMatches(clickSignature(deps.config.secretKey, p, action), p.sign_string)) return reply({ error: ClickErrors.signFailed });
  if (p.service_id !== deps.config.serviceId) return reply({ error: ClickErrors.badRequest });
  if (p.action !== String(action)) return reply({ error: ClickErrors.actionNotFound });

  const payloadSha256 = createHash("sha256").update(rawBody).digest("hex");
  const outcome = await deps.run(async (db) => {
    const result = action === 0 ? await prepare(db, p) : await complete(db, p);
    await recordPaymentEvent(db, {
      provider: "click", externalEventId: `${action === 0 ? "prepare" : "complete"}:${p.click_trans_id}:${payloadSha256.slice(0, 16)}`,
      paymentId: result.paymentId ?? null, eventType: action === 0 ? "Prepare" : "Complete", payloadSha256,
      status: result.error.error === 0 ? "processed" : "ignored", error: result.error.error === 0 ? undefined : String(result.error.error),
    });
    return result;
  });
  return reply(outcome);
}
