import { clientKey, createRateLimiter, errorResponse, isDatabaseUnavailable, json } from "@/server/http";
import { isUuid, readBearerToken } from "@/server/invitations/secrets";
import { getOwnerRsvp } from "@/server/rsvp/service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const isLimited = createRateLimiter(240, 60 * 60 * 1000);

type Context = { params: Promise<{ id: string }> };

/** Owner only: guest answers and totals. Wrong id or token answers the same 404. */
export async function GET(request: Request, context: Context) {
  if (isLimited(clientKey(request))) return errorResponse(429, "rate_limited");
  const { id } = await context.params;
  const token = readBearerToken(request.headers.get("authorization"));
  if (!isUuid(id) || !token) return errorResponse(404, "not_found");
  try {
    const result = await getOwnerRsvp(id, token);
    if (!result) return errorResponse(404, "not_found");
    return json(result);
  } catch (error) {
    if (isDatabaseUnavailable(error)) return errorResponse(503, "storage_unavailable");
    console.error("rsvp list failed", error instanceof Error ? error.name : "unknown");
    return errorResponse(500, "internal_error");
  }
}
