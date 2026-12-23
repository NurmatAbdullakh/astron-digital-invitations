import type { RsvpInput, RsvpResponse } from "@/lib/invitations/rsvp";
import { PUBLICLY_VISIBLE, type Queryable } from "@/server/invitations/repository";

/** Caps one invitation's answers so a script cannot fill the table. */
export const MAX_RSVP_PER_INVITATION = 1500;

type ResponseRow = {
  id: string;
  guest_name: string;
  attending: boolean;
  party_size: number;
  note: string;
  created_at: Date;
  updated_at: Date;
};

function toResponse(row: ResponseRow): RsvpResponse {
  return {
    id: row.id,
    name: row.guest_name,
    attending: row.attending,
    partySize: row.party_size,
    note: row.note,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

export type SubmitRsvpResult =
  | { kind: "created" | "updated"; response: RsvpResponse }
  | { kind: "closed" | "full" | "unknown_token" };

/**
 * Saves a guest's answer to a published invitation that accepts answers.
 * With an edit token hash the guest's own earlier answer is replaced; a token
 * that does not belong to this invitation is refused. Call inside a transaction.
 */
export async function submitRsvp(db: Queryable, slug: string, input: RsvpInput, newTokenHash: string, editTokenHash: string | null, guestCode: string | null = null): Promise<SubmitRsvpResult> {
  // Locks the invitation row, so concurrent answers cannot both pass the cap check.
  const invitation = await db.query<{ id: string }>(
    `SELECT i.id FROM invitations i
      WHERE i.public_slug = $1 AND ${PUBLICLY_VISIBLE} AND (i.event_details->>'rsvp') = 'true'
      FOR UPDATE`,
    [slug],
  );
  const invitationId = invitation.rows[0]?.id;
  if (!invitationId) return { kind: "closed" };

  if (editTokenHash) {
    const updated = await db.query<ResponseRow>(
      `UPDATE rsvp_responses
          SET guest_name = $3, attending = $4, party_size = $5, note = $6, updated_at = now()
        WHERE invitation_id = $1 AND edit_token_sha256 = $2
        RETURNING id, guest_name, attending, party_size, note, created_at, updated_at`,
      [invitationId, editTokenHash, input.name, input.attending, input.partySize, input.note],
    );
    return updated.rows[0] ? { kind: "updated", response: toResponse(updated.rows[0]) } : { kind: "unknown_token" };
  }

  // A personal link ties the reply to the listed guest; answering again replaces it.
  const guest = guestCode
    ? (await db.query<{ id: string }>(`SELECT id FROM invitation_guests WHERE invitation_id = $1 AND code = $2`, [invitationId, guestCode])).rows[0]
    : undefined;
  if (guest) {
    const replaced = await db.query<ResponseRow>(
      `UPDATE rsvp_responses SET guest_name = $2, attending = $3, party_size = $4, note = $5, updated_at = now()
        WHERE guest_id = $1
        RETURNING id, guest_name, attending, party_size, note, created_at, updated_at`,
      [guest.id, input.name, input.attending, input.partySize, input.note],
    );
    if (replaced.rows[0]) return { kind: "updated", response: toResponse(replaced.rows[0]) };
  }

  const count = await db.query<{ total: string }>(`SELECT count(*) AS total FROM rsvp_responses WHERE invitation_id = $1`, [invitationId]);
  if (Number(count.rows[0].total) >= MAX_RSVP_PER_INVITATION) return { kind: "full" };

  const inserted = await db.query<ResponseRow>(
    `INSERT INTO rsvp_responses (invitation_id, edit_token_sha256, guest_name, attending, party_size, note, guest_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id, guest_name, attending, party_size, note, created_at, updated_at`,
    [invitationId, newTokenHash, input.name, input.attending, input.partySize, input.note, guest?.id ?? null],
  );
  return { kind: "created", response: toResponse(inserted.rows[0]) };
}

/** All answers to one invitation, oldest first. Only for its owner (checked by the caller). */
export async function listRsvpResponses(db: Queryable, invitationId: string): Promise<RsvpResponse[]> {
  const result = await db.query<ResponseRow>(
    `SELECT id, guest_name, attending, party_size, note, created_at, updated_at
       FROM rsvp_responses WHERE invitation_id = $1 ORDER BY created_at, id`,
    [invitationId],
  );
  return result.rows.map(toResponse);
}
