import { validateInvitationDraft } from "@/lib/invitations/draft";
import { clientKey, createRateLimiter, errorResponse, isDatabaseUnavailable, json, readJsonBody } from "@/server/http";
import { isUuid, readBearerToken } from "@/server/invitations/secrets";
import { getGuestInvitationStatus } from "@/server/commerce/service";
import { shareableSlug } from "@/server/invitations/repository";
import { getGuestDraft, saveGuestDraft } from "@/server/invitations/service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Autosave sends at most one request every couple of seconds per editor.
const isLimited = createRateLimiter(240, 60 * 60 * 1000);

type Context = { params: Promise<{ id: string }> };

// Unknown id, wrong token, expired or revoked token all answer the same 404,
// so the endpoint cannot be used to discover which invitation ids exist.
async function authorize(request: Request, context: Context) {
  const { id } = await context.params;
  const token = readBearerToken(request.headers.get("authorization"));
  if (!isUuid(id) || !token) return null;
  return { id, token };
}

function failure(error: unknown, action: string) {
  if (isDatabaseUnavailable(error)) return errorResponse(503, "storage_unavailable");
  console.error(`invitation draft ${action} failed`, error instanceof Error ? error.name : "unknown");
  return errorResponse(500, "internal_error");
}

function present(record: Awaited<ReturnType<typeof getGuestDraft>> & object) {
  return {
    id: record.id,
    status: record.status,
    locale: record.locale,
    eventType: record.eventType,
    templateId: record.templateId,
    details: record.details,
    updatedAt: record.updatedAt,
    publicSlug: shareableSlug(record),
    trialEndsAt: record.trialEndsAt,
  };
}

export async function GET(request: Request, context: Context) {
  if (isLimited(clientKey(request))) return errorResponse(429, "rate_limited");
  const access = await authorize(request, context);
  if (!access) return errorResponse(404, "not_found");
  try {
    const found = await getGuestInvitationStatus(access.id, access.token);
    if (!found) return errorResponse(404, "not_found");
    const { order } = found;
    return json({
      ...present(found.record),
      order: order ? { orderNumber: order.orderNumber, status: order.status, amountMinor: order.amountMinor, currency: order.currency, paidAt: order.paidAt } : null,
    });
  } catch (error) {
    return failure(error, "read");
  }
}

export async function PUT(request: Request, context: Context) {
  if (isLimited(clientKey(request))) return errorResponse(429, "rate_limited");
  const access = await authorize(request, context);
  if (!access) return errorResponse(404, "not_found");
  const body = await readJsonBody(request);
  if (body === undefined) return errorResponse(400, "invalid_body");
  const result = validateInvitationDraft(body);
  if (!result.ok) return json({ error: "invalid_draft", field: result.field }, 422);
  try {
    const outcome = await saveGuestDraft(access.id, access.token, result.value);
    if (outcome.kind === "not_found") return errorResponse(404, "not_found");
    if (outcome.kind === "locked") return json({ error: "not_editable", status: outcome.status, reason: outcome.reason }, 409);
    if (outcome.kind === "incomplete") return json({ error: "invitation_incomplete" }, 422);
    return json(present(outcome.record));
  } catch (error) {
    return failure(error, "update");
  }
}
