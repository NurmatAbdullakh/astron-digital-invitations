import { NextResponse, type NextRequest } from "next/server";
import { getAdminCredentials, isAdminAuthorized } from "@/server/admin/auth";
import { clientKey } from "@/server/http";

const MAX_FAILURES = 20;
const LOCK_MS = 15 * 60 * 1000;
// Failed admin logins per client IP (single app container, ADR-002).
const failures = new Map<string, { count: number; resetAt: number }>();

function isLocked(key: string, now: number) {
  const entry = failures.get(key);
  if (entry && entry.resetAt <= now) failures.delete(key);
  return Boolean(entry && entry.resetAt > now && entry.count >= MAX_FAILURES);
}

function recordFailure(key: string, now: number) {
  const entry = failures.get(key);
  if (!entry || entry.resetAt <= now) failures.set(key, { count: 1, resetAt: now + LOCK_MS });
  else entry.count += 1;
  if (failures.size > 10_000) for (const [k, v] of failures) if (v.resetAt <= now) failures.delete(k);
}

/** Guards /admin with HTTP Basic auth. Without configured credentials the admin does not exist (404). */
export function proxy(request: NextRequest) {
  const credentials = getAdminCredentials();
  if (!credentials) return new NextResponse("Not found", { status: 404 });
  const key = clientKey(request);
  const now = Date.now();
  // Checked before the password, so a locked client cannot keep guessing.
  if (isLocked(key, now)) return new NextResponse("Too many attempts", { status: 429, headers: { "Retry-After": "900" } });
  if (isAdminAuthorized(request.headers.get("authorization"), credentials)) return NextResponse.next();
  // A browser's first request carries no credentials; only wrong ones count.
  if (request.headers.get("authorization")) recordFailure(key, now);
  return new NextResponse("Authentication required", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Astron admin", charset="UTF-8"', "Cache-Control": "no-store" },
  });
}

export const config = { matcher: ["/admin", "/admin/:path*"] };
