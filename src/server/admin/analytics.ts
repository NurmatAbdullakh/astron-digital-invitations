import type { QueryResultRow } from "pg";
import type { Queryable } from "@/server/invitations/repository";
import type { AnalyticsFilters, Period } from "./analytics-math";

// Read-only aggregates for /admin/analytics. Definitions: docs/design/ANALYTICS-DASHBOARD-SPEC.md §1.
// Nothing here returns names, phones, email, field values or slugs.
//
// "paid" is orders.status = 'paid'. "test" is Issue #40 test delivery: the order is still
// pending_payment and its manual payment is test_delivered. Test deliveries are never revenue.

export const STATEMENT_TIMEOUT_MS = 5_000;

export type Scope = Pick<AnalyticsFilters, "template" | "locale" | "provider"> & { excludePhones: readonly string[] };

type Client = Queryable & { release(): void };

/** One consistent, read-only snapshot with its own statement timeout. */
export async function readSnapshot<T>(pool: { connect(): Promise<Client> }, work: (db: Queryable) => Promise<T>) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    await client.query(`SET LOCAL statement_timeout = ${STATEMENT_TIMEOUT_MS}`);
    return await work(client);
  } finally {
    await client.query("ROLLBACK").catch(() => {});
    client.release();
  }
}

const digits = (column: string) => `regexp_replace(coalesce(${column}, ''), '\\D', '', 'g')`;

// $1 template, $2 locale, $3 excluded phone digits, $4 provider. An invitation with any excluded phone
// is left out entirely, so drafts, funnel and sales agree.
const base = `
  WITH inv AS (
    SELECT i.id, i.template_id, i.locale, i.event_type, i.event_details, i.created_at
      FROM invitations i
     WHERE ($1::text IS NULL OR i.template_id = $1)
       AND ($2::text IS NULL OR i.locale = $2)
       AND ${digits("i.customer_phone")} <> ALL($3::text[])
       AND NOT EXISTS (SELECT 1 FROM orders x WHERE x.invitation_id = i.id AND ${digits("x.customer_phone")} = ANY($3::text[]))
  ), ord AS (
    SELECT o.id, o.invitation_id, o.status, o.amount_minor, o.currency, o.created_at, o.updated_at, o.paid_at,
           p.provider, t.test_at
      FROM orders o
      JOIN inv ON inv.id = o.invitation_id
      LEFT JOIN LATERAL (
        SELECT provider FROM payments WHERE order_id = o.id
         ORDER BY (status = 'succeeded') DESC, created_at DESC LIMIT 1
      ) p ON true
      LEFT JOIN LATERAL (
        SELECT max(updated_at) AS test_at FROM manual_payments
         WHERE order_id = o.id AND status = 'test_delivered' AND o.status = 'pending_payment'
      ) t ON true
     WHERE ($4::text IS NULL OR p.provider = $4)
  )`;

const scopeValues = (scope: Scope) => [scope.template, scope.locale, [...scope.excludePhones], scope.provider];

async function run<R extends QueryResultRow>(db: Queryable, scope: Scope, sql: string, period?: Period) {
  const values: unknown[] = scopeValues(scope);
  if (period) values.push(period.from, period.to);
  return (await db.query<R>(`${base} ${sql}`, values)).rows;
}

const within = (column: string) => `(${column} >= $5::timestamptz AND ${column} < $6::timestamptz)`;
const isPaid = (alias = "") => `${alias}status = 'paid' AND ${alias}currency = 'UZS'`;

export type Kpis = {
  revenueMinor: number; paid: number; test: number; drafts: number;
  checkouts: number; checkoutsPaid: number; checkoutsTest: number; refunded: number; refundedMinor: number;
};

export async function kpis(db: Queryable, scope: Scope, period: Period): Promise<Kpis> {
  const [row] = await run<Record<keyof Kpis, string>>(db, scope, `
    , cohort AS (
      SELECT invitation_id, bool_or(status = 'paid') AS paid, bool_or(test_at IS NOT NULL) AS test
        FROM ord WHERE ${within("created_at")} GROUP BY invitation_id
    )
    SELECT (SELECT coalesce(sum(amount_minor), 0) FROM ord WHERE ${isPaid()} AND ${within("paid_at")}) AS "revenueMinor",
           (SELECT count(*) FROM ord WHERE ${isPaid()} AND ${within("paid_at")}) AS paid,
           (SELECT count(DISTINCT invitation_id) FROM ord WHERE ${within("test_at")}) AS test,
           (SELECT count(*) FROM inv WHERE ${within("created_at")}) AS drafts,
           (SELECT count(*) FROM cohort) AS checkouts,
           (SELECT count(*) FROM cohort WHERE paid) AS "checkoutsPaid",
           (SELECT count(*) FROM cohort WHERE test) AS "checkoutsTest",
           (SELECT count(*) FROM ord WHERE status = 'refunded' AND ${within("updated_at")}) AS refunded,
           (SELECT coalesce(sum(amount_minor), 0) FROM ord WHERE status = 'refunded' AND currency = 'UZS' AND ${within("updated_at")}) AS "refundedMinor"`,
  period);
  return Object.fromEntries(Object.entries(row).map(([key, value]) => [key, Number(value)])) as Kpis;
}

