import { photoLimits, type InvitationPhoto } from "@/lib/invitations/photos";
import { lockForContentChange, PUBLICLY_VISIBLE, recordAuditEvent, type Queryable } from "@/server/invitations/repository";
import type { InspectedJpeg } from "./jpeg";

type PhotoRow = { id: string; width: number; height: number; byte_size: number; created_at: Date };

function toPhoto(row: PhotoRow): InvitationPhoto {
  return { id: row.id, width: row.width, height: row.height, byteSize: row.byte_size, createdAt: row.created_at.toISOString() };
}

export async function listPhotos(db: Queryable, invitationId: string): Promise<InvitationPhoto[]> {
  const result = await db.query<PhotoRow>(
    `SELECT id, width, height, byte_size, created_at FROM invitation_photos WHERE invitation_id = $1 ORDER BY created_at, id`,
    [invitationId],
  );
  return result.rows.map(toPhoto);
}

export type AddPhotoResult = { kind: "added"; photo: InvitationPhoto } | { kind: "full" } | { kind: "locked"; reason: "not_found" | "status" | "window" };

/** Adds a checked photo while the invitation's content may change. Call inside a transaction. */
export async function addPhoto(db: Queryable, invitationId: string, photo: InspectedJpeg): Promise<AddPhotoResult> {
  const editable = await lockForContentChange(db, invitationId);
  if (editable !== "open") return { kind: "locked", reason: editable };
  const count = await db.query<{ count: string }>(`SELECT count(*) FROM invitation_photos WHERE invitation_id = $1`, [invitationId]);
  if (Number(count.rows[0].count) >= photoLimits.perInvitation) return { kind: "full" };
  const inserted = await db.query<PhotoRow>(
    `INSERT INTO invitation_photos (invitation_id, content_type, bytes, byte_size, width, height, created_at)
     VALUES ($1, 'image/jpeg', $2, $3, $4, $5, clock_timestamp())
     RETURNING id, width, height, byte_size, created_at`,
    [invitationId, photo.bytes, photo.bytes.length, photo.width, photo.height],
  );
  await recordAuditEvent(db, { aggregateId: invitationId, eventType: "photo_added", actorType: "customer", metadata: { bytes: photo.bytes.length } });
  return { kind: "added", photo: toPhoto(inserted.rows[0]) };
}

/** The owner can always take a photo down, even after the edit window has closed. */
export async function removePhoto(db: Queryable, invitationId: string, photoId: string) {
  const result = await db.query(`DELETE FROM invitation_photos WHERE invitation_id = $1 AND id = $2`, [invitationId, photoId]);
  const removed = (result.rowCount ?? 0) > 0;
  if (removed) await recordAuditEvent(db, { aggregateId: invitationId, eventType: "photo_removed", actorType: "customer" });
  return removed;
}

export async function readOwnerPhoto(db: Queryable, invitationId: string, photoId: string): Promise<Buffer | null> {
  const result = await db.query<{ bytes: Buffer }>(`SELECT bytes FROM invitation_photos WHERE invitation_id = $1 AND id = $2`, [invitationId, photoId]);
  return result.rows[0]?.bytes ?? null;
}

/** A photo of an invitation guests can open; nothing for drafts or cancelled ones. */
export async function readPublicPhoto(db: Queryable, slug: string, photoId: string): Promise<Buffer | null> {
  const result = await db.query<{ bytes: Buffer }>(
    `SELECT p.bytes FROM invitation_photos p JOIN invitations i ON i.id = p.invitation_id
      WHERE i.public_slug = $1 AND ${PUBLICLY_VISIBLE} AND p.id = $2`,
    [slug, photoId],
  );
  return result.rows[0]?.bytes ?? null;
}
