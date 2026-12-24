import "server-only";

import type { InvitationDraftInput } from "@/lib/invitations/draft";
import { getDatabasePool, withDatabaseTransaction } from "@/server/db/pool";
import { findByAccess, findPublishedBySlug, insertDraft, updateDraft } from "./repository";
import { createAccessToken, GUEST_TOKEN_TTL_DAYS, hashAccessToken, isWellFormedPublicSlug } from "./secrets";

export async function createGuestDraft(draft: InvitationDraftInput) {
  const accessToken = createAccessToken();
  const record = await withDatabaseTransaction((client) => insertDraft(client, draft, hashAccessToken(accessToken), GUEST_TOKEN_TTL_DAYS));
  return { record, accessToken };
}

export function getGuestDraft(id: string, accessToken: string) {
  return findByAccess(getDatabasePool(), id, hashAccessToken(accessToken));
}

export function saveGuestDraft(id: string, accessToken: string, draft: InvitationDraftInput) {
  return withDatabaseTransaction((client) => updateDraft(client, id, hashAccessToken(accessToken), draft));
}

export async function getPublishedInvitation(slug: string) {
  if (!isWellFormedPublicSlug(slug)) return null;
  return findPublishedBySlug(getDatabasePool(), slug);
}
