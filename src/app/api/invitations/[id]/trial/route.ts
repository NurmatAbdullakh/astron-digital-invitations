import { clientKey, createRateLimiter, errorResponse, isDatabaseUnavailable, json } from "@/server/http";
import { shareableSlug } from "@/server/invitations/repository";
import { isUuid, readBearerToken } from "@/server/invitations/secrets";
import { startGuestTrial } from "@/server/invitations/service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Each trial needs a new complete invitation; a handful a day per address is plenty.
const isLimited = createRateLimiter(5, 24 * 60 * 60 * 1000);

/** Owner starts the free trial: the invitation's link starts working before payment. */
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const token = readBearerToken(request.headers.get("authorization"));
  if (!isUuid(id) || !token) return errorResponse(404, "not_found");
  if (isLimited(clientKey(request))) return errorResponse(429, "rate_limited");
  try {
    const result = await startGuestTrial(id, token);
    if (!result) return errorResponse(503, "trial_unavailable");
    if (result.kind === "not_found") return errorResponse(404, "not_found");
    if (result.kind === "already_paid") return errorResponse(409, "already_paid");
    if (result.kind === "used") return errorResponse(409, "trial_used");
    if (result.kind === "incomplete") return errorResponse(422, "invitation_incomplete");
    if (result.kind === "too_soon") return errorResponse(422, "event_too_soon");
    return json({ publicSlug: shareableSlug(result.record), trialEndsAt: result.record.trialEndsAt }, result.kind === "started" ? 201 : 200);
  } catch (error) {
    if (isDatabaseUnavailable(error)) return errorResponse(503, "storage_unavailable");
    console.error("trial start failed", error instanceof Error ? error.name : "unknown");
    return errorResponse(500, "internal_error");
  }
}
