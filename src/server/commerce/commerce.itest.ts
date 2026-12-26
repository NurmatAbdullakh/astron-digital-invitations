// Integration tests for checkout and provider callbacks against a real PostgreSQL.
// Provider calls are simulated with correctly (and incorrectly) signed requests.
// Run: DATABASE_URL_TEST=postgresql://… npm run test:integration
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { after, before, test } from "node:test";
import { Client } from "pg";
import type { InvitationDraftInput } from "@/lib/invitations/draft";
import { findByAccess, insertDraft, type Queryable } from "@/server/invitations/repository";
import { createAccessToken, hashAccessToken } from "@/server/invitations/secrets";
import { clickSignature, handleClickRequest } from "./click";
import type { ClickConfig, PaymeConfig } from "./config";
import { startCheckout } from "./orders";
import { handlePaymeRequest, PAYME_TRANSACTION_TIMEOUT_MS } from "./payme";

const url = process.env.DATABASE_URL_TEST;
const client = new Client({ connectionString: url });
const PRICE = 4_900_000; // 49 000 sum in tiyin

const payme: PaymeConfig = { merchantId: "test-merchant", key: "test-key", checkoutUrl: "https://checkout.test.paycom.uz", accountField: "order_id" };
const click: ClickConfig = { serviceId: "1234", merchantId: "5678", secretKey: "click-secret", payUrl: "https://my.click.uz/services/pay" };
const paymeAuth = `Basic ${Buffer.from("Paycom:test-key").toString("base64")}`;

const complete: InvitationDraftInput = {
  locale: "uz",
  eventType: "wedding",
  templateId: "editorial",
  details: { title: "To‘y", hosts: "Aziz & Malika", date: "2027-06-12", time: "18:00", venue: "Navro‘z", address: "Toshkent", message: "" },
};

