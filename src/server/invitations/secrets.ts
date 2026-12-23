import { createHash, randomBytes, randomInt } from "node:crypto";

// Guest access tokens: 256 bits of randomness, returned to the guest once and
// stored only as a SHA-256 hash (invitation_access_tokens.token_sha256).
const ACCESS_TOKEN_BYTES = 32;
const ACCESS_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

// Public slugs: opaque, payload-free, 12 characters from a 31-letter alphabet
// without look-alikes (0/o, 1/l/i): about 59 bits, too sparse to enumerate.
const SLUG_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
export const PUBLIC_SLUG_LENGTH = 12;
const SLUG_PATTERN = new RegExp(`^[${SLUG_ALPHABET}]{${PUBLIC_SLUG_LENGTH}}$`);

export const GUEST_TOKEN_TTL_DAYS = 180;

export function createAccessToken(): string {
  return randomBytes(ACCESS_TOKEN_BYTES).toString("base64url");
}

export function isWellFormedAccessToken(value: string): boolean {
  return ACCESS_TOKEN_PATTERN.test(value);
}

export function hashAccessToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export function createPublicSlug(): string {
  let slug = "";
  for (let i = 0; i < PUBLIC_SLUG_LENGTH; i += 1) slug += SLUG_ALPHABET[randomInt(SLUG_ALPHABET.length)];
  return slug;
}

export function isWellFormedPublicSlug(value: string): boolean {
  return SLUG_PATTERN.test(value);
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

/** Reads `Authorization: Bearer <token>`; tokens never travel in URLs. */
export function readBearerToken(header: string | null): string | null {
  if (!header) return null;
  const match = /^Bearer\s+(\S+)$/i.exec(header.trim());
  return match && isWellFormedAccessToken(match[1]) ? match[1] : null;
}

// Guest codes: 10 characters from the slug alphabet, about 49 bits. They only reveal
// a guest's name on an invitation whose link is already known.
export const GUEST_CODE_LENGTH = 10;
const GUEST_CODE_PATTERN = new RegExp(`^[${SLUG_ALPHABET}]{${GUEST_CODE_LENGTH}}$`);

export function createGuestCode(): string {
  let code = "";
  for (let i = 0; i < GUEST_CODE_LENGTH; i += 1) code += SLUG_ALPHABET[randomInt(SLUG_ALPHABET.length)];
  return code;
}

export function isWellFormedGuestCode(value: string): boolean {
  return GUEST_CODE_PATTERN.test(value);
}
