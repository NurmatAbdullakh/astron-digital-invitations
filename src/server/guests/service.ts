import "server-only";

import { getDatabasePool, withDatabaseTransaction } from "@/server/db/pool";
import { guestLimits } from "@/lib/invitations/guests";
import { findByAccess, shareableSlug } from "@/server/invitations/repository";
import { DEFAULT_TRIAL_GUEST_LIMIT, getTrialConfig } from "@/server/invitations/trial-config";
import { hashAccessToken, isWellFormedGuestCode, isWellFormedPublicSlug } from "@/server/invitations/secrets";
import { addGuests, findGuestByCode, listGuests, removeGuest } from "./repository";

async function owned(invitationId: string, accessToken: string) {
  return findByAccess(getDatabasePool(), invitationId, hashAccessToken(accessToken));
}

export async function getOwnerGuests(invitationId: string, accessToken: string) {
  const record = await owned(invitationId, accessToken);
  if (!record) return null;
  return {
    publicSlug: shareableSlug(record),
    locale: record.locale,
    limit: guestLimitFor(record.status),
    guests: await listGuests(getDatabasePool(), invitationId),
  };
}

/** Paid invitations take the full list; before payment (the free trial) the list is short. */
function guestLimitFor(status: string) {
  return status === "published" || status === "paid" ? guestLimits.perInvitation : getTrialConfig()?.guestLimit ?? DEFAULT_TRIAL_GUEST_LIMIT;
}

export async function addOwnerGuests(invitationId: string, accessToken: string, names: string[]) {
  const record = await owned(invitationId, accessToken);
  if (!record) return null;
  const limit = guestLimitFor(record.status);
  const result = await withDatabaseTransaction((db) => addGuests(db, invitationId, names, undefined, limit));
  return { ...result, limit };
}

export async function removeOwnerGuest(invitationId: string, accessToken: string, guestId: string) {
  const record = await owned(invitationId, accessToken);
  if (!record) return null;
  return removeGuest(getDatabasePool(), invitationId, guestId);
}

/** Guest name for a personal link; a malformed or unknown code simply shows the general invitation. */
export async function getGuestForLink(slug: string, code: string | undefined) {
  if (!code || !isWellFormedGuestCode(code) || !isWellFormedPublicSlug(slug)) return null;
  return findGuestByCode(getDatabasePool(), slug, code);
}
