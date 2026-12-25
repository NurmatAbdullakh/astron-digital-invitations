// Manual card transfer: order state around the receipt and the admin decision.
// Money is only ever considered received when an admin approves; approval then takes the same
// path as a verified Click/Payme payment (markPaidAndPublish), once.
import { cancelManualPayments, lockOrderByNumber, markPaidAndPublish, releaseOrder } from "@/server/commerce/orders";
import { assignPublicSlug, recordAuditEvent, type Queryable } from "@/server/invitations/repository";
import type { ReceiptExtractor, ReceiptFields } from "./extractor";
import { removeReceiptFile, saveReceiptFile, sha256, sniffImage } from "./files";
import { canTransition, canUpload, type ManualStatus } from "./status";
import { normalizeTransactionId, validateReceipt, type Flag } from "./validation";

export const MANUAL_TTL_HOURS = 72;
const STALE_PROCESSING = "2 minutes";
export const MAX_REASON_LENGTH = 300;

export type Run = <T>(operation: (db: Queryable) => Promise<T>) => Promise<T>;

type ManualRow = {
  id: string;
  order_id: string;
  status: ManualStatus;
  reject_reason: string | null;
  expires_at: Date;
  order_number: string;
  invitation_id: string;
  card_number_copied_at: Date | null;
};

export async function moveManualPayment(db: Queryable, id: string, from: ManualStatus, to: ManualStatus) {
  if (!canTransition(from, to)) throw new Error(`Forbidden manual payment transition ${from} -> ${to}`);
  const result = await db.query("UPDATE manual_payments SET status = $3, updated_at = now() WHERE id = $1 AND status = $2", [id, from, to]);
  return result.rowCount === 1;
}

/** Called at checkout, inside the same transaction that opened the order. */
export async function ensureManualPayment(db: Queryable, orderId: string) {
  await db.query(
    `INSERT INTO manual_payments (order_id, expires_at) VALUES ($1, now() + make_interval(hours => $2))
     ON CONFLICT (order_id) WHERE status NOT IN ('expired', 'cancelled') DO NOTHING`,
    [orderId, MANUAL_TTL_HOURS],
  );
}

/** Switching to another provider drops a manual attempt that has nothing under review. */
export async function dropIdleManualPayment(db: Queryable, orderId: string): Promise<"dropped" | "in_review"> {
  const busy = await db.query(
    "SELECT 1 FROM manual_payments WHERE order_id = $1 AND status IN ('receipt_submitted', 'processing', 'pending_review')",
    [orderId],
  );
  if (busy.rowCount) return "in_review";
  await cancelManualPayments(db, [orderId]);
  return "dropped";
}

/** The invitation's current manual payment with order and invitation rows locked; applies expiry. */
async function lockForGuest(db: Queryable, invitationId: string) {
  const found = await db.query<{ order_number: string }>(
    `SELECT o.order_number FROM manual_payments m JOIN orders o ON o.id = m.order_id
      WHERE o.invitation_id = $1 ORDER BY m.created_at DESC LIMIT 1`,
    [invitationId],
  );
  if (!found.rows[0]) return null;
  const order = await lockOrderByNumber(db, found.rows[0].order_number);
  if (!order) return null;
  const manual = await db.query<ManualRow>(
    `SELECT m.id, m.order_id, m.status, m.reject_reason, m.expires_at, m.card_number_copied_at, o.order_number, o.invitation_id
       FROM manual_payments m JOIN orders o ON o.id = m.order_id
      WHERE m.order_id = $1 ORDER BY m.created_at DESC LIMIT 1 FOR UPDATE OF m`,
    [order.id],
  );
  const row = manual.rows[0];
  if (canTransition(row.status, "expired") && row.expires_at.getTime() <= Date.now()) {
    await moveManualPayment(db, row.id, row.status, "expired");
    await releaseOrder(db, order.id, "expired", "manual");
    row.status = "expired";
  }
  return { order, manual: row };
}

/** A crashed or restarted upload request must not leave a receipt invisible to the admin. */
export async function recoverStaleProcessing(db: Queryable) {
  await db.query(
    `UPDATE manual_payments SET status = 'pending_review', updated_at = now()
      WHERE status IN ('receipt_submitted', 'processing') AND updated_at < now() - $1::interval`,
    [STALE_PROCESSING],
  );
}

export type GuestManualView = { status: ManualStatus; orderNumber: string; amountMinor: number; reason: string | null; cardNumberCopied: boolean };

