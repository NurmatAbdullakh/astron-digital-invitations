import { createRateLimiter, errorResponse, json } from "@/server/http";
import { buildReply, getBotConfig, readPrivateText, secretMatches, sendMessage } from "@/server/telegram/bot";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// A 4096-character message with entities exceeds the small JSON limit of the other routes.
const MAX_UPDATE_BYTES = 64 * 1024;
// Per chat: every update arrives from Telegram's own addresses.
const isLimited = createRateLimiter(20, 60 * 1000);

export async function POST(request: Request) {
  const config = getBotConfig();
  if (!config) return errorResponse(404, "not_found");
  if (!secretMatches(request.headers.get("x-telegram-bot-api-secret-token"), config.secret)) return errorResponse(401, "unauthorized");

  // Everything past the secret check is answered 200, so Telegram does not redeliver it.
  let update: unknown;
  try {
    const text = Number(request.headers.get("content-length") ?? "0") > MAX_UPDATE_BYTES ? "" : await request.text();
    update = text && text.length <= MAX_UPDATE_BYTES ? JSON.parse(text) : undefined;
  } catch {
    update = undefined;
  }
  const incoming = readPrivateText(update);
  if (incoming && !isLimited(String(incoming.chatId))) {
    await sendMessage(config, buildReply(incoming.chatId, incoming.locale, config.siteUrl));
  }
  return json({ ok: true });
}
