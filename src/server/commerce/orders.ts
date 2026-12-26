import { randomInt } from "node:crypto";
import { isInvitationComplete, type InvitationDetails, type InvitationLocale } from "@/lib/invitations/draft";
import { assignPublicSlug, recordAuditEvent, type InvitationStatus, type Queryable } from "@/server/invitations/repository";

export type OrderStatus = "pending_payment" | "paid" | "failed" | "cancelled" | "expired" | "refunded";

export type OrderRecord = {
  id: string;
  orderNumber: string;
  invitationId: string;
  amountMinor: number;
  currency: string;
  status: OrderStatus;
  customerPhone: string | null;
  createdAt: string;
  paidAt: string | null;
};

type OrderRow = {
  id: string;
  order_number: string;
  invitation_id: string;
  amount_minor: string;
  currency: string;
  status: OrderStatus;
  customer_phone: string | null;
  created_at: Date;
  paid_at: Date | null;
};

const orderColumns = "o.id, o.order_number, o.invitation_id, o.amount_minor, o.currency, o.status, o.customer_phone, o.created_at, o.paid_at";

export function toOrder(row: OrderRow): OrderRecord {
  return {
    id: row.id,
    orderNumber: row.order_number,
    invitationId: row.invitation_id,
    amountMinor: Number(row.amount_minor),
    currency: row.currency,
    status: row.status,
    customerPhone: row.customer_phone,
    createdAt: row.created_at.toISOString(),
    paidAt: row.paid_at ? row.paid_at.toISOString() : null,
  };
}

// Order numbers are what the customer and support see, and what Click/Payme
// carry as the account value: 10 characters, uppercase, no look-alikes.
const ORDER_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export function createOrderNumber() {
  let value = "";
  for (let i = 0; i < 10; i += 1) value += ORDER_ALPHABET[randomInt(ORDER_ALPHABET.length)];
  return value;
}
export function isWellFormedOrderNumber(value: string) {
  return /^[ABCDEFGHJKMNPQRSTUVWXYZ2-9]{10}$/.test(value);
}

export type CustomerContact = { name: string | null; phone: string | null; email: string | null };

/** Every contact field is optional; a phone or email that is sent must be valid. International numbers are accepted. */
export function normalizeContact(raw: unknown): CustomerContact | null {
  if (raw === undefined || raw === null) return { name: null, phone: null, email: null };
  if (typeof raw !== "object") return null;
  const input = raw as Record<string, unknown>;
  const phoneRaw = typeof input.phone === "string" ? input.phone.trim() : "";
  const digits = phoneRaw.replace(/[\s()-]/g, "");
  if (phoneRaw && !/^\+?\d{9,15}$/.test(digits)) return null;
  const phone = !phoneRaw ? null : digits.startsWith("+") ? digits : digits.length === 9 ? `+998${digits}` : `+${digits}`;
  const name = typeof input.name === "string" && input.name.trim() ? input.name.trim().slice(0, 120) : null;
  let email: string | null = null;
  if (typeof input.email === "string" && input.email.trim()) {
    email = input.email.trim();
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return null;
  }
  return { name, phone, email };
}

export type CheckoutResult =
  | { kind: "ok"; order: OrderRecord; locale: InvitationLocale }
  | { kind: "not_found" }
  | { kind: "incomplete" }
  | { kind: "already_paid" };

/**
 * Starts checkout for a guest's invitation: reuses the open order when its price
 * still matches, otherwise opens a new one with the server-side price snapshot.
 */