export async function guestManualView(db: Queryable, invitationId: string, testMode = false): Promise<GuestManualView | null> {
  if (!testMode) await recoverStaleProcessing(db);
  const found = await lockForGuest(db, invitationId);
  if (!found) return null;
  const { order, manual } = found;
  return { status: manual.status, orderNumber: order.orderNumber, amountMinor: order.amountMinor, reason: manual.status === "rejected" ? manual.reject_reason : null, cardNumberCopied: Boolean(manual.card_number_copied_at) };
}

/** Test mode: publish after both server-recorded actions, without marking the order/payment paid. */
async function deliverTestOrder(db: Queryable, manualId: string): Promise<ManualStatus | null> {
  const found = await db.query<{ order_number: string }>("SELECT o.order_number FROM manual_payments m JOIN orders o ON o.id = m.order_id WHERE m.id = $1", [manualId]);
  if (!found.rows[0]) return null;
  const order = await lockOrderByNumber(db, found.rows[0].order_number);
  if (!order) return null;
  const manual = await db.query<{ status: ManualStatus; card_number_copied_at: Date | null }>("SELECT status, card_number_copied_at FROM manual_payments WHERE id = $1 FOR UPDATE", [manualId]);
  const current = manual.rows[0];
  if (current.status === "test_delivered") return current.status;
  if (!current.card_number_copied_at || !["receipt_submitted", "pending_payment"].includes(current.status)) return current.status;
  const receipt = await db.query("SELECT 1 FROM payment_receipts WHERE manual_payment_id = $1 LIMIT 1", [manualId]);
  if (!receipt.rowCount || order.status !== "pending_payment" || !order.invitationComplete) return current.status;
  const slug = await assignPublicSlug(db, order.invitationId);
  await db.query("UPDATE invitations SET status = 'published', published_at = coalesce(published_at, now()), updated_at = now() WHERE id = $1 AND status = 'pending_payment'", [order.invitationId]);
  await db.query("UPDATE manual_payments SET status = 'test_delivered', updated_at = now() WHERE id = $1 AND status IN ('pending_payment', 'receipt_submitted')", [manualId]);
  await recordAuditEvent(db, { aggregateId: order.invitationId, eventType: "manual_test_delivery", actorType: "system", metadata: { order: order.orderNumber, slug, paymentVerified: false } });
  return "test_delivered";
}

/** Records the copy-button action server-side; this is not proof of a money transfer. */
export async function recordCardNumberCopy(db: Queryable, invitationId: string): Promise<ManualStatus | "not_found" | "not_accepting"> {
  const found = await lockForGuest(db, invitationId);
  if (!found) return "not_found";
  const { order, manual } = found;
  if (order.status !== "pending_payment" || !["pending_payment", "receipt_submitted"].includes(manual.status)) return "not_accepting";
  await db.query("UPDATE manual_payments SET card_number_copied_at = coalesce(card_number_copied_at, now()), updated_at = now() WHERE id = $1", [manual.id]);
  await recordAuditEvent(db, { aggregateId: order.invitationId, eventType: "manual_card_copy_clicked", actorType: "customer", metadata: { order: order.orderNumber } });
  return (await deliverTestOrder(db, manual.id)) ?? "not_found";
}

export type SubmitResult =
  | { kind: "ok"; status: ManualStatus }
  | { kind: "not_found" | "unsupported_type" | "not_accepting" };

