import { getAdminCredentials, isAdminAuthorized } from "@/server/admin/auth";

/** Route handlers re-check the login themselves; returns the admin's name or null. */
export function adminName(request: Request) {
  const credentials = getAdminCredentials();
  return credentials && isAdminAuthorized(request.headers.get("authorization"), credentials) ? credentials.username : null;
}

/** Browsers attach Basic credentials to cross-site form posts too, so writes must be same-origin. */
export function isSameOrigin(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if (site) return site === "same-origin";
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  return Boolean(origin && host && URL.canParse(origin) && new URL(origin).host === host);
}
