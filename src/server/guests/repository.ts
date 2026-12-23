import { guestLimits, type InvitationGuest } from "@/lib/invitations/guests";
import { PUBLICLY_VISIBLE, type Queryable } from "@/server/invitations/repository";
import { createGuestCode } from "@/server/invitations/secrets";

type GuestRow = { id: string; code: string; name: string; created_at: Date; attending: boolean | null; party_size: number | null };

function toGuest(row: GuestRow): InvitationGuest {
  return {
    id: row.id, code: row.code, name: row.name, createdAt: row.created_at.toISOString(),
    reply: row.attending === null ? null : { attending: row.attending, partySize: row.party_size ?? 0 },
  };
}

const selectGuests = `SELECT g.id, g.code, g.name, g.created_at, r.attending, r.party_size
  FROM invitation_guests g LEFT JOIN rsvp_responses r ON r.guest_id = g.id`;

export async function listGuests(db: Queryable, invitationId: string): Promise<InvitationGuest[]> {
  const result = await db.query<GuestRow>(`${selectGuests} WHERE g.invitation_id = $1 ORDER BY g.created_at, g.name`, [invitationId]);
  return result.rows.map(toGuest);
}

export type AddGuestsResult = { kind: "added"; guests: InvitationGuest[] } | { kind: "full" };

/** Adds guests, skipping names already on the list, up to `limit` in all. Call inside a transaction. */
export async function addGuests(db: Queryable, invitationId: string, names: string[], generate: () => string = createGuestCode, limit: number = guestLimits.perInvitation): Promise<AddGuestsResult> {
  // Locks the invitation, so two concurrent additions cannot both pass the cap.
  await db.query(`SELECT 1 FROM invitations WHERE id = $1 FOR UPDATE`, [invitationId]);
  const existing = await db.query<{ name: string }>(`SELECT name FROM invitation_guests WHERE invitation_id = $1`, [invitationId]);
  const taken = new Set(existing.rows.map((row) => row.name.toLocaleLowerCase()));
  const fresh = names.filter((name) => !taken.has(name.toLocaleLowerCase()));
  if (existing.rows.length + fresh.length > limit) return { kind: "full" };
  for (const name of fresh) {
    for (let attempt = 0; ; attempt += 1) {
      const inserted = await db.query(
        // clock_timestamp(): guests added together keep the order they were typed in.
        `INSERT INTO invitation_guests (invitation_id, code, name, created_at) VALUES ($1, $2, $3, clock_timestamp())
         ON CONFLICT (invitation_id, code) DO NOTHING`,
        [invitationId, generate(), name],
      );
      if (inserted.rowCount) break;
      if (attempt >= 4) throw new Error("Could not allocate a unique guest code.");
    }
  }
  return { kind: "added", guests: await listGuests(db, invitationId) };
}

export async function removeGuest(db: Queryable, invitationId: string, guestId: string) {
  const result = await db.query(`DELETE FROM invitation_guests WHERE invitation_id = $1 AND id = $2`, [invitationId, guestId]);
  return (result.rowCount ?? 0) > 0;
}

/** The guest behind a personal link on a published invitation, or null. */
export async function findGuestByCode(db: Queryable, slug: string, code: string): Promise<{ id: string; name: string } | null> {
  const result = await db.query<{ id: string; name: string }>(
    `SELECT g.id, g.name FROM invitation_guests g JOIN invitations i ON i.id = g.invitation_id
      WHERE i.public_slug = $1 AND ${PUBLICLY_VISIBLE} AND g.code = $2`,
    [slug, code],
  );
  return result.rows[0] ?? null;
}
