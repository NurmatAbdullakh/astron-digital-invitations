import { wishLimits, type Wish, type WishInput } from "@/lib/invitations/wishes";
import { PUBLICLY_VISIBLE, type Queryable } from "@/server/invitations/repository";

type WishRow = { id: string; author: string; message: string; created_at: Date };

function toWish(row: WishRow): Wish {
  return { id: row.id, author: row.author, message: row.message, createdAt: row.created_at.toISOString() };
}

export type AddWishResult = { kind: "added"; wish: Wish } | { kind: "closed" } | { kind: "full" };

/**
 * Leaves a wish on an invitation guests can open and whose guest book is on.
 * A personal link's code ties the wish to that guest. Call inside a transaction.
 */
export async function addWish(db: Queryable, slug: string, input: WishInput, guestCode: string | null = null): Promise<AddWishResult> {
  // Locks the invitation row, so concurrent wishes cannot both pass the cap.
  const invitation = await db.query<{ id: string }>(
    `SELECT i.id FROM invitations i
      WHERE i.public_slug = $1 AND ${PUBLICLY_VISIBLE} AND (i.event_details->>'guestbook') = 'true'
      FOR UPDATE`,
    [slug],
  );
  const invitationId = invitation.rows[0]?.id;
  if (!invitationId) return { kind: "closed" };
  const count = await db.query<{ count: string }>(`SELECT count(*) FROM guestbook_entries WHERE invitation_id = $1`, [invitationId]);
  if (Number(count.rows[0].count) >= wishLimits.perInvitation) return { kind: "full" };
  let guestId: string | null = null;
  if (guestCode) {
    const guest = await db.query<{ id: string }>(`SELECT id FROM invitation_guests WHERE invitation_id = $1 AND code = $2`, [invitationId, guestCode]);
    guestId = guest.rows[0]?.id ?? null;
  }
  const inserted = await db.query<WishRow>(
    `INSERT INTO guestbook_entries (invitation_id, guest_id, author, message, created_at)
     VALUES ($1, $2, $3, $4, clock_timestamp()) RETURNING id, author, message, created_at`,
    [invitationId, guestId, input.author, input.message],
  );
  return { kind: "added", wish: toWish(inserted.rows[0]) };
}

/** Newest first. */
export async function listWishes(db: Queryable, invitationId: string, limit: number = wishLimits.perInvitation): Promise<Wish[]> {
  const result = await db.query<WishRow>(
    `SELECT id, author, message, created_at FROM guestbook_entries WHERE invitation_id = $1 ORDER BY created_at DESC, id LIMIT $2`,
    [invitationId, limit],
  );
  return result.rows.map(toWish);
}

/** The hosts take a wish down; it is deleted, not hidden. */
export async function removeWish(db: Queryable, invitationId: string, wishId: string) {
  const result = await db.query(`DELETE FROM guestbook_entries WHERE invitation_id = $1 AND id = $2`, [invitationId, wishId]);
  return (result.rowCount ?? 0) > 0;
}
