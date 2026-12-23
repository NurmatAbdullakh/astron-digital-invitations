import { NextResponse } from "next/server";

export const MAX_JSON_BODY_BYTES = 8 * 1024;

const noStore = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" };

export function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: noStore });
}

export function errorResponse(status: number, code: string) {
  return json({ error: code }, status);
}

/** Reads a small JSON body; returns undefined when it is missing, too large or not JSON. */
export async function readJsonBody(request: Request, maxBytes = MAX_JSON_BODY_BYTES): Promise<unknown> {
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > maxBytes) return undefined;
  const text = await request.text().catch(() => "");
  if (!text || new TextEncoder().encode(text).length > maxBytes) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** Reads a binary body up to maxBytes; undefined when it is missing or larger. Stops reading at the limit. */
export async function readBinaryBody(request: Request, maxBytes: number): Promise<Uint8Array | undefined> {
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > maxBytes || !request.body) return undefined;
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read().catch(() => ({ done: true, value: undefined }));
    if (done || !value) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => undefined);
      return undefined;
    }
    chunks.push(value);
  }
  if (total === 0) return undefined;
  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { body.set(chunk, offset); offset += chunk.byteLength; }
  return body;
}

/** Headers for an image that only changes by getting a new id. Kept in browsers, not in shared caches. */
export function imageHeaders(byteLength: number) {
  return {
    "Content-Type": "image/jpeg",
    "Content-Length": String(byteLength),
    "Cache-Control": "private, max-age=604800, immutable",
    "Content-Disposition": "inline",
    "Cross-Origin-Resource-Policy": "same-origin",
    "Referrer-Policy": "no-referrer",
  };
}

/**
 * Fixed-window, per-process rate limiter. The app runs as one container on the
 * VPS (ADR-002); a shared store is needed before running several replicas.
 */
export function createRateLimiter(limit: number, windowMs: number) {
  const hits = new Map<string, { count: number; resetAt: number }>();
  return function isLimited(key: string, now = Date.now()) {
    const entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      if (hits.size > 10_000) for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
      return false;
    }
    entry.count += 1;
    return entry.count > limit;
  };
}

export function clientKey(request: Request) {
  // Nginx appends the real client address to X-Forwarded-For ($proxy_add_x_forwarded_for,
  // ops/nginx-invitation.conf.example). Earlier entries come from the client and can be forged,
  // so only the last one is trusted. X-Real-IP is not set by our proxy and is ignored.
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",").at(-1)?.trim() || "unknown";
}

/** Database not configured or unreachable: answer 503 without leaking details. */
export function isDatabaseUnavailable(error: unknown) {
  if (!(error instanceof Error)) return false;
  const code = (error as { code?: string }).code;
  return error.message.startsWith("DATABASE_") || code === "ECONNREFUSED" || code === "ENOTFOUND" || code === "ETIMEDOUT"
    || code === "57P01" || code === "57P03" || code === "53300" || /timeout|terminated/i.test(error.message);
}
