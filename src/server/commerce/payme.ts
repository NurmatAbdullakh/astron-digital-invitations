import { createHash, timingSafeEqual } from "node:crypto";
import type { Queryable } from "@/server/invitations/repository";
import type { PaymeConfig } from "./config";
import { lockOrderById, lockOrderByNumber, markPaidAndPublish, recordPaymentEvent, releaseOrder } from "./orders";

// Payme (Paycom) Merchant API, JSON-RPC 2.0. Payme calls this endpoint; it is the
// only source of truth for payment state. Verify method names, error codes and
// timeouts against the current official documentation during merchant onboarding.

export const PAYME_TRANSACTION_TIMEOUT_MS = 12 * 60 * 60 * 1000;

type Message = { ru: string; uz: string; en: string };
const m = (ru: string, uz: string, en: string): Message => ({ ru, uz, en });

export const PaymeErrors = {
  insufficientPrivilege: { code: -32504, message: m("Недостаточно привилегий", "Ruxsat yo‘q", "Insufficient privilege") },
  parse: { code: -32700, message: m("Ошибка разбора JSON", "JSON xato", "Parse error") },
  invalidRequest: { code: -32600, message: m("Неверный запрос", "Noto‘g‘ri so‘rov", "Invalid request") },
  methodNotFound: { code: -32601, message: m("Метод не найден", "Metod topilmadi", "Method not found") },
  wrongAmount: { code: -31001, message: m("Неверная сумма", "Noto‘g‘ri summa", "Wrong amount") },
  transactionNotFound: { code: -31003, message: m("Транзакция не найдена", "Tranzaksiya topilmadi", "Transaction not found") },
  cannotCancel: { code: -31007, message: m("Заказ выполнен, отмена невозможна", "Buyurtma bajarilgan, bekor qilib bo‘lmaydi", "Order fulfilled, cannot cancel") },
  cannotPerform: { code: -31008, message: m("Невозможно выполнить операцию", "Amalni bajarib bo‘lmaydi", "Unable to perform operation") },
  orderNotFound: { code: -31050, message: m("Заказ не найден", "Buyurtma topilmadi", "Order not found") },
  orderBusy: { code: -31051, message: m("По заказу уже идёт оплата", "Buyurtma bo‘yicha to‘lov jarayonda", "Order already has a payment in progress") },
  orderAlreadyPaid: { code: -31052, message: m("Заказ уже оплачен", "Buyurtma allaqachon to‘langan", "Order already paid") },
} as const;

type PaymeError = (typeof PaymeErrors)[keyof typeof PaymeErrors];
type Outcome = { result: Record<string, unknown> } | { error: PaymeError; data?: string };

export type PaymeDeps = {
  config: PaymeConfig;
  run: <T>(operation: (db: Queryable) => Promise<T>) => Promise<T>;
  now?: () => number;
};

type PaymentRow = {
  id: string;
  order_id: string;
  provider_transaction_id: string;
  amount_minor: string;
  provider_state: number;
  provider_time_ms: string | null;
  created_at: Date;
  performed_at: Date | null;
  cancelled_at: Date | null;
  cancel_reason: number | null;
};

const paymentColumns = "p.id, p.order_id, p.provider_transaction_id, p.amount_minor, p.provider_state, p.provider_time_ms, p.created_at, p.performed_at, p.cancelled_at, p.cancel_reason";

