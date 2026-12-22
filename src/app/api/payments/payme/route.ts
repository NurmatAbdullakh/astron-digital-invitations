import { NextResponse } from "next/server";
import { getCommerceConfig } from "@/server/commerce/config";
import { handlePaymeRequest, PaymeErrors } from "@/server/commerce/payme";
import { runInTransaction } from "@/server/commerce/service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MAX_BODY_BYTES = 16 * 1024;

/** Payme Merchant API endpoint (JSON-RPC). Payme expects HTTP 200 with a JSON-RPC body, errors included. */
export async function POST(request: Request) {
  const config = getCommerceConfig();
  const rawBody = await request.text().catch(() => "");
  if (!config.payme) {
    return NextResponse.json({ jsonrpc: "2.0", id: null, error: PaymeErrors.insufficientPrivilege }, { headers: { "Cache-Control": "no-store" } });
  }
  if (rawBody.length > MAX_BODY_BYTES) {
    return NextResponse.json({ jsonrpc: "2.0", id: null, error: PaymeErrors.invalidRequest }, { headers: { "Cache-Control": "no-store" } });
  }
  try {
    const body = await handlePaymeRequest({ config: config.payme, run: runInTransaction }, request.headers.get("authorization"), rawBody);
    return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("payme callback failed", error instanceof Error ? error.name : "unknown");
    // A non-JSON-RPC failure makes Payme retry; nothing was committed.
    return NextResponse.json({ error: "internal_error" }, { status: 500 });
  }
}