/** Receipts waiting for an admin decision right now (not bound to the period). */
export async function pendingReview(db: Queryable, scope: Scope) {
  const [row] = await run<{ n: number }>(db, scope, `
    SELECT count(*)::int AS n FROM manual_payments m JOIN ord ON ord.id = m.order_id WHERE m.status = 'pending_review'`);
  return row.n;
}

export type DayRow = { day: string; revenueMinor: number; paid: number; test: number; drafts: number };

/** Only days with something in them; the page fills the gaps. */
export async function daily(db: Queryable, scope: Scope, period: Period): Promise<DayRow[]> {
  const rows = await run<{ day: string; revenue: string; paid: number; test: number; drafts: number }>(db, scope, `
    , facts AS (
      SELECT paid_at AS at, amount_minor AS revenue, 1 AS paid, 0 AS test, 0 AS drafts FROM ord WHERE ${isPaid()} AND ${within("paid_at")}
      UNION ALL SELECT test_at, 0, 0, 1, 0 FROM ord WHERE ${within("test_at")}
      UNION ALL SELECT created_at, 0, 0, 0, 1 FROM inv WHERE ${within("created_at")}
    )
    SELECT to_char(at AT TIME ZONE 'Asia/Tashkent', 'YYYY-MM-DD') AS day, sum(revenue)::text AS revenue,
           sum(paid)::int AS paid, sum(test)::int AS test, sum(drafts)::int AS drafts
      FROM facts GROUP BY 1 ORDER BY 1`, period);
  return rows.map(({ revenue, ...row }) => ({ ...row, revenueMinor: Number(revenue) }));
}

export type SplitRow = { key: string; paid: number; test: number; revenueMinor: number };
export type Splits = Record<"provider" | "eventType" | "locale", SplitRow[]>;

export async function salesSplits(db: Queryable, scope: Scope, period: Period): Promise<Splits> {
  const rows = await run<{ dimension: keyof Splits; key: string; paid: number; test: number; revenue: string }>(db, scope, `
    , sales AS (
      SELECT coalesce(ord.provider, 'unknown') AS provider, inv.event_type, inv.locale,
             (${isPaid("ord.")} AND ${within("ord.paid_at")}) IS TRUE AS paid,
             ${within("ord.test_at")} IS TRUE AS test, ord.amount_minor
        FROM ord JOIN inv ON inv.id = ord.invitation_id
    )
    SELECT v.dimension, v.key, count(*) FILTER (WHERE paid)::int AS paid, count(*) FILTER (WHERE test)::int AS test,
           coalesce(sum(amount_minor) FILTER (WHERE paid), 0)::text AS revenue
      FROM sales CROSS JOIN LATERAL (VALUES ('provider', provider), ('eventType', event_type), ('locale', locale)) v(dimension, key)
     WHERE paid OR test
     GROUP BY 1, 2 ORDER BY 3 DESC, 4 DESC, 2`, period);
  const splits: Splits = { provider: [], eventType: [], locale: [] };
  for (const { dimension, revenue, ...row } of rows) splits[dimension].push({ ...row, revenueMinor: Number(revenue) });
  return splits;
}

export type TemplateRow = {
  template: string; drafts: number; checkouts: number; paid: number; test: number; revenueMinor: number;
  /** Cohort: drafts created in the period that are paid / test delivered (at any time). */
  draftsPaid: number; draftsTest: number;
};

export async function byTemplate(db: Queryable, scope: Scope, period: Period): Promise<TemplateRow[]> {
  const rows = await run<Omit<TemplateRow, "revenueMinor"> & { revenue: string }>(db, scope, `
    , per_inv AS (
      SELECT inv.template_id,
             ${within("inv.created_at")} AS draft,
             coalesce(bool_or(${within("ord.created_at")}), false) AS checkout,
             count(*) FILTER (WHERE ${isPaid("ord.")} AND ${within("ord.paid_at")}) AS paid,
             coalesce(bool_or(${within("ord.test_at")}), false) AS test,
             coalesce(sum(ord.amount_minor) FILTER (WHERE ${isPaid("ord.")} AND ${within("ord.paid_at")}), 0) AS revenue,
             coalesce(bool_or(ord.status = 'paid'), false) AS ever_paid,
             coalesce(bool_or(ord.test_at IS NOT NULL), false) AS ever_test
        FROM inv LEFT JOIN ord ON ord.invitation_id = inv.id
       GROUP BY inv.id, inv.template_id, inv.created_at
    )
    SELECT template_id AS template,
           count(*) FILTER (WHERE draft)::int AS drafts,
           count(*) FILTER (WHERE checkout)::int AS checkouts,
           sum(paid)::int AS paid,
           count(*) FILTER (WHERE test)::int AS test,
           sum(revenue)::text AS revenue,
           count(*) FILTER (WHERE draft AND ever_paid)::int AS "draftsPaid",
           count(*) FILTER (WHERE draft AND ever_test)::int AS "draftsTest"
      FROM per_inv WHERE draft OR checkout OR paid > 0 OR test
     GROUP BY template_id ORDER BY template_id`, period);
  return rows.map(({ revenue, ...row }) => ({ ...row, revenueMinor: Number(revenue) }));
}

