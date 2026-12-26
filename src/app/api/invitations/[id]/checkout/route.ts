import { normalizeContact } from "@/server/commerce/orders";
import { beginGuestCheckout } from "@/server/commerce/service";
import { clientKey, createRateLimiter, errorResponse, isDatabaseUnavailable, json, readJsonBody } from "@/server/http";
import { isUuid, readBearerToken } from "@/server/invitations/secrets";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const isLimited = createRateLimiter(30, 60 * 60 * 1000);

type Context = { params: Promise<{ id: string }> };

/** Opens (or reuses) an order at the server-side price and returns the provider payment link. */
export async function POST(request: Request, context: Context) {
  if (isLimited(clientKey(request))) return errorResponse(429, "rate_limited");
  const { id } = await context.params;
  const token = readBearerToken(request.headers.get("authorization"));
  if (!isUuid(id) || !token) return errorResponse(404, "not_found");

  const body = (await readJsonBody(request)) as { provider?: unknown; contact?: unknown } | undefined;
  if (!body || typeof body !== "object") return errorResponse(400, "invalid_body");
  if (body.provider !== "click" && body.provider !== "payme" && body.provider !== "manual") return json({ error: "invalid_checkout", field: "provider" }, 422);
  const contact = normalizeContact(body.contact);
  if (!contact) return json({ error: "invalid_checkout", field: "contact" }, 422);

  try {
    const result = await beginGuestCheckout(id, token, body.provider, contact);
    switch (result.kind) {
      case "ok":
        return json({ orderNumber: result.orderNumber, amountMinor: result.amountMinor, currency: "UZS", payUrl: result.payUrl, manual: result.manual }, 201);
      case "unavailable":
        return errorResponse(503, "checkout_unavailable");
      case "incomplete":
        return errorResponse(422, "invitation_incomplete");
      case "already_paid":
        return errorResponse(409, "already_paid");
      default:
        return errorResponse(404, "not_found");
    }
  } catch (error) {
    if (isDatabaseUnavailable(error)) return errorResponse(503, "storage_unavailable");
    console.error("checkout start failed", error instanceof Error ? error.name : "unknown");
    return errorResponse(500, "internal_error");
  }
}
