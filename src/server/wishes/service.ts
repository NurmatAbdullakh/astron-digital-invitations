import "server-only";

import { wishLimits, type WishInput } from "@/lib/invitations/wishes";
import { getDatabasePool, withDatabaseTransaction } from "@/server/db/pool";
import { findByAccess } from "@/server/invitations/repository";
import { hashAccessToken, isWellFormedPublicSlug } from "@/server/invitations/secrets";
import { addWish, listWishes, removeWish } from "./repository";

export async function leaveWish(slug: string, input: WishInput, guestCode: string | null) {
  if (!isWellFormedPublicSlug(slug)) return { kind: "closed" as const };
  return withDatabaseTransaction((db) => addWish(db, slug, input, guestCode));
}

/** Wishes shown on the public page (the page already resolved the invitation). */
export function getPublicWishes(invitationId: string) {
  return listWishes(getDatabasePool(), invitationId, wishLimits.shown);
}

export async function getOwnerWishes(invitationId: string, accessToken: string) {
  const record = await findByAccess(getDatabasePool(), invitationId, hashAccessToken(accessToken));
  if (!record) return null;
  return { enabled: record.details.guestbook, wishes: await listWishes(getDatabasePool(), invitationId) };
}

export async function removeOwnerWish(invitationId: string, accessToken: string, wishId: string) {
  const record = await findByAccess(getDatabasePool(), invitationId, hashAccessToken(accessToken));
  if (!record) return null;
  return removeWish(getDatabasePool(), invitationId, wishId);
}
