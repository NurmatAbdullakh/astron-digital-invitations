import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { Pool } from "pg";
import { readSnapshot, type Scope } from "./analytics";
import { parseFilters } from "./analytics-math";
import { csvRows, featuresData, funnelData, overviewData, paymentsData, templateIds, templatesData, views } from "./analytics-views";
import { orderSummary } from "./repository";

// The data lives in 2001 so that rows left by other integration tests stay outside the period.
// Everything is inserted in one transaction that is rolled back.
const pool = new Pool({ connectionString: process.env.DATABASE_URL_TEST, max: 1 });
const excluded = "998900000001";
const scope: Scope = { template: null, locale: null, provider: null, excludePhones: [excluded] };
const filters = parseFilters({ range: "custom", from: "2001-03-01", to: "2001-03-10" }, templateIds);

before(async () => {
  if (!process.env.DATABASE_URL_TEST) throw new Error("DATABASE_URL_TEST is required for integration tests.");
  await pool.query("BEGIN");
  await seed();
});
after(async () => {
  await pool.query("ROLLBACK");
  await pool.end();
});

let seq = 0;
type Seed = {
  template: string; created: string; locale?: string; phone?: string; published?: boolean;
  details?: Record<string, string>;
  orders?: { status: string; created: string; amount?: number; paid?: string; updated?: string; provider?: string; payment?: string; manual?: string; manualAt?: string; receipt?: string }[];
};
const at = (value: string) => new Date(`${value}+05:00`);

async function invitation(input: Seed) {
  const published = input.published ?? false;
  const inserted = await pool.query<{ id: string }>(
    `INSERT INTO invitations (template_id, locale, event_type, event_details, customer_phone, status, public_slug, published_at, created_at)
     VALUES ($1, $2, 'birthday', $3, $4, $5, $6, $7, $8) RETURNING id`,
    [input.template, input.locale ?? "ru", JSON.stringify(input.details ?? { hosts: "Secret Host", date: "2001-05-01", time: " " }),
      input.phone ? `+${input.phone}` : null, published ? "published" : "draft",
      published ? `an-${process.pid}-${(seq += 1)}` : null, published ? at(input.created) : null, at(input.created)],
  );
  const id = inserted.rows[0].id;
  for (const order of input.orders ?? []) {
    seq += 1;
    const amount = order.amount ?? 4_900_000;
    const orderId = (await pool.query<{ id: string }>(
      `INSERT INTO orders (order_number, invitation_id, customer_phone, amount_minor, currency, status, created_at, updated_at, paid_at)
       VALUES ($1, $2, $3, $4, 'UZS', $5, $6, $7, $8) RETURNING id`,
      [`AN${process.pid}-${seq}`, id, input.phone ? `+${input.phone}` : "+998901112233", amount, order.status, at(order.created),
        at(order.updated ?? order.paid ?? order.created), order.paid ? at(order.paid) : null],
    )).rows[0].id;
    if (!order.provider) continue;
    const paymentId = (await pool.query<{ id: string }>(
      `INSERT INTO payments (order_id, provider, idempotency_key, amount_minor, currency, status, created_at)
       VALUES ($1, $2, $3, $4, 'UZS', $5, $6) RETURNING id`,
      [orderId, order.provider, `an-${process.pid}-${seq}`, amount, order.payment ?? "succeeded", at(order.created)],
    )).rows[0].id;
    if (!order.manual) continue;
    const manualId = (await pool.query<{ id: string }>(
      `INSERT INTO manual_payments (order_id, status, expires_at, created_at, updated_at) VALUES ($1, $2, now(), $3, $4) RETURNING id`,
      [orderId, order.manual, at(order.created), at(order.manualAt ?? order.created)],
    )).rows[0].id;
    if (order.receipt) {
      await pool.query(
        `INSERT INTO payment_receipts (manual_payment_id, payment_id, file_name, mime, size_bytes, sha256, created_at)
         VALUES ($1, $2, $3, 'image/png', 1, repeat('a', 64), $4)`,
        [manualId, paymentId, `an-${process.pid}-${seq}.png`, at(order.receipt)],
      );
    }
    if (order.manual === "approved") {
      await pool.query(
        `INSERT INTO audit_events (aggregate_type, aggregate_id, event_type, actor_type, created_at) VALUES ('invitation', $1, 'manual_payment_approved', 'admin', $2)`,
        [id, at(order.paid!)],
      );
    }
  }
}

