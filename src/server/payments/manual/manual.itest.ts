// Manual card transfer against a real PostgreSQL; the receipt reader is faked (no API calls).
import assert from "node:assert/strict";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { Pool } from "pg";
import type { InvitationDraftInput } from "@/lib/invitations/draft";
import { dropIdleManualPayment, ensureManualPayment, decide, guestManualView, recordCardNumberCopy, reviewQueue, submitReceipt, type Run } from "./payments";
import { startCheckout } from "@/server/commerce/orders";
import { insertDraft } from "@/server/invitations/repository";
import { createAccessToken, hashAccessToken } from "@/server/invitations/secrets";
import type { ReceiptExtractor, ReceiptFields } from "./extractor";

const url = process.env.DATABASE_URL_TEST;
const pool = new Pool({ connectionString: url, max: 10 });
const PRICE = 4_900_000;
const CARD = "0000000000004242";
let uploadDir = "";

const run: Run = async (operation) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await operation(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

before(async () => {
  if (!url) throw new Error("DATABASE_URL_TEST is required for integration tests.");
  uploadDir = await mkdtemp(path.join(tmpdir(), "receipts-"));
});
after(async () => {
  await pool.end();
  await rm(uploadDir, { recursive: true, force: true });
});

const draft: InvitationDraftInput = {
  locale: "uz", eventType: "wedding", templateId: "editorial",
  details: { title: "To‘y", hosts: "Aziz & Malika", date: "2027-06-12", time: "18:00", venue: "Navro‘z", address: "Toshkent", message: "" },
};

async function newOrder() {
  const tokenHash = hashAccessToken(createAccessToken());
  const record = await run((db) => insertDraft(db, draft, tokenHash, 180));
  const opened = await run(async (db) => {
    const result = await startCheckout(db, { invitationId: record.id, tokenHash, contact: { name: null, phone: "+998901234567", email: null }, priceMinor: PRICE, currency: "UZS" });
    if (result.kind === "ok") await ensureManualPayment(db, result.order.id);
    return result;
  });
  assert.equal(opened.kind, "ok");
  return { id: record.id, order: opened.kind === "ok" ? opened.order : null! };
}

const unique = () => `TX${Date.now()}${Math.random().toString().slice(2, 8)}`;
const png = (label: string) => Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from(label)]);
const fields = (over: Partial<ReceiptFields> = {}): ReceiptFields => ({ amount: 49000, currency: "UZS", datetime: null, transaction_id: unique(), recipient_card: "**** 4242", recipient_name: null, status: "success", ...over });
const reading = (value: ReceiptFields | null): ReceiptExtractor => ({ extract: async () => value });
const submit = (id: string, extractor: ReceiptExtractor, bytes = png(unique())) => submitReceipt({ run, extractor, uploadDir, cardNumber: CARD }, id, bytes);
const queued = async (orderId: string) => (await reviewQueue(pool)).find((item) => item.order_id === orderId)!;
const state = async (id: string) => (await pool.query("SELECT i.status, i.public_slug, (SELECT count(*)::int FROM audit_events WHERE aggregate_id = i.id AND event_type = 'invitation_published') AS published FROM invitations i WHERE id = $1", [id])).rows[0];
const approve = (item: { manual_id: string; receipt_id: string }) => run((db) => decide(db, { ...item, manualId: item.manual_id, receiptId: item.receipt_id, admin: "tester", action: "approve" }));

test("a correct receipt still waits for the admin; parallel approvals publish once", async () => {
  const { id, order } = await newOrder();
  assert.deepEqual(await submit(id, reading(fields())), { kind: "ok", status: "pending_review" });
  assert.equal((await state(id)).status, "pending_payment");
  const item = await queued(order.id);
  assert.deepEqual(item.flags, []);
  assert.deepEqual(await submit(id, reading(fields())), { kind: "not_accepting" });

  const results = await Promise.all([approve(item), approve(item), approve(item), approve(item)]);
  assert.deepEqual(results.sort(), ["already_approved", "already_approved", "already_approved", "approved"]);
  assert.deepEqual({ ...(await state(id)), public_slug: undefined }, { status: "published", public_slug: undefined, published: 1 });
  const payment = await pool.query("SELECT provider, status FROM payments WHERE order_id = $1", [order.id]);
  assert.deepEqual(payment.rows, [{ provider: "manual", status: "succeeded" }]);
  const audit = await pool.query("SELECT actor_reference FROM audit_events WHERE aggregate_id = $1 AND event_type = 'manual_payment_approved'", [id]);
  assert.deepEqual(audit.rows, [{ actor_reference: "tester" }]);
});