export async function submitReceipt(
  deps: { run: Run; extractor: ReceiptExtractor; uploadDir: string; cardNumber: string; testMode?: boolean },
  invitationId: string,
  bytes: Buffer,
): Promise<SubmitResult> {
  const mime = sniffImage(bytes);
  if (!mime) return { kind: "unsupported_type" };
  const hash = sha256(bytes);
  const fileName = await saveReceiptFile(deps.uploadDir, bytes, mime);

  let accepted: { manualId: string; receiptId: string; orderId: string; amountMinor: number; currency: string } | SubmitResult;
  try {
    accepted = await deps.run(async (db) => {
      const found = await lockForGuest(db, invitationId);
      if (!found) return { kind: "not_found" as const };
      const { order, manual } = found;
      if (order.status !== "pending_payment" || !canUpload(manual.status)) return { kind: "not_accepting" as const };
      await moveManualPayment(db, manual.id, manual.status, "receipt_submitted");
      // A pending payments row also stops Click/Payme from releasing or repricing this order.
      const payment = await db.query<{ id: string }>(
        `INSERT INTO payments (order_id, provider, idempotency_key, amount_minor, currency, status)
         VALUES ($1, 'manual', 'manual:' || $2, $3, $4, $5) RETURNING id`,
        [order.id, fileName, order.amountMinor, order.currency, deps.testMode ? 'unverified' : 'pending'],
      );
      const receipt = await db.query<{ id: string }>(
        `INSERT INTO payment_receipts (manual_payment_id, payment_id, file_name, mime, size_bytes, sha256)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
        [manual.id, payment.rows[0].id, fileName, mime, bytes.length, hash],
      );
      await recordAuditEvent(db, { aggregateId: order.invitationId, eventType: "receipt_submitted", actorType: "customer", metadata: { order: order.orderNumber } });
      return { manualId: manual.id, receiptId: receipt.rows[0].id, orderId: order.id, amountMinor: order.amountMinor, currency: order.currency };
    });
  } catch (error) {
    await removeReceiptFile(deps.uploadDir, fileName);
    throw error;
  }
  if ("kind" in accepted) {
    await removeReceiptFile(deps.uploadDir, fileName);
    return accepted;
  }

  const { manualId, receiptId, orderId, amountMinor, currency } = accepted;
  if (deps.testMode) {
    const status = await deps.run((db) => deliverTestOrder(db, manualId));
    return status ? { kind: "ok" as const, status } : { kind: "not_accepting" as const };
  }
  await deps.run((db) => moveManualPayment(db, manualId, "receipt_submitted", "processing"));
  // The provider call runs outside any transaction.
  let fields: ReceiptFields | null = null;
  let flags: Flag[];
  try {
    fields = await deps.extractor.extract(bytes, mime);
    flags = fields ? validateReceipt(fields, { amountMinor, currency, cardNumber: deps.cardNumber }) : ["extraction_unavailable"];
  } catch (error) {
    console.error("receipt extraction failed", error instanceof Error ? error.message : "unknown");
    flags = ["extraction_failed"];
  }
  const transactionId = normalizeTransactionId(fields?.transaction_id ?? null);

  return deps.run(async (db) => {
    const duplicate = async (column: "sha256" | "transaction_id", value: string) =>
      Boolean((await db.query(
        `SELECT 1 FROM payment_receipts r JOIN manual_payments m ON m.id = r.manual_payment_id
          WHERE r.${column} = $1 AND m.order_id <> $2 LIMIT 1`,
        [value, orderId],
      )).rowCount);
    if (await duplicate("sha256", hash)) flags.push("duplicate_image");
    if (transactionId && (await duplicate("transaction_id", transactionId))) flags.push("duplicate_transaction");
    await db.query(
      "UPDATE payment_receipts SET extracted = $2::jsonb, flags = $3::jsonb, transaction_id = $4 WHERE id = $1",
      [receiptId, fields ? JSON.stringify(fields) : null, JSON.stringify(flags), transactionId],
    );
    await moveManualPayment(db, manualId, "processing", "pending_review");
    const current = await db.query<{ status: ManualStatus }>("SELECT status FROM manual_payments WHERE id = $1", [manualId]);
    return { kind: "ok" as const, status: current.rows[0].status };
  });
}

export type Decision = { manualId: string; receiptId: string; admin: string } & ({ action: "approve" } | { action: "reject"; reason: string });

export type DecisionResult = "approved" | "rejected" | "already_approved" | "not_reviewable" | "reason_required" | "duplicate_transaction" | "incomplete" | "not_found";

/** Runs in one transaction; the row locks make parallel or repeated decisions harmless. */
export async function decide(db: Queryable, decision: Decision): Promise<DecisionResult> {
  const reason = decision.action === "reject" ? decision.reason.trim().slice(0, MAX_REASON_LENGTH) : null;
  if (decision.action === "reject" && !reason) return "reason_required";

  const found = await db.query<{ order_number: string }>(
    "SELECT o.order_number FROM manual_payments m JOIN orders o ON o.id = m.order_id WHERE m.id = $1",
    [decision.manualId],
  );
  if (!found.rows[0]) return "not_found";
  const order = await lockOrderByNumber(db, found.rows[0].order_number);
  if (!order) return "not_found";
  const manual = await db.query<{ status: ManualStatus }>("SELECT status FROM manual_payments WHERE id = $1 FOR UPDATE", [decision.manualId]);
  const status = manual.rows[0].status;
  if (status === "approved") return "already_approved";
  if (status !== "pending_review" || order.status !== "pending_payment") return "not_reviewable";

  // The decision applies to the receipt the admin saw, which must still be the latest one.
  const latest = await db.query<{ id: string; payment_id: string; transaction_id: string | null; flags: Flag[] }>(
    "SELECT id, payment_id, transaction_id, flags FROM payment_receipts WHERE manual_payment_id = $1 ORDER BY created_at DESC LIMIT 1",
    [decision.manualId],
  );
  const receipt = latest.rows[0];
  if (!receipt || receipt.id !== decision.receiptId) return "not_reviewable";

  const audit = (eventType: string) => recordAuditEvent(db, {
    aggregateId: order.invitationId, eventType, actorType: "admin", actorReference: decision.admin,
    metadata: { order: order.orderNumber, receipt: receipt.id, flags: receipt.flags, ...(reason ? { reason } : {}) },
  });

  if (decision.action === "reject") {
    await moveManualPayment(db, decision.manualId, status, "rejected");
    await db.query("UPDATE manual_payments SET reject_reason = $2, expires_at = now() + make_interval(hours => $3) WHERE id = $1", [decision.manualId, reason, MANUAL_TTL_HOURS]);
    await db.query("UPDATE payments SET status = 'failed', updated_at = now() WHERE id = $1", [receipt.payment_id]);
    await audit("manual_payment_rejected");
    return "rejected";
  }

  if (!order.invitationComplete) return "incomplete";
  if (receipt.transaction_id) {
    const used = await db.query("SELECT 1 FROM manual_payments WHERE approved_transaction_id = $1", [receipt.transaction_id]);
    if (used.rowCount) return "duplicate_transaction";
  }
  await moveManualPayment(db, decision.manualId, status, "approved");
  // The unique index is the final guard if two orders race for one transaction id.
  await db.query("UPDATE manual_payments SET approved_transaction_id = $2 WHERE id = $1", [decision.manualId, receipt.transaction_id]);
  await db.query("UPDATE payments SET status = 'succeeded', verified_at = now(), performed_at = now(), updated_at = now() WHERE id = $1", [receipt.payment_id]);
  await audit("manual_payment_approved");
  await markPaidAndPublish(db, order.id, "manual");
  return "approved";
}

export type ReviewItem = {
  manual_id: string;
  status: ManualStatus;
  updated_at: Date;
  order_id: string;
  order_number: string;
  order_status: string;
  amount_minor: string;
  customer_phone: string | null;
  receipt_id: string;
  extracted: ReceiptFields | null;
  flags: Flag[];
};

/** Receipts waiting for a decision, plus superseded ones whose order got paid elsewhere (possible double payment). */
export async function reviewQueue(db: Queryable) {
  await recoverStaleProcessing(db);
  const result = await db.query<ReviewItem>(
    `SELECT m.id AS manual_id, m.status, m.updated_at, o.id AS order_id, o.order_number, o.status AS order_status,
            o.amount_minor, o.customer_phone, r.id AS receipt_id, r.extracted, r.flags
       FROM manual_payments m
       JOIN orders o ON o.id = m.order_id
       JOIN LATERAL (SELECT * FROM payment_receipts WHERE manual_payment_id = m.id ORDER BY created_at DESC LIMIT 1) r ON true
      WHERE m.status IN ('receipt_submitted', 'processing', 'pending_review')
         OR (m.status = 'cancelled' AND m.updated_at > now() - interval '30 days')
      ORDER BY (m.status = 'cancelled'), m.updated_at LIMIT 100`,
  );
  return result.rows;
}

export async function decisionLog(db: Queryable) {
  const result = await db.query<{ created_at: Date; event_type: string; actor_reference: string | null; metadata: { order?: string; reason?: string; flags?: Flag[] } }>(
    `SELECT created_at, event_type, actor_reference, metadata FROM audit_events
      WHERE event_type IN ('manual_payment_approved', 'manual_payment_rejected') ORDER BY created_at DESC LIMIT 50`,
  );
  return result.rows;
}

export async function receiptFile(db: Queryable, receiptId: string) {
  const result = await db.query<{ file_name: string; mime: string }>("SELECT file_name, mime FROM payment_receipts WHERE id = $1", [receiptId]);
  return result.rows[0] ?? null;
}
