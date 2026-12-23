import type { QueryResultRow } from "pg";
import { isInvitationComplete, normalizeDetails, type InvitationDetails, type InvitationDraftInput, type InvitationEventType, type InvitationLocale } from "@/lib/invitations/draft";
import type { InvitationTemplateId } from "@/lib/invitations/templates";
import { createPublicSlug } from "./secrets";

/** Anything that can run a parameterised query: a pool, a pooled client or a test client. */
export interface Queryable {
  query<R extends QueryResultRow = QueryResultRow>(text: string, values?: unknown[]): Promise<{ rows: R[]; rowCount: number | null }>;
}

export type InvitationStatus = "draft" | "pending_payment" | "paid" | "published" | "cancelled";

export type InvitationRecord = {
  id: string;
  status: InvitationStatus;
  locale: InvitationLocale;
  eventType: InvitationEventType;
  templateId: InvitationTemplateId;
  details: InvitationDetails;
  publicSlug: string | null;
  updatedAt: string;
  publishedAt: string | null;
  /** End of the free trial, if one was started (stays after payment, for the record). */
  trialEndsAt: string | null;
};

type InvitationRow = {
  id: string;
  status: InvitationStatus;
  locale: InvitationLocale;
  event_type: InvitationEventType;
  template_id: InvitationTemplateId;
  event_details: InvitationDetails;
  public_slug: string | null;
  updated_at: Date;
  published_at: Date | null;
  trial_ends_at: Date | null;
};

const columns = "i.id, i.status, i.locale, i.event_type, i.template_id, i.event_details, i.public_slug, i.updated_at, i.published_at, i.trial_ends_at";

function toRecord(row: InvitationRow): InvitationRecord {
  return {
    id: row.id,
    status: row.status,
    locale: row.locale,
    eventType: row.event_type,
    templateId: row.template_id,
    details: normalizeDetails(row.event_details),
    publicSlug: row.public_slug,
    updatedAt: row.updated_at.toISOString(),
    publishedAt: row.published_at ? row.published_at.toISOString() : null,
    trialEndsAt: row.trial_ends_at ? row.trial_ends_at.toISOString() : null,
  };
}

export async function recordAuditEvent(
  db: Queryable,
  event: { aggregateId: string; eventType: string; actorType: "system" | "customer" | "admin" | "payment_provider"; metadata?: Record<string, unknown> },
) {
  await db.query(
    // clock_timestamp(), not now(): several events in one transaction keep their order.
    `INSERT INTO audit_events (aggregate_type, aggregate_id, event_type, actor_type, metadata, created_at)
     VALUES ('invitation', $1, $2, $3, $4::jsonb, clock_timestamp())`,
    [event.aggregateId, event.eventType, event.actorType, JSON.stringify(event.metadata ?? {})],
  );
}

/** Creates a private draft and its guest access token hash in one go. Call inside a transaction. */
export async function insertDraft(db: Queryable, draft: InvitationDraftInput, tokenHash: string, tokenTtlDays: number) {
  const inserted = await db.query<InvitationRow>(
    `INSERT INTO invitations AS i (template_id, locale, event_type, event_details)
     VALUES ($1, $2, $3, $4::jsonb)
     RETURNING ${columns}`,
    [draft.templateId, draft.locale, draft.eventType, JSON.stringify(draft.details)],
  );
  const record = toRecord(inserted.rows[0]);
  await db.query(
    `INSERT INTO invitation_access_tokens (invitation_id, token_sha256, expires_at)
     VALUES ($1, $2, now() + make_interval(days => $3))`,
    [record.id, tokenHash, tokenTtlDays],
  );
  await recordAuditEvent(db, { aggregateId: record.id, eventType: "draft_created", actorType: "customer" });
  return record;
}

const accessJoin = `JOIN invitation_access_tokens t ON t.invitation_id = i.id
  AND t.token_sha256 = $2 AND t.revoked_at IS NULL AND (t.expires_at IS NULL OR t.expires_at > now())`;

/** Returns the invitation only when the token hash matches a live token for it. */
export async function findByAccess(db: Queryable, id: string, tokenHash: string): Promise<InvitationRecord | null> {
  const result = await db.query<InvitationRow>(`SELECT ${columns} FROM invitations i ${accessJoin} WHERE i.id = $1`, [id, tokenHash]);
  return result.rows[0] ? toRecord(result.rows[0]) : null;
}

export type UpdateDraftResult =
  | { kind: "updated"; record: InvitationRecord }
  | { kind: "not_found" }
  | { kind: "locked"; status: InvitationStatus; reason: "status" | "design" | "window" | "trial_date" }
  | { kind: "incomplete" };

/** Paid invitations stay editable until this many days after the event date. */
export const LIVE_EDIT_DAYS_AFTER_EVENT = 30;

/**
 * SQL condition for "guests can open this invitation" on the alias `i`. Every public
 * read (page, personal links, replies, photos, wishes) goes through it.
 */
