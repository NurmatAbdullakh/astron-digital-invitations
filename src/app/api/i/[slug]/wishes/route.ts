import { validateWish } from "@/lib/invitations/wishes";
import { clientKey, createRateLimiter, errorResponse, isDatabaseUnavailable, json, readJsonBody } from "@/server/http";
import { isWellFormedGuestCode } from "@/server/invitations/secrets";
import { leaveWish } from "@/server/wishes/service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// A guest writes one or two wishes; a script is cut off quickly.
const isLimited = createRateLimiter(8, 60 * 60 * 1000);

/** Public: a guest leaves a wish in the guest book of an invitation they can open. */
export async function POST(request: Request, context: { params: Promise<{ slug: string }> }) {
  if (isLimited(clientKey(request))) return errorResponse(429, "rate_limited");
  const { slug } = await context.params;
  const body = await readJsonBody(request);
  if (body === undefined) return errorResponse(400, "invalid_body");
  const result = validateWish(body);
  if (!result.ok) return json({ error: "invalid_wish", field: result.field }, 422);
  const rawGuest = (body as { guestCode?: unknown }).guestCode;
  if (rawGuest !== undefined && (typeof rawGuest !== "string" || !isWellFormedGuestCode(rawGuest))) return errorResponse(422, "invalid_guest");
  try {
    const outcome = await leaveWish(slug, result.value, typeof rawGuest === "string" ? rawGuest : null);
    if (outcome.kind === "closed") return errorResponse(404, "not_found");
    if (outcome.kind === "full") return errorResponse(409, "guestbook_full");
    return json({ wish: outcome.wish }, 201);
  } catch (error) {
    if (isDatabaseUnavailable(error)) return errorResponse(503, "storage_unavailable");
    console.error("wish submit failed", error instanceof Error ? error.name : "unknown");
    return errorResponse(500, "internal_error");
  }
}
