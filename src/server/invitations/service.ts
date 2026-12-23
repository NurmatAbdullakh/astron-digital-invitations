import "server-only";

import type { InvitationDraftInput } from "@/lib/invitations/draft";
import { getDatabasePool, withDatabaseTransaction } from "@/server/db/pool";
import { findByAccess, findPublishedBySlug, insertDraft, isTrialEndedSlug, startTrial, updateDraft } from "./repository";
import { getTrialConfig } from "./trial-config";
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

/** Starts the free trial; null when the trial is switched off. */
export async function startGuestTrial(id: string, accessToken: string) {
  const trial = getTrialConfig();
  if (!trial) return null;
  return withDatabaseTransaction((client) => startTrial(client, id, hashAccessToken(accessToken), trial.days));
}

export async function hasTrialEnded(slug: string) {
  if (!isWellFormedPublicSlug(slug)) return false;
  return isTrialEndedSlug(getDatabasePool(), slug);
}

export async function getPublishedInvitation(slug: string) {
  if (!isWellFormedPublicSlug(slug)) return null;
  return findPublishedBySlug(getDatabasePool(), slug);
}
