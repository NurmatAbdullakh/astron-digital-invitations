import { createHash, randomBytes } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

export const MAX_RECEIPT_BYTES = 5 * 1024 * 1024;

export type ReceiptMime = "image/jpeg" | "image/png" | "image/webp";
const extensions: Record<ReceiptMime, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const FILE_NAME = /^[0-9a-f]{32}\.(jpg|png|webp)$/;

/** The type comes from the content, never from the client's header or file name. */
export function sniffImage(bytes: Uint8Array): ReceiptMime | null {
  const at = (offset: number, ...expected: number[]) => expected.every((value, i) => bytes[offset + i] === value);
  if (at(0, 0xff, 0xd8, 0xff)) return "image/jpeg";
  if (at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "image/png";
  if (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return "image/webp";
  return null;
}

/** Reads a request body, giving up as soon as it exceeds the limit. */
export async function readLimitedBody(request: Request, limit = MAX_RECEIPT_BYTES): Promise<Buffer | "too_large" | null> {
  if (Number(request.headers.get("content-length") ?? "0") > limit) return "too_large";
  if (!request.body) return null;
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > limit) {
      await reader.cancel();
      return "too_large";
    }
    chunks.push(value);
  }
  return size ? Buffer.concat(chunks) : null;
}

export const sha256 = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

export async function saveReceiptFile(dir: string, bytes: Buffer, mime: ReceiptMime) {
  const name = `${randomBytes(16).toString("hex")}.${extensions[mime]}`;
  await mkdir(/* turbopackIgnore: true */ dir, { recursive: true, mode: 0o700 });
  await writeFile(path.join(/* turbopackIgnore: true */ dir, name), bytes, { flag: "wx", mode: 0o600 });
  return name;
}

export async function readReceiptFile(dir: string, name: string) {
  if (!FILE_NAME.test(name)) throw new Error("Invalid receipt file name.");
  return readFile(path.join(/* turbopackIgnore: true */ dir, name));
}

export async function removeReceiptFile(dir: string, name: string) {
  await unlink(path.join(/* turbopackIgnore: true */ dir, name)).catch(() => undefined);
}