export const PUBLICLY_VISIBLE = `(i.status = 'published' OR (i.status IN ('draft', 'pending_payment') AND i.trial_ends_at > now()))`;

/** An unpaid invitation whose free trial is running: guests can open it, with trial limits. */
export function isTrialActive(record: Pick<InvitationRecord, "status" | "trialEndsAt">, now = Date.now()) {
  return (record.status === "draft" || record.status === "pending_payment") && record.trialEndsAt !== null && Date.parse(record.trialEndsAt) > now;
}

/** The public link the owner may share: published, or in a running trial. */
export function shareableSlug(record: Pick<InvitationRecord, "status" | "trialEndsAt" | "publicSlug">) {
  return record.status === "published" || isTrialActive(record) ? record.publicSlug : null;
}

export type StartTrialResult =
  | { kind: "started"; record: InvitationRecord }
  | { kind: "running"; record: InvitationRecord }
  | { kind: "not_found" } | { kind: "already_paid" } | { kind: "used" } | { kind: "incomplete" } | { kind: "too_soon" };

/**
 * Starts the free trial for the token holder: the invitation gets its permanent
 * slug and guests can open it for the given number of days. One trial per invitation, only for
 * events after the trial ends (a trial must not be enough for the event itself).
 * Paying later publishes the same slug. Call inside a transaction.
 */
export async function startTrial(db: Queryable, id: string, tokenHash: string, days: number): Promise<StartTrialResult> {
  const current = await db.query<InvitationRow>(`SELECT ${columns} FROM invitations i ${accessJoin} WHERE i.id = $1 FOR UPDATE OF i`, [id, tokenHash]);
  const row = current.rows[0];
  if (!row) return { kind: "not_found" };
  if (row.status === "paid" || row.status === "published") return { kind: "already_paid" };
  if (row.status === "cancelled") return { kind: "not_found" };
  const record = toRecord(row);
  if (isTrialActive(record)) return { kind: "running", record };
  if (row.trial_ends_at) return { kind: "used" };
  if (!isInvitationComplete(record.details)) return { kind: "incomplete" };
  const soon = await db.query<{ too_soon: boolean }>(
    `SELECT $1::date <= ((now() + make_interval(days => $2)) AT TIME ZONE 'Asia/Tashkent')::date AS too_soon`,
    [record.details.date, days],
  );
  if (soon.rows[0]?.too_soon) return { kind: "too_soon" };
  await assignPublicSlug(db, id);
  const updated = await db.query<InvitationRow>(
    `UPDATE invitations AS i SET trial_ends_at = now() + make_interval(days => $2), updated_at = now() WHERE i.id = $1 RETURNING ${columns}`,
    [id, days],
  );
  await recordAuditEvent(db, { aggregateId: id, eventType: "trial_started", actorType: "customer", metadata: { days } });
  return { kind: "started", record: toRecord(updated.rows[0]) };
}

/** Whether a slug belongs to an unpaid invitation whose trial has ended (for a kinder page than 404). */
export async function isTrialEndedSlug(db: Queryable, slug: string) {
  const result = await db.query(
    `SELECT 1 FROM invitations i WHERE i.public_slug = $1 AND i.status IN ('draft', 'pending_payment') AND i.trial_ends_at <= now()`,
    [slug],
  );
  return (result.rowCount ?? 0) > 0;
}

/** Whether a paid invitation with this event date is still inside its edit window (Tashkent calendar). */
export async function isLiveEditOpen(db: Queryable, eventDate: string) {
  const window = await db.query<{ open: boolean }>(
    `SELECT ($1::date + make_interval(days => $2)) >= (now() AT TIME ZONE 'Asia/Tashkent')::date AS open`,
    [eventDate, LIVE_EDIT_DAYS_AFTER_EVENT],
  );
  return window.rows[0]?.open === true;
}

/**
 * Locks an invitation for a content change by its owner (photos, details) and says
 * whether the change is allowed: drafts and unpaid always, paid within the window.
 */
export async function lockForContentChange(db: Queryable, id: string): Promise<"open" | "not_found" | "status" | "window"> {
  const result = await db.query<{ status: InvitationStatus; event_details: InvitationDetails }>(
    `SELECT status, event_details FROM invitations WHERE id = $1 FOR UPDATE`,
    [id],
  );
  const row = result.rows[0];
  if (!row) return "not_found";
  if (row.status === "draft" || row.status === "pending_payment") return "open";
  if (row.status !== "paid" && row.status !== "published") return "status";
  return (await isLiveEditOpen(db, normalizeDetails(row.event_details).date)) ? "open" : "window";
}

/**
 * Replaces an invitation's content for the holder of its access token.
 * Drafts and unpaid invitations change freely. Paid and published ones keep their
 * public link and change in place, so guests see the update at once, with limits:
 * same design, language and event type; still complete; and only until
 * LIVE_EDIT_DAYS_AFTER_EVENT days after the event date that was paid for.
 */
