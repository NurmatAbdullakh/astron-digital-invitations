import { createHash, timingSafeEqual } from "node:crypto";

// HTTP Basic auth for the internal admin. Off (404) unless both env vars are set;
// the password must be long enough that online guessing behind the rate limit is hopeless.

export const MIN_ADMIN_PASSWORD_LENGTH = 16;

export type AdminCredentials = { username: string; password: string };

export function getAdminCredentials(env: Record<string, string | undefined> = process.env): AdminCredentials | null {
  const username = env.ADMIN_USERNAME?.trim();
  const password = env.ADMIN_PASSWORD;
  if (!username || !password || password.length < MIN_ADMIN_PASSWORD_LENGTH) return null;
  return { username, password };
}

const digest = (value: string) => createHash("sha256").update(value, "utf8").digest();

/** Constant-time check of an `Authorization: Basic …` header. */
export function isAdminAuthorized(header: string | null, credentials: AdminCredentials) {
  if (!header?.startsWith("Basic ")) return false;
  let decoded: string;
  try {
    decoded = Buffer.from(header.slice(6).trim(), "base64").toString("utf8");
  } catch {
    return false;
  }
  const separator = decoded.indexOf(":");
  if (separator < 0) return false;
  const userOk = timingSafeEqual(digest(decoded.slice(0, separator)), digest(credentials.username));
  const passOk = timingSafeEqual(digest(decoded.slice(separator + 1)), digest(credentials.password));
  return userOk && passOk;
}