async function seed() {
  // Paid at 00:30 Tashkent: belongs to 5 March although it is the 4th in UTC. A replaced order precedes it.
  await invitation({
    template: "night", created: "2001-03-04T23:00:00", published: true, details: { hosts: "Secret Host", date: "2001-05-01", venue: "Secret Venue" },
    orders: [
      { status: "cancelled", created: "2001-03-04T23:05:00", amount: 3_900_000 },
      { status: "paid", created: "2001-03-04T23:10:00", paid: "2001-03-05T00:30:00", provider: "click" },
    ],
  });
  await invitation({
    template: "minimal", created: "2001-03-02T10:00:00", locale: "uz", published: true,
    orders: [{ status: "paid", created: "2001-03-02T10:05:00", paid: "2001-03-02T12:00:00", amount: 5_000_000, provider: "manual", manual: "approved", receipt: "2001-03-02T11:00:00" }],
  });
  // Test delivery: published, never paid.
  await invitation({
    template: "night", created: "2001-03-03T10:00:00", published: true,
    orders: [{ status: "pending_payment", created: "2001-03-03T10:05:00", provider: "manual", payment: "unverified", manual: "test_delivered", manualAt: "2001-03-03T10:20:00", receipt: "2001-03-03T10:15:00" }],
  });
  await invitation({ template: "night", created: "2001-03-06T10:00:00", orders: [{ status: "refunded", created: "2001-03-06T10:05:00", provider: "payme", payment: "refunded" }] });
  await invitation({ template: "night", created: "2001-03-06T11:00:00", orders: [{ status: "expired", created: "2001-03-06T11:05:00", provider: "manual", payment: "cancelled", manual: "expired" }] });
  await invitation({ template: "minimal", created: "2001-03-07T10:00:00", orders: [{ status: "pending_payment", created: "2001-03-07T10:05:00", provider: "manual", payment: "pending", manual: "pending_review", receipt: "2001-03-07T10:10:00" }] });
  await invitation({ template: "minimal", created: "2001-03-08T10:00:00" });
  // The owner's own test order must not show anywhere.
  await invitation({ template: "night", created: "2001-03-08T11:00:00", phone: excluded, published: true, orders: [{ status: "paid", created: "2001-03-08T11:05:00", paid: "2001-03-08T11:10:00", provider: "click" }] });
  // Previous period.
  await invitation({ template: "night", created: "2001-02-25T10:00:00", published: true, orders: [{ status: "paid", created: "2001-02-25T10:05:00", paid: "2001-02-25T10:10:00", amount: 1_000_000, provider: "click" }] });
}

test("overview: revenue counts only paid orders, test deliveries are separate, days follow Tashkent", async () => {
  const { current, previous, days, splits } = await overviewData(pool, scope, filters);
  assert.deepEqual(current, {
    revenueMinor: 9_900_000, paid: 2, test: 1, drafts: 7, checkouts: 6, checkoutsPaid: 2, checkoutsTest: 1, refunded: 1, refundedMinor: 4_900_000,
  });
  assert.deepEqual([previous.paid, previous.revenueMinor, previous.drafts], [1, 1_000_000, 1]);
  assert.equal(days.length, 10);
  assert.equal(days.find((d) => d.day === "2001-03-05")?.paid, 1);
  assert.equal(days.find((d) => d.day === "2001-03-04")?.paid, 0);
  assert.equal(days.find((d) => d.day === "2001-03-03")?.test, 1);
  assert.deepEqual(splits.provider, [
    { key: "manual", paid: 1, test: 1, revenueMinor: 5_000_000 },
    { key: "click", paid: 1, test: 0, revenueMinor: 4_900_000 },
  ]);
});

