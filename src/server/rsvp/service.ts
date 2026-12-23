import "server-only";

import { summarizeRsvp, type RsvpInput } from "@/lib/invitations/rsvp";
import { getDatabasePool, withDatabaseTransaction } from "@/server/db/pool";
import { findByAccess } from "@/server/invitations/repository";
import { createAccessToken, hashAccessToken, isWellFormedPublicSlug } from "@/server/invitations/secrets";
import { listRsvpResponses, submitRsvp } from "./repository";

export type GuestRsvpOutcome =
  | { kind: "created"; editToken: string; responseId: string }
  | { kind: "updated"; responseId: string }
  | { kind: "closed" | "full" | "unknown_token" };

/** A guest answers. Without an edit token a new answer is created and its token returned once. */
export async function answerInvitation(slug: string, input: RsvpInput, editToken: string | null, guestCode: string | null = null): Promise<GuestRsvpOutcome> {
  if (!isWellFormedPublicSlug(slug)) return { kind: "closed" };
  const newToken = createAccessToken();
  const result = await withDatabaseTransaction((db) =>
    submitRsvp(db, slug, input, hashAccessToken(newToken), editToken ? hashAccessToken(editToken) : null, guestCode),
  );
  if (result.kind === "created") return { kind: "created", editToken: newToken, responseId: result.response.id };
  if (result.kind === "updated") return { kind: "updated", responseId: result.response.id };
  return { kind: result.kind };
}

/** Answers and totals for the invitation's owner, who proves it with the draft access token. */
export async function getOwnerRsvp(invitationId: string, accessToken: string) {
  const db = getDatabasePool();
  const record = await findByAccess(db, invitationId, hashAccessToken(accessToken));
  if (!record) return null;
  const responses = await listRsvpResponses(db, invitationId);
  return { enabled: record.details.rsvp, summary: summarizeRsvp(responses), responses };
}
