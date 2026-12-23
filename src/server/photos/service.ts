import "server-only";

import { getDatabasePool, withDatabaseTransaction } from "@/server/db/pool";
import { findByAccess } from "@/server/invitations/repository";
import { hashAccessToken, isUuid, isWellFormedPublicSlug } from "@/server/invitations/secrets";
import { inspectJpeg } from "./jpeg";
import { addPhoto, listPhotos, readOwnerPhoto, readPublicPhoto, removePhoto } from "./repository";

async function owned(invitationId: string, accessToken: string) {
  return findByAccess(getDatabasePool(), invitationId, hashAccessToken(accessToken));
}

export async function getOwnerPhotos(invitationId: string, accessToken: string) {
  if (!(await owned(invitationId, accessToken))) return null;
  return listPhotos(getDatabasePool(), invitationId);
}

export async function addOwnerPhoto(invitationId: string, accessToken: string, body: Uint8Array) {
  if (!(await owned(invitationId, accessToken))) return null;
  const photo = inspectJpeg(body);
  if (!photo) return { kind: "invalid" as const };
  return withDatabaseTransaction((db) => addPhoto(db, invitationId, photo));
}

export async function removeOwnerPhoto(invitationId: string, accessToken: string, photoId: string) {
  if (!(await owned(invitationId, accessToken))) return null;
  return withDatabaseTransaction((db) => removePhoto(db, invitationId, photoId));
}

export async function getOwnerPhotoBytes(invitationId: string, accessToken: string, photoId: string) {
  if (!(await owned(invitationId, accessToken))) return null;
  return readOwnerPhoto(getDatabasePool(), invitationId, photoId);
}

export async function getPublicPhotoBytes(slug: string, photoId: string) {
  if (!isWellFormedPublicSlug(slug) || !isUuid(photoId)) return null;
  return readPublicPhoto(getDatabasePool(), slug, photoId);
}

/** Photos shown on a public invitation page (the page already resolved the invitation). */
export function getInvitationPhotos(invitationId: string) {
  return listPhotos(getDatabasePool(), invitationId);
}
