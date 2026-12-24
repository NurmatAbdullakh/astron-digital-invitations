import { validateInvitationDraft } from "@/lib/invitations/draft";
import { clientKey, createRateLimiter, errorResponse, isDatabaseUnavailable, json, readJsonBody } from "@/server/http";
import { createGuestDraft } from "@/server/invitations/service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// A guest normally creates one draft; this bounds abuse of anonymous inserts.
const isLimited = createRateLimiter(20, 60 * 60 * 1000);

/** Creates a private guest draft. The access token is returned once and never stored in clear. */
export async function POST(request: Request) {
  if (isLimited(clientKey(request))) return errorResponse(429, "rate_limited");
  const body = await readJsonBody(request);
  if (body === undefined) return errorResponse(400, "invalid_body");
  const result = validateInvitationDraft(body);
  if (!result.ok) return json({ error: "invalid_draft", field: result.field }, 422);

  try {
    const { record, accessToken } = await createGuestDraft(result.value);
    return json({ id: record.id, accessToken, status: record.status, updatedAt: record.updatedAt }, 201);
  } catch (error) {
    if (isDatabaseUnavailable(error)) return errorResponse(503, "storage_unavailable");
    console.error("invitation draft create failed", error instanceof Error ? error.name : "unknown");
    return errorResponse(500, "internal_error");
  }
}
