import { photoLimits } from "@/lib/invitations/photos";
import { clientKey, createRateLimiter, errorResponse, isDatabaseUnavailable, json, readBinaryBody } from "@/server/http";
import { isUuid, readBearerToken } from "@/server/invitations/secrets";
import { addOwnerPhoto, getOwnerPhotos, removeOwnerPhoto } from "@/server/photos/service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const isLimited = createRateLimiter(240, 60 * 60 * 1000);
// Uploads are heavier: 60 an hour is ten full galleries.
const isUploadLimited = createRateLimiter(60, 60 * 60 * 1000);

type Context = { params: Promise<{ id: string }> };

// Owner only. Wrong id or token answers the same 404 as a missing invitation.
async function authorize(request: Request, context: Context) {
  const { id } = await context.params;
  const token = readBearerToken(request.headers.get("authorization"));
  return isUuid(id) && token ? { id, token } : null;
}

function failure(error: unknown, action: string) {
  if (isDatabaseUnavailable(error)) return errorResponse(503, "storage_unavailable");
  console.error(`photos ${action} failed`, error instanceof Error ? error.name : "unknown");
  return errorResponse(500, "internal_error");
}

export async function GET(request: Request, context: Context) {
  if (isLimited(clientKey(request))) return errorResponse(429, "rate_limited");
  const access = await authorize(request, context);
  if (!access) return errorResponse(404, "not_found");
  try {
    const photos = await getOwnerPhotos(access.id, access.token);
    return photos ? json({ photos }) : errorResponse(404, "not_found");
  } catch (error) {
    return failure(error, "list");
  }
}

/** Body: the JPEG itself (Content-Type: image/jpeg), re-encoded by the builder. */
export async function POST(request: Request, context: Context) {
  if (isUploadLimited(clientKey(request))) return errorResponse(429, "rate_limited");
  const access = await authorize(request, context);
  if (!access) return errorResponse(404, "not_found");
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "image/jpeg") return errorResponse(415, "unsupported_media_type");
  const body = await readBinaryBody(request, photoLimits.maxBytes);
  if (!body) return errorResponse(413, "photo_too_large");
  try {
    const result = await addOwnerPhoto(access.id, access.token, body);
    if (!result) return errorResponse(404, "not_found");
    if (result.kind === "invalid") return errorResponse(422, "invalid_photo");
    if (result.kind === "full") return errorResponse(409, "gallery_full");
    if (result.kind === "locked") return result.reason === "not_found" ? errorResponse(404, "not_found") : json({ error: "not_editable", reason: result.reason }, 409);
    return json({ photo: result.photo }, 201);
  } catch (error) {
    return failure(error, "add");
  }
}

/** Query: ?photo={id}. */
export async function DELETE(request: Request, context: Context) {
  if (isLimited(clientKey(request))) return errorResponse(429, "rate_limited");
  const access = await authorize(request, context);
  if (!access) return errorResponse(404, "not_found");
  const photoId = new URL(request.url).searchParams.get("photo") ?? "";
  if (!isUuid(photoId)) return errorResponse(404, "not_found");
  try {
    const removed = await removeOwnerPhoto(access.id, access.token, photoId);
    return removed ? json({ removed: true }) : errorResponse(404, "not_found");
  } catch (error) {
    return failure(error, "remove");
  }
}
