import { isUuid } from "@/server/invitations/secrets";
import { adminReceiptImage } from "@/server/payments/manual/service";
import { adminName } from "../../guard";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!adminName(request) || !isUuid(id)) return new Response("Not found", { status: 404 });
  const image = await adminReceiptImage(id).catch(() => null);
  if (!image) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(image.bytes), {
    headers: { "Content-Type": image.mime, "Cache-Control": "private, no-store", "Content-Disposition": "inline", "X-Content-Type-Options": "nosniff" },
  });
}
