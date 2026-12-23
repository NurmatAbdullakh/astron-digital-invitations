import { clientKey, createRateLimiter, errorResponse, imageHeaders, isDatabaseUnavailable } from "@/server/http";
import { getPublicPhotoBytes } from "@/server/photos/service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Browsers keep photos for a week, so a guest needs only a handful of requests.
const isLimited = createRateLimiter(600, 60 * 60 * 1000);

/** A gallery photo of an invitation guests can open. Same 404 for unknown, draft and cancelled. */
export async function GET(request: Request, context: { params: Promise<{ slug: string; photoId: string }> }) {
  if (isLimited(clientKey(request))) return errorResponse(429, "rate_limited");
  const { slug, photoId } = await context.params;
  try {
    const bytes = await getPublicPhotoBytes(slug, photoId);
    if (!bytes) return errorResponse(404, "not_found");
    return new Response(new Uint8Array(bytes), { headers: imageHeaders(bytes.length) });
  } catch (error) {
    if (isDatabaseUnavailable(error)) return errorResponse(503, "storage_unavailable");
    return errorResponse(500, "internal_error");
  }
}
