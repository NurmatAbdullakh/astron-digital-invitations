import { isUuid } from "@/server/invitations/secrets";
import { adminDecide } from "@/server/payments/manual/service";
import { adminName, isSameOrigin } from "../../../guard";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const admin = adminName(request);
  const { id } = await context.params;
  if (!admin || !isUuid(id)) return new Response("Not found", { status: 404 });
  if (!isSameOrigin(request)) return new Response("Forbidden", { status: 403 });
  const form = await request.formData().catch(() => null);
  const receiptId = String(form?.get("receiptId") ?? "");
  const action = form?.get("action");
  if (!isUuid(receiptId) || (action !== "approve" && action !== "reject")) return new Response("Bad request", { status: 400 });
  if (action === "approve" && form?.get("bankChecked") !== "yes") return new Response("Bad request", { status: 400 });

  let result: string;
  try {
    result = await adminDecide(action === "approve"
      ? { manualId: id, receiptId, admin, action }
      : { manualId: id, receiptId, admin, action, reason: String(form?.get("reason") ?? "") });
  } catch (error) {
    // A lost race on the unique transaction id rolls the whole approval back.
    if ((error as { code?: string }).code !== "23505") throw error;
    result = "duplicate_transaction";
  }
  // Relative on purpose: behind Nginx the request URL carries the internal host.
  return new Response(null, { status: 303, headers: { Location: `/admin/payments?result=${result}` } });
}