export const currentStates = ["draft", "unpaid", "review", "rejected", "closed", "paid", "test"] as const;
export type CurrentState = (typeof currentStates)[number];
export type FunnelRow = {
  template: string; locale: string; state: CurrentState;
  invitations: number; checkout: number; manual: number; receipt: number; published: number;
};

// Cohort: invitations created in the period, followed to now. Each row is one invitation;
// `state` is exclusive ("where the person is now"), the flags are the funnel stages reached.
export async function funnel(db: Queryable, scope: Scope, period: Period): Promise<FunnelRow[]> {
  return run<FunnelRow>(db, scope, `
    , flags AS (
      SELECT inv.id, inv.template_id, inv.locale,
             count(ord.id) > 0 AS checkout,
             coalesce(bool_or(ord.status = 'paid'), false) AS paid,
             coalesce(bool_or(ord.test_at IS NOT NULL), false) AS test,
             coalesce(bool_or(ord.status = 'pending_payment'), false) AS open,
             coalesce(bool_or(m.manual), false) AS manual,
             coalesce(bool_or(m.receipt), false) AS receipt,
             coalesce(bool_or(m.review AND ord.status = 'pending_payment'), false) AS review,
             coalesce(bool_or(m.rejected AND ord.status = 'pending_payment'), false) AS rejected
        FROM inv
        LEFT JOIN ord ON ord.invitation_id = inv.id
        LEFT JOIN LATERAL (
          SELECT count(*) > 0 AS manual,
                 bool_or(EXISTS (SELECT 1 FROM payment_receipts r WHERE r.manual_payment_id = mp.id)) AS receipt,
                 bool_or(mp.status IN ('receipt_submitted', 'processing', 'pending_review')) AS review,
                 bool_or(mp.status = 'rejected') AS rejected
            FROM manual_payments mp WHERE mp.order_id = ord.id
        ) m ON true
       WHERE ${within("inv.created_at")}
       GROUP BY inv.id, inv.template_id, inv.locale
    )
    SELECT f.template_id AS template, f.locale,
           CASE WHEN paid THEN 'paid' WHEN test THEN 'test' WHEN review THEN 'review' WHEN rejected THEN 'rejected'
                WHEN open THEN 'unpaid' WHEN checkout THEN 'closed' ELSE 'draft' END AS state,
           count(*)::int AS invitations,
           count(*) FILTER (WHERE checkout)::int AS checkout,
           count(*) FILTER (WHERE manual)::int AS manual,
           count(*) FILTER (WHERE receipt)::int AS receipt,
           count(*) FILTER (WHERE (paid OR test) AND i.status = 'published')::int AS published
      FROM flags f JOIN invitations i ON i.id = f.id
     ${scope.provider ? "WHERE checkout" : ""}
     GROUP BY 1, 2, 3 ORDER BY 1, 2, 3`, period);
}

export const featureFields = ["hosts", "title", "date", "time", "venue", "address", "message"] as const;
export type FeatureField = (typeof featureFields)[number];
export type Cohort = "drafts" | "paid" | "test";
export type FeatureUsage = {
  bases: Record<Cohort, number>;
  fields: Record<FeatureField, Record<Cohort, number>>;
  choices: Record<"template" | "locale" | "eventType", { key: string; drafts: number }[]>;
};

