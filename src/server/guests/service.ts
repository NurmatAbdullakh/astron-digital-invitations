import "server-only";

import { getDatabasePool, withDatabaseTransaction } from "@/server/db/pool";
import { findByAccess } from "@/server/invitations/repository";
import { hashAccessToken, isWellFormedGuestCode, isWellFormedPublicSlug } from "@/server/invitations/secrets";
import { addGuests, findGuestByCode, listGuests, removeGuest } from "./repository";

async function owned(invitationId: string, accessToken: string) {
  return findByAccess(getDatabasePool(), invitationId, hashAccessToken(accessToken));
}

export async function getOwnerGuests(invitationId: string, accessToken: string) {
  const record = await owned(invitationId, accessToken);
  if (!record) return null;
  return {
    publicSlug: record.status === "published" ? record.publicSlug : null,
    locale: record.locale,
    guests: await listGuests(getDatabasePool(), invitationId),
  };
}

export async function addOwnerGuests(invitationId: string, accessToken: string, names: string[]) {
  const record = await owned(invitationId, accessToken);
  if (!record) return null;
  return withDatabaseTransaction((db) => addGuests(db, invitationId, names));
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