export function isAuthorizedPayme(authorization: string | null, key: string) {
  if (!authorization?.startsWith("Basic ")) return false;
  let decoded: string;
  try {
    decoded = Buffer.from(authorization.slice(6).trim(), "base64").toString("utf8");
  } catch {
    return false;
  }
  const expected = Buffer.from(`Paycom:${key}`, "utf8");
  const actual = Buffer.from(decoded, "utf8");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/** Checkout link: base64 of `m=…;ac.order_id=…;a=…;c=…;l=…` (amount in tiyin). */
export function buildPaymeCheckoutUrl(config: PaymeConfig, orderNumber: string, amountMinor: number, returnUrl: string, lang: "uz" | "ru" | "en") {
  const params = `m=${config.merchantId};ac.${config.accountField}=${orderNumber};a=${amountMinor};c=${returnUrl};l=${lang}`;
  return `${config.checkoutUrl}/${Buffer.from(params, "utf8").toString("base64")}`;
}

const ms = (date: Date | null) => (date ? date.getTime() : 0);

async function lockPayment(db: Queryable, transactionId: string) {
  const result = await db.query<PaymentRow>(
    `SELECT ${paymentColumns} FROM payments p WHERE p.provider = 'payme' AND p.provider_transaction_id = $1 FOR UPDATE OF p`,
    [transactionId],
  );
  return result.rows[0] ?? null;
}

async function cancelPayment(db: Queryable, payment: PaymentRow, reason: number) {
  const updated = await db.query<PaymentRow>(
    `UPDATE payments p SET provider_state = -1, status = 'cancelled', cancelled_at = now(), cancel_reason = $2, updated_at = now()
      WHERE p.id = $1 RETURNING ${paymentColumns}`,
    [payment.id, reason],
  );
  await releaseOrder(db, payment.order_id, "cancelled", "payme");
  return updated.rows[0];
}

function isTimedOut(payment: PaymentRow, now: number) {
  return now - payment.created_at.getTime() > PAYME_TRANSACTION_TIMEOUT_MS;
}

function validOrder(order: Awaited<ReturnType<typeof lockOrderByNumber>>, amount: unknown, field: string): Outcome | null {
  if (!order) return { error: PaymeErrors.orderNotFound, data: field };
  if (order.status === "paid") return { error: PaymeErrors.orderAlreadyPaid, data: field };
  if (order.status !== "pending_payment" || !order.invitationComplete) return { error: PaymeErrors.orderNotFound, data: field };
  if (typeof amount !== "number" || !Number.isInteger(amount) || amount !== order.amountMinor) return { error: PaymeErrors.wrongAmount };
  return null;
}

function accountValue(params: Record<string, unknown>, field: string) {
  const account = params.account;
  if (!account || typeof account !== "object") return null;
  const value = (account as Record<string, unknown>)[field];
  return typeof value === "string" ? value : typeof value === "number" ? String(value) : null;
}

async function dispatch(db: Queryable, deps: PaymeDeps, method: string, params: Record<string, unknown>): Promise<Outcome & { paymentId?: string }> {
  const now = (deps.now ?? Date.now)();
  const field = deps.config.accountField;
  const transactionId = typeof params.id === "string" && params.id.length <= 64 ? params.id : null;

  switch (method) {
    case "CheckPerformTransaction": {
      const orderNumber = accountValue(params, field);
      const order = orderNumber ? await lockOrderByNumber(db, orderNumber) : null;
      return validOrder(order, params.amount, field) ?? { result: { allow: true } };
    }

    case "CreateTransaction": {
      if (!transactionId || typeof params.time !== "number") return { error: PaymeErrors.invalidRequest };
      const existing = await lockPayment(db, transactionId);
      if (existing) {
        if (existing.provider_state !== 1) return { error: PaymeErrors.cannotPerform, paymentId: existing.id };
        if (isTimedOut(existing, now)) {
          await cancelPayment(db, existing, 4);
          return { error: PaymeErrors.cannotPerform, paymentId: existing.id };
        }
        return { result: { create_time: ms(existing.created_at), transaction: existing.id, state: 1 }, paymentId: existing.id };
      }
      const orderNumber = accountValue(params, field);
      const order = orderNumber ? await lockOrderByNumber(db, orderNumber) : null;
      const invalid = validOrder(order, params.amount, field);
      if (invalid || !order) return invalid ?? { error: PaymeErrors.orderNotFound, data: field };

      const active = await db.query<PaymentRow>(
        `SELECT ${paymentColumns} FROM payments p WHERE p.order_id = $1 AND p.provider = 'payme' AND p.provider_state = 1 FOR UPDATE OF p`,
        [order.id],
      );
      if (active.rows[0]) {
        if (!isTimedOut(active.rows[0], now)) return { error: PaymeErrors.orderBusy, data: field };
        await cancelPayment(db, active.rows[0], 4);
      }
      const created = await db.query<PaymentRow>(
        `INSERT INTO payments AS p (order_id, provider, provider_transaction_id, idempotency_key, amount_minor, currency, status, provider_state, provider_time_ms)
         VALUES ($1, 'payme', $2, $3, $4, $5, 'pending', 1, $6) RETURNING ${paymentColumns}`,
        [order.id, transactionId, `payme:${transactionId}`, order.amountMinor, order.currency, Math.trunc(params.time)],
      );
      const payment = created.rows[0];
      return { result: { create_time: ms(payment.created_at), transaction: payment.id, state: 1 }, paymentId: payment.id };
    }

    case "PerformTransaction": {
      if (!transactionId) return { error: PaymeErrors.invalidRequest };
      const payment = await lockPayment(db, transactionId);
      if (!payment) return { error: PaymeErrors.transactionNotFound };
      if (payment.provider_state === 2) {
        return { result: { transaction: payment.id, perform_time: ms(payment.performed_at), state: 2 }, paymentId: payment.id };
      }
      if (payment.provider_state !== 1) return { error: PaymeErrors.cannotPerform, paymentId: payment.id };
      if (isTimedOut(payment, now)) {
        await cancelPayment(db, payment, 4);
        return { error: PaymeErrors.cannotPerform, paymentId: payment.id };
      }
      const order = await lockOrderById(db, payment.order_id);
      // Paid meanwhile through another payment: never take the money twice.
      if (!order || order.status !== "pending_payment") return { error: PaymeErrors.cannotPerform, paymentId: payment.id };
      const performed = await db.query<PaymentRow>(
        `UPDATE payments p SET provider_state = 2, status = 'succeeded', performed_at = now(), verified_at = now(), updated_at = now()
          WHERE p.id = $1 RETURNING ${paymentColumns}`,
        [payment.id],
      );
      await markPaidAndPublish(db, payment.order_id, "payme");
      return { result: { transaction: payment.id, perform_time: ms(performed.rows[0].performed_at), state: 2 }, paymentId: payment.id };
    }

    case "CancelTransaction": {
      if (!transactionId) return { error: PaymeErrors.invalidRequest };
      const payment = await lockPayment(db, transactionId);
      if (!payment) return { error: PaymeErrors.transactionNotFound };
      if (payment.provider_state === 1) {
        const reason = typeof params.reason === "number" ? Math.trunc(params.reason) : 0;
        const cancelled = await cancelPayment(db, payment, reason);
        return { result: { transaction: payment.id, cancel_time: ms(cancelled.cancelled_at), state: -1 }, paymentId: payment.id };
      }
      // The invitation is delivered (published) once performed; refunds are handled by support.
      if (payment.provider_state === 2) return { error: PaymeErrors.cannotCancel, paymentId: payment.id };
      return { result: { transaction: payment.id, cancel_time: ms(payment.cancelled_at), state: payment.provider_state }, paymentId: payment.id };
    }

    case "CheckTransaction": {
      if (!transactionId) return { error: PaymeErrors.invalidRequest };
      const payment = await lockPayment(db, transactionId);
      if (!payment) return { error: PaymeErrors.transactionNotFound };
      return {
        result: {
          create_time: ms(payment.created_at), perform_time: ms(payment.performed_at), cancel_time: ms(payment.cancelled_at),
          transaction: payment.id, state: payment.provider_state, reason: payment.cancel_reason,
        },
        paymentId: payment.id,
      };
    }

    case "GetStatement": {
      if (typeof params.from !== "number" || typeof params.to !== "number") return { error: PaymeErrors.invalidRequest };
      const rows = await db.query<PaymentRow & { order_number: string }>(
        `SELECT ${paymentColumns}, o.order_number FROM payments p JOIN orders o ON o.id = p.order_id
          WHERE p.provider = 'payme' AND p.provider_time_ms BETWEEN $1 AND $2 ORDER BY p.provider_time_ms`,
        [Math.trunc(params.from), Math.trunc(params.to)],
      );
      return {
        result: {
          transactions: rows.rows.map((p) => ({
            id: p.provider_transaction_id, time: Number(p.provider_time_ms), amount: Number(p.amount_minor),
            account: { [field]: p.order_number }, create_time: ms(p.created_at), perform_time: ms(p.performed_at),
            cancel_time: ms(p.cancelled_at), transaction: p.id, state: p.provider_state, reason: p.cancel_reason,
          })),
        },
      };
    }

    default:
      return { error: PaymeErrors.methodNotFound };
  }
}

/** Handles one Payme JSON-RPC call and returns the JSON-RPC response body (always HTTP 200). */
export async function handlePaymeRequest(deps: PaymeDeps, authorization: string | null, rawBody: string) {
  let request: { id?: unknown; method?: unknown; params?: unknown };
  try {
    request = JSON.parse(rawBody);
  } catch {
    return { jsonrpc: "2.0", id: null, error: PaymeErrors.parse };
  }
  const id = request && typeof request === "object" ? request.id ?? null : null;
  const fail = (error: PaymeError, data?: string) => ({ jsonrpc: "2.0", id, error: { ...error, ...(data ? { data } : {}) } });

  if (!isAuthorizedPayme(authorization, deps.config.key)) return fail(PaymeErrors.insufficientPrivilege);
  if (!request || typeof request !== "object" || typeof request.method !== "string" || !request.params || typeof request.params !== "object") {
    return fail(PaymeErrors.invalidRequest);
  }
  const method = request.method;
  const params = request.params as Record<string, unknown>;
  const payloadSha256 = createHash("sha256").update(rawBody).digest("hex");

  const outcome = await deps.run(async (db) => {
    const result = await dispatch(db, deps, method, params);
    if (method !== "GetStatement" && method !== "CheckTransaction") {
      const key = typeof params.id === "string" ? params.id : accountValue(params, deps.config.accountField) ?? "-";
      await recordPaymentEvent(db, {
        provider: "payme", externalEventId: `${method}:${key}:${payloadSha256.slice(0, 16)}`, paymentId: result.paymentId ?? null,
        eventType: method, payloadSha256, status: "error" in result ? "ignored" : "processed",
        error: "error" in result ? String(result.error.code) : undefined,
      });
    }
    return result;
  });

  return "error" in outcome ? fail(outcome.error, outcome.data) : { jsonrpc: "2.0", id, result: outcome.result };
}