export async function startCheckout(
  db: Queryable,
  input: { invitationId: string; tokenHash: string; contact: CustomerContact; priceMinor: number; currency: string },
): Promise<CheckoutResult> {
  const invitation = await db.query<{ id: string; status: InvitationStatus; event_type: string; event_details: InvitationDetails; locale: InvitationLocale }>(
    `SELECT i.id, i.status, i.event_type, i.event_details, i.locale FROM invitations i
       JOIN invitation_access_tokens t ON t.invitation_id = i.id AND t.token_sha256 = $2
        AND t.revoked_at IS NULL AND (t.expires_at IS NULL OR t.expires_at > now())
      WHERE i.id = $1 FOR UPDATE OF i`,
    [input.invitationId, input.tokenHash],
  );
  const row = invitation.rows[0];
  if (!row) return { kind: "not_found" };
  if (row.status === "paid" || row.status === "published") return { kind: "already_paid" };
  if (row.status === "cancelled") return { kind: "not_found" };
  if (!isInvitationComplete(row.event_details, row.event_type)) return { kind: "incomplete" };

  const { name, phone, email } = input.contact;
  await db.query(
    `UPDATE invitations SET customer_name = COALESCE($2, customer_name), customer_phone = COALESCE($3, customer_phone), customer_email = COALESCE($4, customer_email), status = 'pending_payment', updated_at = now() WHERE id = $1`,
    [row.id, name, phone, email],
  );

  const open = await db.query<OrderRow & { active_payments: string }>(
    `SELECT ${orderColumns},
            (SELECT count(*) FROM payments p WHERE p.order_id = o.id AND p.status IN ('initiated', 'pending')) AS active_payments
       FROM orders o WHERE o.invitation_id = $1 AND o.status = 'pending_payment' FOR UPDATE OF o`,
    [row.id],
  );
  const existing = open.rows[0];
  if (existing) {
    // A payment in progress keeps its order (and amount); otherwise follow the current price.
    if (Number(existing.amount_minor) === input.priceMinor || Number(existing.active_payments) > 0) {
      const updated = await db.query<OrderRow>(
        `UPDATE orders o SET customer_name = COALESCE($2, customer_name), customer_phone = COALESCE($3, customer_phone), customer_email = COALESCE($4, customer_email), updated_at = now()
          WHERE o.id = $1 RETURNING ${orderColumns}`,
        [existing.id, name, phone, email],
      );
      return { kind: "ok", order: toOrder(updated.rows[0]), locale: row.locale };
    }
    await db.query(`UPDATE orders SET status = 'cancelled', updated_at = now() WHERE id = $1`, [existing.id]);
    await cancelManualPayments(db, [existing.id]);
    await recordAuditEvent(db, { aggregateId: row.id, eventType: "order_replaced_price_changed", actorType: "system", metadata: { order: existing.order_number } });
  }

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const orderNumber = createOrderNumber();
    const taken = await db.query(`SELECT 1 FROM orders WHERE order_number = $1`, [orderNumber]);
    if (taken.rowCount) continue;
    const created = await db.query<OrderRow>(
      `INSERT INTO orders AS o (order_number, invitation_id, customer_name, customer_phone, customer_email, amount_minor, currency)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING ${orderColumns}`,
      [orderNumber, row.id, name, phone, email, input.priceMinor, input.currency],
    );
    const order = toOrder(created.rows[0]);
    await recordAuditEvent(db, { aggregateId: row.id, eventType: "checkout_started", actorType: "customer", metadata: { order: orderNumber, amountMinor: input.priceMinor } });
    return { kind: "ok", order, locale: row.locale };
  }
  throw new Error("Could not allocate a unique order number.");
}

/** Closes manual-transfer attempts of orders that can no longer be paid that way. */
export async function cancelManualPayments(db: Queryable, orderIds: string[]) {
  await db.query(
    `UPDATE payments SET status = 'cancelled', cancelled_at = now(), updated_at = now()
      WHERE order_id = ANY($1::uuid[]) AND provider = 'manual' AND status = 'pending'`,
    [orderIds],
  );
  await db.query(
    `UPDATE manual_payments SET status = 'cancelled', updated_at = now()
      WHERE order_id = ANY($1::uuid[]) AND status IN ('pending_payment', 'receipt_submitted', 'processing', 'pending_review', 'rejected')`,
    [orderIds],
  );
}

/** Locks an order by its public number for provider processing. */
export async function lockOrderByNumber(db: Queryable, orderNumber: string): Promise<(OrderRecord & { invitationStatus: InvitationStatus; invitationComplete: boolean }) | null> {
  const result = await db.query<OrderRow & { invitation_status: InvitationStatus; event_details: InvitationDetails }>(
    `SELECT ${orderColumns}, i.status AS invitation_status, i.event_details
       FROM orders o JOIN invitations i ON i.id = o.invitation_id
      WHERE o.order_number = $1 FOR UPDATE OF o, i`,
    [orderNumber],
  );
  const row = result.rows[0];
  if (!row) return null;
  return { ...toOrder(row), invitationStatus: row.invitation_status, invitationComplete: isInvitationComplete(row.event_details) };
}

export async function lockOrderById(db: Queryable, orderId: string) {
  const result = await db.query<OrderRow>(`SELECT ${orderColumns} FROM orders o WHERE o.id = $1 FOR UPDATE OF o`, [orderId]);
  return result.rows[0] ? toOrder(result.rows[0]) : null;
}