/** Field fill rates and choices of invitations created in the period. Only counts leave the database. */
export async function features(db: Queryable, scope: Scope, period: Period): Promise<FeatureUsage> {
  // Field names are the constants above, never request input.
  const filled = featureFields.map((f) => `btrim(coalesce(inv.event_details->>'${f}', '')) <> '' AS "${f}"`).join(", ");
  const cohort = `
    , c AS (
      SELECT inv.template_id, inv.locale, inv.event_type, ${filled},
             EXISTS (SELECT 1 FROM ord WHERE ord.invitation_id = inv.id AND ord.status = 'paid') AS is_paid,
             EXISTS (SELECT 1 FROM ord WHERE ord.invitation_id = inv.id AND ord.test_at IS NOT NULL) AS is_test
        FROM inv WHERE ${within("inv.created_at")}
    )`;
  const counts = featureFields
    .flatMap((f) => [
      `count(*) FILTER (WHERE "${f}")::int AS "${f}:drafts"`,
      `count(*) FILTER (WHERE "${f}" AND is_paid)::int AS "${f}:paid"`,
      `count(*) FILTER (WHERE "${f}" AND is_test)::int AS "${f}:test"`,
    ])
    .join(", ");
  const [totals] = await run<Record<string, number>>(db, scope, `${cohort}
    SELECT count(*)::int AS drafts, count(*) FILTER (WHERE is_paid)::int AS paid, count(*) FILTER (WHERE is_test)::int AS test, ${counts} FROM c`, period);
  const choiceRows = await run<{ dimension: keyof FeatureUsage["choices"]; key: string; drafts: number }>(db, scope, `${cohort}
    SELECT v.dimension, v.key, count(*)::int AS drafts
      FROM c CROSS JOIN LATERAL (VALUES ('template', template_id), ('locale', locale), ('eventType', event_type)) v(dimension, key)
     GROUP BY 1, 2 ORDER BY 3 DESC, 2`, period);
  const choices: FeatureUsage["choices"] = { template: [], locale: [], eventType: [] };
  for (const { dimension, ...row } of choiceRows) choices[dimension].push(row);
  return {
    bases: { drafts: totals.drafts, paid: totals.paid, test: totals.test },
    fields: Object.fromEntries(
      featureFields.map((f) => [f, { drafts: totals[`${f}:drafts`], paid: totals[`${f}:paid`], test: totals[`${f}:test`] }]),
    ) as FeatureUsage["fields"],
    choices,
  };
}

export type PaymentHealth = {
  receipts: number; approved: number; rejected: number; medianReviewSeconds: number | null;
  manualByStatus: { key: string; n: number }[];
  paymentsByStatus: { provider: string; status: string; n: number }[];
  closedOrders: { key: string; n: number }[];
};

export async function paymentHealth(db: Queryable, scope: Scope, period: Period): Promise<PaymentHealth> {
  const [totals] = await run<{ receipts: number; approved: number; rejected: number; median: number | null }>(db, scope, `
    , decisions AS (
      SELECT a.event_type FROM audit_events a
       WHERE a.aggregate_type = 'invitation' AND a.event_type IN ('manual_payment_approved', 'manual_payment_rejected')
         AND ${within("a.created_at")} AND a.aggregate_id IN (SELECT invitation_id FROM ord)
    )
    SELECT (SELECT count(*)::int FROM payment_receipts r JOIN manual_payments m ON m.id = r.manual_payment_id
             JOIN ord ON ord.id = m.order_id WHERE ${within("r.created_at")}) AS receipts,
           (SELECT count(*)::int FROM decisions WHERE event_type = 'manual_payment_approved') AS approved,
           (SELECT count(*)::int FROM decisions WHERE event_type = 'manual_payment_rejected') AS rejected,
           (SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM ord.paid_at - r.at))::float8
              FROM ord
              JOIN LATERAL (
                SELECT max(pr.created_at) AS at FROM payment_receipts pr JOIN manual_payments m ON m.id = pr.manual_payment_id
                 WHERE m.order_id = ord.id AND m.status = 'approved'
              ) r ON r.at IS NOT NULL
             WHERE ord.status = 'paid' AND ${within("ord.paid_at")}) AS median`, period);
  const manualByStatus = await run<{ key: string; n: number }>(db, scope, `
    SELECT m.status AS key, count(*)::int AS n FROM manual_payments m JOIN ord ON ord.id = m.order_id
     WHERE ${within("m.created_at")} GROUP BY 1 ORDER BY 2 DESC, 1`, period);
  const paymentsByStatus = await run<{ provider: string; status: string; n: number }>(db, scope, `
    SELECT p.provider, p.status, count(*)::int AS n FROM payments p JOIN ord ON ord.id = p.order_id
     WHERE ${within("p.created_at")} AND ($4::text IS NULL OR p.provider = $4) GROUP BY 1, 2 ORDER BY 1, 2`, period);
  const closedOrders = await run<{ key: string; n: number }>(db, scope, `
    SELECT status AS key, count(*)::int AS n FROM ord
     WHERE status IN ('failed', 'expired', 'cancelled', 'refunded') AND ${within("updated_at")} GROUP BY 1 ORDER BY 2 DESC, 1`, period);
  return {
    receipts: totals.receipts, approved: totals.approved, rejected: totals.rejected, medianReviewSeconds: totals.median,
    manualByStatus, paymentsByStatus, closedOrders,
  };
}
