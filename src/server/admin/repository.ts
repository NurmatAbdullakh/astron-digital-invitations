import type { Queryable } from "@/server/invitations/repository";

export type AdminOrderRow = {
  id: string;
  order_number: string;
  status: string;
  amount_minor: string;
  currency: string;
  customer_phone: string | null;
  customer_email: string | null;
  created_at: Date;
  paid_at: Date | null;
  invitation_id: string;
  invitation_status: string;
  public_slug: string | null;
  locale: string;
  provider: string | null;
};

const LIMIT = 50;

/**
 * Latest orders, optionally filtered by order number, slug, phone (digits match) or email.
 * Read-only: admins look up and support; payment state only changes through provider callbacks.
 */
export async function searchOrders(db: Queryable, query: string, status?: string) {
  const q = query.trim().slice(0, 100);
  const digits = q.replace(/\D/g, "");
  const conditions: string[] = [];
  const values: unknown[] = [];
  if (q) {
    values.push(q.toUpperCase(), q.toLowerCase());
    const filters = [`o.order_number = $1`, `i.public_slug = $2`, `lower(o.customer_email) = $2`];
    if (digits.length >= 7) {
      values.push(`%${digits}`);
      filters.push(`regexp_replace(coalesce(o.customer_phone, ''), '\\D', '', 'g') LIKE $${values.length}`);
    }
    conditions.push(`(${filters.join(" OR ")})`);
  }
  if (status && /^[a-z_]{1,24}$/.test(status)) {
    values.push(status);
    conditions.push(`o.status = $${values.length}`);
  }
  const result = await db.query<AdminOrderRow>(
    `SELECT o.id, o.order_number, o.status, o.amount_minor, o.currency, o.customer_phone, o.customer_email, o.created_at, o.paid_at,
            i.id AS invitation_id, i.status AS invitation_status, i.public_slug, i.locale,
            (SELECT p.provider FROM payments p WHERE p.order_id = o.id ORDER BY p.created_at DESC LIMIT 1) AS provider
       FROM orders o JOIN invitations i ON i.id = o.invitation_id
      ${conditions.length ? `WHERE ${conditions.join(" AND ")}` : ""}
      ORDER BY o.created_at DESC LIMIT ${LIMIT}`,
    values,
  );
  return result.rows;
}

export async function getOrderDetail(db: Queryable, orderId: string) {
  const order = await db.query<AdminOrderRow & { customer_name: string | null; event_details: Record<string, string>; template_id: string; event_type: string; published_at: Date | null }>(
    `SELECT o.id, o.order_number, o.status, o.amount_minor, o.currency, o.customer_name, o.customer_phone, o.customer_email, o.created_at, o.paid_at,
            i.id AS invitation_id, i.status AS invitation_status, i.public_slug, i.locale, i.event_details, i.template_id, i.event_type, i.published_at,
            NULL AS provider
       FROM orders o JOIN invitations i ON i.id = o.invitation_id WHERE o.id = $1`,
    [orderId],
  );
  const row = order.rows[0];
  if (!row) return null;
  const [payments, events, audit] = await Promise.all([
    db.query<{ id: string; provider: string; provider_transaction_id: string | null; status: string; provider_state: number | null; amount_minor: string; created_at: Date; performed_at: Date | null; cancelled_at: Date | null; cancel_reason: number | null }>(
      `SELECT id, provider, provider_transaction_id, status, provider_state, amount_minor, created_at, performed_at, cancelled_at, cancel_reason
         FROM payments WHERE order_id = $1 ORDER BY created_at`,
      [orderId],
    ),
    db.query<{ provider: string; event_type: string; processing_status: string; processing_error: string | null; received_at: Date }>(
      `SELECT e.provider, e.event_type, e.processing_status, e.processing_error, e.received_at
         FROM payment_events e JOIN payments p ON p.id = e.payment_id WHERE p.order_id = $1 ORDER BY e.received_at`,
      [orderId],
    ),
    db.query<{ event_type: string; actor_type: string; metadata: Record<string, unknown>; created_at: Date }>(
      `SELECT event_type, actor_type, metadata, created_at FROM audit_events
        WHERE aggregate_type = 'invitation' AND aggregate_id = $1 ORDER BY created_at`,
      [row.invitation_id],
    ),
  ]);
  return { order: row, payments: payments.rows, events: events.rows, audit: audit.rows };
}

/** Counts for the admin header. */
export async function orderSummary(db: Queryable) {
  const result = await db.query<{ status: string; n: number; total_minor: string | null }>(
    `SELECT status, count(*)::int AS n, sum(amount_minor)::text AS total_minor FROM orders GROUP BY status`,
  );
  return result.rows;
}