test("templates: counts per template; filters narrow them", async () => {
  const rows = await templatesData(pool, scope, filters, "paid", "desc");
  assert.equal(rows.length, templateIds.length);
  assert.deepEqual(rows.find((r) => r.template === "night"), {
    template: "night", drafts: 4, checkouts: 4, paid: 1, test: 1, revenueMinor: 4_900_000, draftsPaid: 1, draftsTest: 1, conversion: 0.25,
  });
  assert.deepEqual(rows.find((r) => r.template === "minimal")?.revenueMinor, 5_000_000);
  const uz = await overviewData(pool, { ...scope, locale: "uz" }, filters);
  assert.deepEqual([uz.current.paid, uz.current.drafts], [1, 1]);
  const manual = await overviewData(pool, { ...scope, provider: "manual" }, filters);
  assert.deepEqual([manual.current.paid, manual.current.test, manual.current.revenueMinor], [1, 1, 5_000_000]);
});

test("funnel: stages and the current state of every draft", async () => {
  const { total, states } = await funnelData(pool, scope, filters);
  assert.deepEqual(total, { drafts: 7, checkout: 6, manual: 4, receipt: 3, delivered: 3, paid: 2, test: 1, published: 3 });
  assert.deepEqual(states, { draft: 1, unpaid: 0, review: 1, rejected: 0, closed: 2, paid: 2, test: 1 });
});

test("features: field fill rates ignore blanks and split by cohort", async () => {
  const { current } = await featuresData(pool, scope, filters);
  assert.deepEqual(current.bases, { drafts: 7, paid: 2, test: 1 });
  assert.deepEqual(current.fields.hosts, { drafts: 7, paid: 2, test: 1 });
  assert.deepEqual(current.fields.venue, { drafts: 1, paid: 1, test: 0 });
  assert.equal(current.fields.time.drafts, 0);
  assert.deepEqual(current.choices.template, [{ key: "night", drafts: 4 }, { key: "minimal", drafts: 3 }]);
});

test("payment health: receipts, decisions, median review time and closed orders", async () => {
  const { health, pendingReview } = await paymentsData(pool, scope, filters);
  assert.deepEqual([health.receipts, health.approved, health.rejected, health.medianReviewSeconds], [3, 1, 0, 3600]);
  assert.deepEqual(health.closedOrders, [{ key: "cancelled", n: 1 }, { key: "expired", n: 1 }, { key: "refunded", n: 1 }]);
  assert.ok(health.manualByStatus.some((r) => r.key === "test_delivered" && r.n === 1));
  assert.ok(pendingReview >= 1);
});

test("CSV rows carry aggregates only", async () => {
  for (const view of views) {
    const text = JSON.stringify(await csvRows(pool, scope, filters, view, "paid", "desc"));
    assert.doesNotMatch(text, /Secret|998\d{9}|AN\d+-/, view);
  }
});

test("all-time paid totals reconcile with the /admin summary", async () => {
  const all = { from: new Date("2000-01-01"), to: new Date("2100-01-01") };
  const { current } = await overviewData(pool, { ...scope, excludePhones: [] }, { ...filters, current: all });
  const paid = (await orderSummary(pool)).find((r) => r.status === "paid");
  assert.equal(current.paid, paid?.n);
  assert.equal(current.revenueMinor, Number(paid?.total_minor));
});

test("the snapshot is read-only and has its own statement timeout", async () => {
  const separate = new Pool({ connectionString: process.env.DATABASE_URL_TEST, max: 1 });
  try {
    await readSnapshot(separate, async (db) => {
      assert.equal((await db.query("SHOW statement_timeout")).rows[0].statement_timeout, "5s");
      assert.equal((await db.query("SHOW transaction_read_only")).rows[0].transaction_read_only, "on");
    });
  } finally {
    await separate.end();
  }
});