export async function updateDraft(db: Queryable, id: string, tokenHash: string, draft: InvitationDraftInput): Promise<UpdateDraftResult> {
  const current = await db.query<InvitationRow>(
    `SELECT ${columns} FROM invitations i ${accessJoin} WHERE i.id = $1 FOR UPDATE OF i`,
    [id, tokenHash],
  );
  const row = current.rows[0];
  if (!row) return { kind: "not_found" };
  const status = row.status;

  if (status === "paid" || status === "published") {
    if (draft.templateId !== row.template_id || draft.locale !== row.locale || draft.eventType !== row.event_type) {
      return { kind: "locked", status, reason: "design" };
    }
    if (!isInvitationComplete(draft.details)) return { kind: "incomplete" };
    if (!(await isLiveEditOpen(db, normalizeDetails(row.event_details).date))) return { kind: "locked", status, reason: "window" };

    const before = normalizeDetails(row.event_details);
    const changed = (Object.keys(draft.details) as (keyof InvitationDetails)[])
      .filter((key) => JSON.stringify(before[key]) !== JSON.stringify(draft.details[key]));
    if (changed.length === 0) return { kind: "updated", record: toRecord(row) };
    const updated = await db.query<InvitationRow>(
      `UPDATE invitations AS i SET event_details = $2::jsonb, updated_at = now()
        WHERE i.id = $1 AND i.status IN ('paid', 'published')
        RETURNING ${columns}`,
      [id, JSON.stringify(draft.details)],
    );
    // Field names only: the audit log never copies guests' or hosts' text.
    await recordAuditEvent(db, { aggregateId: id, eventType: "live_content_updated", actorType: "customer", metadata: { fields: changed } });
    return { kind: "updated", record: toRecord(updated.rows[0]) };
  }

  // Content stays editable until payment is confirmed; the price does not depend on it.
  if (status !== "draft" && status !== "pending_payment") return { kind: "locked", status, reason: "status" };
  // During a free trial the event must stay after the trial, or the trial would cover it.
  if (isTrialActive(toRecord(row)) && draft.details.date !== normalizeDetails(row.event_details).date) {
    const soon = await db.query<{ too_soon: boolean }>(
      `SELECT ($1::date IS NULL) OR $1::date <= ($2::timestamptz AT TIME ZONE 'Asia/Tashkent')::date AS too_soon`,
      [draft.details.date || null, row.trial_ends_at],
    );
    if (soon.rows[0]?.too_soon) return { kind: "locked", status, reason: "trial_date" };
  }
  const updated = await db.query<InvitationRow>(
    `UPDATE invitations AS i
        SET template_id = $2, locale = $3, event_type = $4, event_details = $5::jsonb, updated_at = now()
      WHERE i.id = $1 AND i.status IN ('draft', 'pending_payment')
      RETURNING ${columns}`,
    [id, draft.templateId, draft.locale, draft.eventType, JSON.stringify(draft.details)],
  );
  return { kind: "updated", record: toRecord(updated.rows[0]) };
}

/** Published invitations, and unpaid ones during their free trial, are publicly readable. */
export async function findPublishedBySlug(db: Queryable, slug: string): Promise<InvitationRecord | null> {
  const result = await db.query<InvitationRow>(
    `SELECT ${columns} FROM invitations i WHERE i.public_slug = $1 AND ${PUBLICLY_VISIBLE}`,
    [slug],
  );
  return result.rows[0] ? toRecord(result.rows[0]) : null;
}

/**
 * Gives an invitation its stable public slug, once. Retries on the (rare) unique
 * collision. Publishing itself is a separate, payment-gated step (Phase 4).
 */
export async function assignPublicSlug(db: Queryable, id: string, generate: () => string = createPublicSlug, attempts = 5): Promise<string> {
  const existing = await db.query<{ public_slug: string | null }>(`SELECT public_slug FROM invitations WHERE id = $1`, [id]);
  if (!existing.rows[0]) throw new Error("Invitation not found.");
  if (existing.rows[0].public_slug) return existing.rows[0].public_slug;

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const slug = generate();
    const taken = await db.query(`SELECT 1 FROM invitations WHERE public_slug = $1`, [slug]);
    if (taken.rowCount) continue;
    const result = await db.query<{ public_slug: string }>(
      `UPDATE invitations SET public_slug = $2, updated_at = now()
        WHERE id = $1 AND public_slug IS NULL
        RETURNING public_slug`,
      [id, slug],
    );
    if (result.rows[0]) return result.rows[0].public_slug;
    const raced = await db.query<{ public_slug: string | null }>(`SELECT public_slug FROM invitations WHERE id = $1`, [id]);
    if (raced.rows[0]?.public_slug) return raced.rows[0].public_slug;
  }
  throw new Error("Could not allocate a unique public slug.");
}