test("reject needs a reason, is shown to the guest and allows a new receipt", async () => {
  const { id, order } = await newOrder();
  await submit(id, reading(fields({ amount: 100, recipient_card: "**** 1111" })));
  const item = await queued(order.id);
  assert.deepEqual(item.flags, ["amount_mismatch", "recipient_mismatch"]);
  const reject = (reason: string) => run((db) => decide(db, { manualId: item.manual_id, receiptId: item.receipt_id, admin: "tester", action: "reject", reason }));
  assert.equal(await reject("  "), "reason_required");
  assert.equal(await reject("Summa noto‘g‘ri"), "rejected");
  assert.equal(await approve(item), "not_reviewable");
  const view = await run((db) => guestManualView(db, id));
  assert.equal(view?.status, "rejected");
  assert.equal(view?.reason, "Summa noto‘g‘ri");

  await submit(id, reading(fields()));
  const next = await queued(order.id);
  assert.equal(await approve(item), "not_reviewable", "the old receipt cannot approve the new one");
  assert.equal(await approve(next), "approved");
});

test("reused transaction id and image are flagged and one transaction pays once", async () => {
  const transaction_id = unique();
  const image = png(unique());
  const first = await newOrder();
  const second = await newOrder();
  await submit(first.id, reading(fields({ transaction_id })), image);
  await submit(second.id, reading(fields({ transaction_id })), image);
  const a = await queued(first.order.id);
  const b = await queued(second.order.id);
  assert.deepEqual(b.flags, ["duplicate_image", "duplicate_transaction"]);
  assert.equal(await approve(a), "approved");
  assert.equal(await approve(b), "duplicate_transaction");
  assert.equal((await state(second.id)).status, "pending_payment");
});

test("provider errors, no key and crashed processing all end in review", async () => {
  const failing = await newOrder();
  await submit(failing.id, { extract: async () => { throw new Error("timeout"); } });
  assert.deepEqual((await queued(failing.order.id)).flags, ["extraction_failed"]);

  const manualOnly = await newOrder();
  await submit(manualOnly.id, reading(null));
  assert.deepEqual((await queued(manualOnly.order.id)).flags, ["extraction_unavailable"]);

  await pool.query("UPDATE manual_payments SET status = 'processing', updated_at = now() - interval '5 minutes' WHERE order_id = $1", [manualOnly.order.id]);
  assert.equal((await queued(manualOnly.order.id)).status, "pending_review");
});

test("unsupported files are not stored; review blocks another provider; idle attempts expire", async () => {
  const { id, order } = await newOrder();
  const before = (await readdir(uploadDir)).length;
  assert.deepEqual(await submit(id, reading(null), Buffer.from("%PDF-1.7")), { kind: "unsupported_type" });
  assert.equal((await readdir(uploadDir)).length, before);

  await submit(id, reading(fields()));
  assert.equal(await run((db) => dropIdleManualPayment(db, order.id)), "in_review");

  const idle = await newOrder();
  await pool.query("UPDATE manual_payments SET expires_at = now() - interval '1 minute' WHERE order_id = $1", [idle.order.id]);
  assert.equal((await run((db) => guestManualView(db, idle.id)))?.status, "expired");
  assert.equal((await state(idle.id)).status, "draft");
  assert.deepEqual(await submit(idle.id, reading(null)), { kind: "not_accepting" });
});

const testSubmit = (id: string) => submitReceipt({ run, extractor: reading(null), uploadDir, cardNumber: CARD, testMode: true }, id, png(unique()));
const paymentState = async (orderId: string) => (await pool.query("SELECT o.status AS order_status, p.status AS payment_status FROM orders o LEFT JOIN payments p ON p.order_id = o.id WHERE o.id = $1", [orderId])).rows[0];

test("test mode: copy then upload publishes without marking anything paid", async () => {
  const { id, order } = await newOrder();
  assert.equal(await run((db) => recordCardNumberCopy(db, id)), "pending_payment");
  assert.equal((await state(id)).status, "pending_payment");
  assert.deepEqual(await testSubmit(id), { kind: "ok", status: "test_delivered" });
  const published = await state(id);
  assert.equal(published.status, "published");
  assert.ok(published.public_slug);
  assert.deepEqual(await paymentState(order.id), { order_status: "pending_payment", payment_status: "unverified" });
  assert.equal(await run((db) => recordCardNumberCopy(db, id)), "not_accepting");
});

test("test mode: upload then copy publishes once; either alone stays private", async () => {
  const { id, order } = await newOrder();
  assert.deepEqual(await testSubmit(id), { kind: "ok", status: "receipt_submitted" });
  assert.equal((await state(id)).status, "pending_payment");
  const results = await Promise.all([run((db) => recordCardNumberCopy(db, id)), run((db) => recordCardNumberCopy(db, id))]);
  assert.deepEqual(results.sort(), ["not_accepting", "test_delivered"]);
  assert.equal((await state(id)).status, "published");
  const events = await pool.query("SELECT count(*)::int AS n FROM audit_events WHERE aggregate_id = $1 AND event_type = 'manual_test_delivery'", [id]);
  assert.equal(events.rows[0].n, 1);
  assert.equal((await paymentState(order.id)).order_status, "pending_payment");

  const copyOnly = await newOrder();
  await run((db) => recordCardNumberCopy(db, copyOnly.id));
  assert.equal((await state(copyOnly.id)).status, "pending_payment");
});
