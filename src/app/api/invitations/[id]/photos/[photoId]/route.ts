import { clientKey, createRateLimiter, errorResponse, imageHeaders, isDatabaseUnavailable } from "@/server/http";
import { isUuid, readBearerToken } from "@/server/invitations/secrets";
import { getOwnerPhotoBytes } from "@/server/photos/service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const isLimited = createRateLimiter(600, 60 * 60 * 1000);

/** The owner's copy of a photo, for the builder before the invitation is public. */
export async function GET(request: Request, context: { params: Promise<{ id: string; photoId: string }> }) {
  if (isLimited(clientKey(request))) return errorResponse(429, "rate_limited");
  const { id, photoId } = await context.params;
  const token = readBearerToken(request.headers.get("authorization"));
  if (!isUuid(id) || !isUuid(photoId) || !token) return errorResponse(404, "not_found");
  try {
    const bytes = await getOwnerPhotoBytes(id, token, photoId);
    if (!bytes) return errorResponse(404, "not_found");
    return new Response(new Uint8Array(bytes), { headers: { ...imageHeaders(bytes.length), "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (isDatabaseUnavailable(error)) return errorResponse(503, "storage_unavailable");
    return errorResponse(500, "internal_error");
  }
}
