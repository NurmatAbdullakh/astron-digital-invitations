import { clientKey, createRateLimiter, errorResponse, isDatabaseUnavailable, json } from "@/server/http";
import { isUuid, readBearerToken } from "@/server/invitations/secrets";
import { MAX_RECEIPT_BYTES, readLimitedBody } from "@/server/payments/manual/files";
import { guestManualStatus, guestSubmitReceipt } from "@/server/payments/manual/service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const HOUR = 60 * 60 * 1000;
const readLimited = createRateLimiter(400, HOUR);
const uploadsPerClient = createRateLimiter(10, HOUR);
const uploadsPerInvitation = createRateLimiter(5, HOUR);

type Context = { params: Promise<{ id: string }> };

async function authorize(request: Request, context: Context) {
  const { id } = await context.params;
  const token = readBearerToken(request.headers.get("authorization"));
  return isUuid(id) && token ? { id: id.toLowerCase(), token } : null;
}

function failure(error: unknown) {
  if (isDatabaseUnavailable(error)) return errorResponse(503, "storage_unavailable");
  console.error("manual payment request failed", error instanceof Error ? error.name : "unknown");
  return errorResponse(500, "internal_error");
}

export async function GET(request: Request, context: Context) {
  if (readLimited(clientKey(request))) return errorResponse(429, "rate_limited");
  const access = await authorize(request, context);
  if (!access) return errorResponse(404, "not_found");
  try {
    const view = await guestManualStatus(access.id, access.token);
    return view ? json({ status: view.status, reason: view.reason }) : errorResponse(404, "not_found");
  } catch (error) {
    return failure(error);
  }
}

/** The body is the image itself (JPEG, PNG or WebP, at most 5 MB). */
export async function POST(request: Request, context: Context) {
  if (uploadsPerClient(clientKey(request))) return errorResponse(429, "rate_limited");
  const access = await authorize(request, context);
  if (!access) return errorResponse(404, "not_found");
  if (uploadsPerInvitation(access.id)) return errorResponse(429, "rate_limited");
  try {
    const bytes = await readLimitedBody(request, MAX_RECEIPT_BYTES);
    if (bytes === "too_large") return errorResponse(413, "too_large");
    if (!bytes) return errorResponse(400, "invalid_body");
    const result = await guestSubmitReceipt(access.id, access.token, bytes);
    switch (result.kind) {
      case "ok":
        return json({ status: result.status }, 201);
      case "unsupported_type":
        return errorResponse(415, "unsupported_type");
      case "not_accepting":
        return errorResponse(409, "not_accepting");
      case "unavailable":
        return errorResponse(503, "checkout_unavailable");
      default:
        return errorResponse(404, "not_found");
    }
  } catch (error) {
    return failure(error);
  }
}