async function run<T>(operation: (db: Queryable) => Promise<T>) {
  await client.query("BEGIN");
  try {
    const result = await operation(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
}

before(async () => {
  if (!url) throw new Error("DATABASE_URL_TEST is required for integration tests.");
  await client.connect();
});
after(async () => {
  await client.end();
});

async function newOrder(draft: InvitationDraftInput = complete) {
  const token = createAccessToken();
  const tokenHash = hashAccessToken(token);
  const record = await run((db) => insertDraft(db, draft, tokenHash, 180));
  const checkout = await run((db) =>
    startCheckout(db, { invitationId: record.id, tokenHash, contact: { name: null, phone: "+998901234567", email: null }, priceMinor: PRICE, currency: "UZS" }),
  );
  return { record, token, tokenHash, checkout };
}

async function orderNumberOf(order: Awaited<ReturnType<typeof newOrder>>) {
  assert.equal(order.checkout.kind, "ok");
  return order.checkout.kind === "ok" ? order.checkout.order.orderNumber : "";
}

let rpcId = 0;
function paymeCall(method: string, params: Record<string, unknown>, options: { auth?: string; now?: number } = {}) {
  const body = JSON.stringify({ jsonrpc: "2.0", id: ++rpcId, method, params });
  const now = options.now;
  return handlePaymeRequest({ config: payme, run, now: now === undefined ? undefined : () => now }, options.auth ?? paymeAuth, body) as Promise<{
    result?: Record<string, unknown>;
    error?: { code: number };
  }>;
}

const paymeTxId = () => createHash("sha1").update(`${Date.now()}-${Math.random()}`).digest("hex").slice(0, 24);

async function invitationState(id: string) {
  const result = await client.query("SELECT status, public_slug FROM invitations WHERE id = $1", [id]);
  return result.rows[0] as { status: string; public_slug: string | null };
}

test("checkout fixes the server price and keeps the invitation private until payment", async () => {
  const order = await newOrder();
  assert.equal(order.checkout.kind, "ok");
  if (order.checkout.kind !== "ok") return;
  assert.equal(order.checkout.order.amountMinor, PRICE);
  assert.match(order.checkout.order.orderNumber, /^[A-Z2-9]{10}$/);
  assert.deepEqual(await invitationState(order.record.id), { status: "pending_payment", public_slug: null });

  // Starting again reuses the open order instead of creating another.
  const again = await run((db) =>
    startCheckout(db, { invitationId: order.record.id, tokenHash: order.tokenHash, contact: { name: "Aziz", phone: "+998901234567", email: null }, priceMinor: PRICE, currency: "UZS" }),
  );
  assert.equal(again.kind === "ok" && again.order.orderNumber, order.checkout.order.orderNumber);

  // A foreign token cannot start checkout; an incomplete draft cannot be paid.
  const foreign = await run((db) =>
    startCheckout(db, { invitationId: order.record.id, tokenHash: hashAccessToken(createAccessToken()), contact: { name: null, phone: "+998901234567", email: null }, priceMinor: PRICE, currency: "UZS" }),
  );
  assert.equal(foreign.kind, "not_found");
  const incomplete = await newOrder({ ...complete, details: { ...complete.details, hosts: "" } });
  assert.equal(incomplete.checkout.kind, "incomplete");
});

test("Payme: full flow publishes once, repeats are idempotent, cancel after perform is refused", async () => {
  const order = await newOrder();
  const orderNumber = await orderNumberOf(order);
  const id = paymeTxId();
  const account = { order_id: orderNumber };

  assert.deepEqual((await paymeCall("CheckPerformTransaction", { amount: PRICE, account })).result, { allow: true });
  const created = await paymeCall("CreateTransaction", { id, time: Date.now(), amount: PRICE, account });
  assert.equal(created.result?.state, 1);
  const repeated = await paymeCall("CreateTransaction", { id, time: Date.now(), amount: PRICE, account });
  assert.deepEqual(repeated.result, created.result);
  assert.equal((await invitationState(order.record.id)).status, "pending_payment");

  const performed = await paymeCall("PerformTransaction", { id });
  assert.equal(performed.result?.state, 2);
  const state = await invitationState(order.record.id);
  assert.equal(state.status, "published");
  assert.match(state.public_slug ?? "", /^[a-z2-9]{8}$/);

  const performedAgain = await paymeCall("PerformTransaction", { id });
  assert.deepEqual(performedAgain.result, performed.result);
  assert.equal((await invitationState(order.record.id)).public_slug, state.public_slug);

  assert.equal((await paymeCall("CancelTransaction", { id, reason: 5 })).error?.code, -31007);
  assert.equal((await paymeCall("CheckTransaction", { id })).result?.state, 2);
  assert.equal((await paymeCall("CheckPerformTransaction", { amount: PRICE, account })).error?.code, -31052);

  const statement = await paymeCall("GetStatement", { from: Date.now() - 60_000, to: Date.now() + 60_000 });
  const listed = (statement.result?.transactions as Array<{ id: string; state: number }>).find((tx) => tx.id === id);
  assert.equal(listed?.state, 2);

  // Edits are locked once paid.
  const record = await findByAccess(client, order.record.id, order.tokenHash);
  assert.equal(record?.status, "published");
});

test("Payme: rejects bad auth, wrong amount, unknown order and a second active transaction", async () => {
  const order = await newOrder();
  const orderNumber = await orderNumberOf(order);
  const account = { order_id: orderNumber };

  const badAuth = `Basic ${Buffer.from("Paycom:wrong").toString("base64")}`;
  assert.equal((await paymeCall("CheckPerformTransaction", { amount: PRICE, account }, { auth: badAuth })).error?.code, -32504);
  assert.equal((await paymeCall("CheckPerformTransaction", { amount: PRICE - 100, account })).error?.code, -31001);
  assert.equal((await paymeCall("CheckPerformTransaction", { amount: PRICE, account: { order_id: "ZZZZZZZZZZ" } })).error?.code, -31050);
  assert.equal((await paymeCall("NoSuchMethod", {})).error?.code, -32601);
  assert.equal((await paymeCall("PerformTransaction", { id: paymeTxId() })).error?.code, -31003);

  assert.equal((await paymeCall("CreateTransaction", { id: paymeTxId(), time: Date.now(), amount: PRICE, account })).result?.state, 1);
  assert.equal((await paymeCall("CreateTransaction", { id: paymeTxId(), time: Date.now(), amount: PRICE, account })).error?.code, -31051);
  assert.equal((await invitationState(order.record.id)).status, "pending_payment");
});

test("Payme: cancel before perform and the 12-hour timeout return the invitation to draft", async () => {
  const cancelled = await newOrder();
  const id = paymeTxId();
  await paymeCall("CreateTransaction", { id, time: Date.now(), amount: PRICE, account: { order_id: await orderNumberOf(cancelled) } });
  const cancel = await paymeCall("CancelTransaction", { id, reason: 3 });
  assert.equal(cancel.result?.state, -1);
  assert.deepEqual((await paymeCall("CancelTransaction", { id, reason: 3 })).result, cancel.result);
  assert.equal((await paymeCall("PerformTransaction", { id })).error?.code, -31008);
  assert.deepEqual(await invitationState(cancelled.record.id), { status: "draft", public_slug: null });

  const late = await newOrder();
  const lateId = paymeTxId();
  await paymeCall("CreateTransaction", { id: lateId, time: Date.now(), amount: PRICE, account: { order_id: await orderNumberOf(late) } });
  const timedOut = await paymeCall("PerformTransaction", { id: lateId }, { now: Date.now() + PAYME_TRANSACTION_TIMEOUT_MS + 60_000 });
  assert.equal(timedOut.error?.code, -31008);
  const check = await paymeCall("CheckTransaction", { id: lateId });
  assert.equal(check.result?.state, -1);
  assert.equal(check.result?.reason, 4);
  assert.deepEqual(await invitationState(late.record.id), { status: "draft", public_slug: null });
});

let clickSeq = Date.now();
function clickCall(action: 0 | 1, fields: Record<string, string>, options: { sign?: string } = {}) {
  const params: Record<string, string> = {
    click_paydoc_id: "1", service_id: click.serviceId, action: String(action), error: "0", error_note: "Success", sign_time: "2026-12-22 12:00:00", ...fields,
  };
  params.sign_string = options.sign ?? clickSignature(click.secretKey, params, action);
  return handleClickRequest({ config: click, run }, action, new URLSearchParams(params).toString()) as Promise<Record<string, unknown>>;
}

test("Click: signed prepare and complete publish the invitation; repeats and replays are safe", async () => {
  const order = await newOrder();
  const orderNumber = await orderNumberOf(order);
  const transId = String(++clickSeq);
  const base = { click_trans_id: transId, merchant_trans_id: orderNumber, amount: "49000" };

  assert.equal((await clickCall(0, base, { sign: "0".repeat(32) })).error, -1);
  assert.equal((await clickCall(0, { ...base, amount: "100" })).error, -2);
  assert.equal((await clickCall(0, { ...base, merchant_trans_id: "ZZZZZZZZZZ" })).error, -5);

  const prepared = await clickCall(0, base);
  assert.equal(prepared.error, 0);
  assert.equal(typeof prepared.merchant_prepare_id, "number");
  assert.equal((await invitationState(order.record.id)).status, "pending_payment");

  const prepareId = String(prepared.merchant_prepare_id);
  assert.equal((await clickCall(1, { ...base, merchant_prepare_id: String(Number(prepareId) + 1) })).error, -6);
  const completed = await clickCall(1, { ...base, amount: "49000.00", merchant_prepare_id: prepareId });
  assert.equal(completed.error, 0);
  assert.equal(completed.merchant_confirm_id, Number(prepareId));
  const state = await invitationState(order.record.id);
  assert.equal(state.status, "published");
  assert.ok(state.public_slug);

  assert.equal((await clickCall(1, { ...base, merchant_prepare_id: prepareId })).error, 0);
  assert.equal((await clickCall(0, { ...base, click_trans_id: String(++clickSeq) })).error, -4);
  const paid = await client.query("SELECT count(*)::int AS n FROM orders WHERE invitation_id = $1 AND status = 'paid'", [order.record.id]);
  assert.equal(paid.rows[0].n, 1);
});

test("Click: a failed payment cancels the order and keeps the invitation unpublished", async () => {
  const order = await newOrder();
  const base = { click_trans_id: String(++clickSeq), merchant_trans_id: await orderNumberOf(order), amount: "49000" };
  const prepared = await clickCall(0, base);
  const failed = await clickCall(1, { ...base, merchant_prepare_id: String(prepared.merchant_prepare_id), error: "-5017", error_note: "Insufficient funds" });
  assert.equal(failed.error, -9);
  assert.deepEqual(await invitationState(order.record.id), { status: "draft", public_slug: null });
  const orderRow = await client.query("SELECT status FROM orders WHERE order_number = $1", [base.merchant_trans_id]);
  assert.equal(orderRow.rows[0].status, "cancelled");
});

test("a payment through one provider blocks a second charge through the other", async () => {
  const order = await newOrder();
  const orderNumber = await orderNumberOf(order);
  const paymeId = paymeTxId();
  await paymeCall("CreateTransaction", { id: paymeId, time: Date.now(), amount: PRICE, account: { order_id: orderNumber } });

  const base = { click_trans_id: String(++clickSeq), merchant_trans_id: orderNumber, amount: "49000" };
  const prepared = await clickCall(0, base);
  assert.equal((await clickCall(1, { ...base, merchant_prepare_id: String(prepared.merchant_prepare_id) })).error, 0);

  assert.equal((await paymeCall("PerformTransaction", { id: paymeId })).error?.code, -31008);
  const succeeded = await client.query(
    "SELECT count(*)::int AS n FROM payments p JOIN orders o ON o.id = p.order_id WHERE o.invitation_id = $1 AND p.status = 'succeeded'",
    [order.record.id],
  );
  assert.equal(succeeded.rows[0].n, 1);
});

test("checkout works without a phone and keeps one stored earlier", async () => {
  const token = createAccessToken();
  const tokenHash = hashAccessToken(token);
  const record = await run((db) => insertDraft(db, complete, tokenHash, 180));
  const start = (phone: string | null) =>
    run((db) => startCheckout(db, { invitationId: record.id, tokenHash, contact: { name: null, phone, email: null }, priceMinor: PRICE, currency: "UZS" }));
  const phones = async () => (await client.query(
    "SELECT o.customer_phone AS ordered, i.customer_phone AS invited FROM orders o JOIN invitations i ON i.id = o.invitation_id WHERE i.id = $1", [record.id],
  )).rows;

  assert.equal((await start(null)).kind, "ok");
  assert.deepEqual(await phones(), [{ ordered: null, invited: null }]);
  await start("+998901234567");
  await start(null);
  assert.deepEqual(await phones(), [{ ordered: "+998901234567", invited: "+998901234567" }]);
});