/**
 * The only path to `published`: called after a provider-verified or admin-approved payment, in the
 * same transaction. Idempotent: a second call returns the existing slug.
 */
export async function markPaidAndPublish(db: Queryable, orderId: string, provider: "click" | "payme" | "manual"): Promise<string> {
  const order = await lockOrderById(db, orderId);
  if (!order) throw new Error("Order not found.");
  const invitation = await db.query<{ status: InvitationStatus; public_slug: string | null }>(
    `SELECT status, public_slug FROM invitations WHERE id = $1 FOR UPDATE`,
    [order.invitationId],
  );
  if (order.status === "paid" && invitation.rows[0]?.status === "published" && invitation.rows[0].public_slug) {
    return invitation.rows[0].public_slug;
  }
  // Any other open order for this invitation is superseded by this payment.
  const superseded = await db.query<{ id: string }>(`UPDATE orders SET status = 'cancelled', updated_at = now() WHERE invitation_id = $1 AND id <> $2 AND status = 'pending_payment' RETURNING id`, [order.invitationId, order.id]);
  // An approved manual payment is already final here; open attempts (e.g. Click paid first) are closed.
  await cancelManualPayments(db, [order.id, ...superseded.rows.map((row) => row.id)]);
  await db.query(`UPDATE orders SET status = 'paid', paid_at = coalesce(paid_at, now()), updated_at = now() WHERE id = $1`, [order.id]);
  const slug = await assignPublicSlug(db, order.invitationId);
  await db.query(
    `UPDATE invitations SET status = 'published', published_at = coalesce(published_at, now()), updated_at = now() WHERE id = $1`,
    [order.invitationId],
  );
  await recordAuditEvent(db, { aggregateId: order.invitationId, eventType: "order_paid", actorType: provider === "manual" ? "admin" : "payment_provider", metadata: { order: order.orderNumber, provider } });
  await recordAuditEvent(db, { aggregateId: order.invitationId, eventType: "invitation_published", actorType: "system", metadata: { slug } });
  return slug;
}

/** A cancelled or failed unpaid order returns the invitation to an editable draft. */
export async function releaseOrder(db: Queryable, orderId: string, status: "cancelled" | "failed" | "expired", provider: "click" | "payme" | "manual") {
  const order = await lockOrderById(db, orderId);
  if (!order || order.status !== "pending_payment") return;
  const active = await db.query(`SELECT 1 FROM payments WHERE order_id = $1 AND status IN ('initiated', 'pending')`, [orderId]);
  if (active.rowCount) return; // another attempt on this order is still running
  await db.query(`UPDATE orders SET status = $2, updated_at = now() WHERE id = $1`, [orderId, status]);
  await cancelManualPayments(db, [orderId]);
  await db.query(`UPDATE invitations SET status = 'draft', updated_at = now() WHERE id = $1 AND status = 'pending_payment'`, [order.invitationId]);
  await recordAuditEvent(db, { aggregateId: order.invitationId, eventType: `order_${status}`, actorType: provider === "manual" ? "system" : "payment_provider", metadata: { order: order.orderNumber, provider } });
}

/** Latest order of an invitation, for the guest's status page. */
export async function latestOrderForInvitation(db: Queryable, invitationId: string) {
  const result = await db.query<OrderRow>(`SELECT ${orderColumns} FROM orders o WHERE o.invitation_id = $1 ORDER BY o.created_at DESC LIMIT 1`, [invitationId]);
  return result.rows[0] ? toOrder(result.rows[0]) : null;
}

export async function recordPaymentEvent(
  db: Queryable,
  event: { provider: "click" | "payme"; externalEventId: string; paymentId: string | null; eventType: string; payloadSha256: string; status: "processed" | "ignored" | "failed"; error?: string },
) {
  await db.query(
    `INSERT INTO payment_events (provider, external_event_id, payment_id, event_type, payload_sha256, processing_status, received_at, processed_at, processing_error)
     VALUES ($1, $2, $3, $4, $5, $6, clock_timestamp(), clock_timestamp(), $7)
     ON CONFLICT (provider, external_event_id) DO NOTHING`,
    [event.provider, event.externalEventId.slice(0, 180), event.paymentId, event.eventType.slice(0, 80), event.payloadSha256, event.status, event.error?.slice(0, 500) ?? null],
  );
}
