import { validateRsvp } from "@/lib/invitations/rsvp";
import { clientKey, createRateLimiter, errorResponse, isDatabaseUnavailable, json, readJsonBody } from "@/server/http";
import { isWellFormedAccessToken, isWellFormedGuestCode } from "@/server/invitations/secrets";
import { answerInvitation } from "@/server/rsvp/service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// A family answering from one phone sends a handful; a script gets cut off quickly.
const isLimited = createRateLimiter(20, 60 * 60 * 1000);

type Context = { params: Promise<{ slug: string }> };

/** Public: a guest answers a published invitation. The edit token travels in the body, never in a URL. */
export async function POST(request: Request, context: Context) {
  if (isLimited(clientKey(request))) return errorResponse(429, "rate_limited");
  const { slug } = await context.params;
  const body = await readJsonBody(request);
  if (body === undefined) return errorResponse(400, "invalid_body");
  const result = validateRsvp(body);
  if (!result.ok) return json({ error: "invalid_rsvp", field: result.field }, 422);
  const rawToken = (body as { editToken?: unknown }).editToken;
  if (rawToken !== undefined && (typeof rawToken !== "string" || !isWellFormedAccessToken(rawToken))) return errorResponse(422, "invalid_token");
  const rawGuest = (body as { guestCode?: unknown }).guestCode;
  if (rawGuest !== undefined && (typeof rawGuest !== "string" || !isWellFormedGuestCode(rawGuest))) return errorResponse(422, "invalid_guest");
  try {
    const outcome = await answerInvitation(slug, result.value, typeof rawToken === "string" ? rawToken : null, typeof rawGuest === "string" ? rawGuest : null);
    if (outcome.kind === "closed") return errorResponse(404, "not_found");
    if (outcome.kind === "full") return errorResponse(409, "rsvp_full");
    if (outcome.kind === "unknown_token") return errorResponse(409, "unknown_token");
    if (outcome.kind === "created") return json({ status: "created", editToken: outcome.editToken }, 201);
    return json({ status: "updated" });
  } catch (error) {
    if (isDatabaseUnavailable(error)) return errorResponse(503, "storage_unavailable");
    console.error("rsvp submit failed", error instanceof Error ? error.name : "unknown");
    return errorResponse(500, "internal_error");
  }
}
