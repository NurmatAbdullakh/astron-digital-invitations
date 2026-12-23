import { clientKey, createRateLimiter, errorResponse, isDatabaseUnavailable, json } from "@/server/http";
import { isUuid, readBearerToken } from "@/server/invitations/secrets";
import { getOwnerWishes, removeOwnerWish } from "@/server/wishes/service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const isLimited = createRateLimiter(240, 60 * 60 * 1000);

type Context = { params: Promise<{ id: string }> };

// Owner only. Wrong id or token answers the same 404 as a missing invitation.
async function authorize(request: Request, context: Context) {
  const { id } = await context.params;
  const token = readBearerToken(request.headers.get("authorization"));
  return isUuid(id) && token ? { id, token } : null;
}

function failure(error: unknown, action: string) {
  if (isDatabaseUnavailable(error)) return errorResponse(503, "storage_unavailable");
  console.error(`wishes ${action} failed`, error instanceof Error ? error.name : "unknown");
  return errorResponse(500, "internal_error");
}

export async function GET(request: Request, context: Context) {
  if (isLimited(clientKey(request))) return errorResponse(429, "rate_limited");
  const access = await authorize(request, context);
  if (!access) return errorResponse(404, "not_found");
  try {
    const result = await getOwnerWishes(access.id, access.token);
    return result ? json(result) : errorResponse(404, "not_found");
  } catch (error) {
    return failure(error, "list");
  }
}

/** Query: ?wish={id}. */
export async function DELETE(request: Request, context: Context) {
  if (isLimited(clientKey(request))) return errorResponse(429, "rate_limited");
  const access = await authorize(request, context);
  if (!access) return errorResponse(404, "not_found");
  const wishId = new URL(request.url).searchParams.get("wish") ?? "";
  if (!isUuid(wishId)) return errorResponse(404, "not_found");
  try {
    const removed = await removeOwnerWish(access.id, access.token, wishId);
    return removed ? json({ removed: true }) : errorResponse(404, "not_found");
  } catch (error) {
    return failure(error, "remove");
  }
}
