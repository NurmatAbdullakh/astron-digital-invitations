import { guestLimits, parseGuestNames } from "@/lib/invitations/guests";
import { clientKey, createRateLimiter, errorResponse, isDatabaseUnavailable, json, readJsonBody } from "@/server/http";
import { isUuid, readBearerToken } from "@/server/invitations/secrets";
import { addOwnerGuests, getOwnerGuests, removeOwnerGuest } from "@/server/guests/service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const isLimited = createRateLimiter(240, 60 * 60 * 1000);
// 200 names of up to 80 Cyrillic characters, as JSON.
const MAX_GUESTS_BODY_BYTES = guestLimits.perRequest * guestLimits.name * 2 + 4096;

type Context = { params: Promise<{ id: string }> };

// Owner only. Wrong id or token answers the same 404 as a missing invitation.
async function authorize(request: Request, context: Context) {
  const { id } = await context.params;
  const token = readBearerToken(request.headers.get("authorization"));
  return isUuid(id) && token ? { id, token } : null;
}

function failure(error: unknown, action: string) {
  if (isDatabaseUnavailable(error)) return errorResponse(503, "storage_unavailable");
  console.error(`guests ${action} failed`, error instanceof Error ? error.name : "unknown");
  return errorResponse(500, "internal_error");
}

export async function GET(request: Request, context: Context) {
  if (isLimited(clientKey(request))) return errorResponse(429, "rate_limited");
  const access = await authorize(request, context);
  if (!access) return errorResponse(404, "not_found");
  try {
    const result = await getOwnerGuests(access.id, access.token);
    return result ? json(result) : errorResponse(404, "not_found");
  } catch (error) {
    return failure(error, "list");
  }
}

/** Body: { names: "one per line" } or { names: ["…"] }. */
export async function POST(request: Request, context: Context) {
  if (isLimited(clientKey(request))) return errorResponse(429, "rate_limited");
  const access = await authorize(request, context);
  if (!access) return errorResponse(404, "not_found");
  const body = await readJsonBody(request, MAX_GUESTS_BODY_BYTES);
  if (!body || typeof body !== "object") return errorResponse(400, "invalid_body");
  const names = parseGuestNames((body as { names?: unknown }).names);
  if (!names) return errorResponse(422, "invalid_names");
  try {
    const result = await addOwnerGuests(access.id, access.token, names);
    if (!result) return errorResponse(404, "not_found");
    if (result.kind === "full") return json({ error: "guest_list_full", limit: result.limit }, 409);
    return json({ guests: result.guests }, 201);
  } catch (error) {
    return failure(error, "add");
  }
}

/** Query: ?guest={id}. Removing a guest keeps their reply but unlinks it. */
export async function DELETE(request: Request, context: Context) {
  if (isLimited(clientKey(request))) return errorResponse(429, "rate_limited");
  const access = await authorize(request, context);
  if (!access) return errorResponse(404, "not_found");
  const guestId = new URL(request.url).searchParams.get("guest") ?? "";
  if (!isUuid(guestId)) return errorResponse(404, "not_found");
  try {
    const removed = await removeOwnerGuest(access.id, access.token, guestId);
    return removed ? json({ removed: true }) : errorResponse(404, "not_found");
  } catch (error) {
    return failure(error, "remove");
  }
}
