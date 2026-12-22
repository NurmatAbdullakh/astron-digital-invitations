import { NextResponse } from "next/server";
import { handleClickRequest } from "@/server/commerce/click";
import { getCommerceConfig } from "@/server/commerce/config";
import { runInTransaction } from "@/server/commerce/service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Click SHOP API Complete (action 1). */
export async function POST(request: Request) {
  const config = getCommerceConfig();
  if (!config.click) return NextResponse.json({ error: -8, error_note: "Service unavailable" }, { headers: { "Cache-Control": "no-store" } });
  const rawBody = await request.text().catch(() => "");
  if (rawBody.length > 4096) return NextResponse.json({ error: -8, error_note: "Error in request from click" });
  try {
    const body = await handleClickRequest({ config: config.click, run: runInTransaction }, 1, rawBody);
    return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("click complete failed", error instanceof Error ? error.name : "unknown");
    return NextResponse.json({ error: -7, error_note: "Failed to update order" }, { status: 500 });
  }
}
