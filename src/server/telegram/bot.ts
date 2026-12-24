import { createHash, timingSafeEqual } from "node:crypto";
import { localeFromLanguageCode, type EntryTarget, type Locale } from "../../lib/i18n/locale";

// Telegram bot that opens the site as a Mini App. There is no Telegram login and
// nothing is authorised by Telegram identity, so initData is deliberately not used.

export type BotLocale = Locale;

export type BotConfig = { token: string; secret: string; siteUrl: string; apiBase: string };

type Env = Record<string, string | undefined>;

/** Undefined (webhook off) unless both the token and the webhook secret are set. */
export function getBotConfig(env: Env = process.env): BotConfig | undefined {
  const token = env.TELEGRAM_BOT_TOKEN?.trim();
  const secret = env.TELEGRAM_WEBHOOK_SECRET?.trim();
  if (!token || !secret) return undefined;
  return {
    token,
    secret,
    siteUrl: (env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000").replace(/\/+$/, ""),
    // Overridden only by tests and local smoke runs.
    apiBase: env.TELEGRAM_API_BASE?.trim() || "https://api.telegram.org",
  };
}

/** Constant-time comparison; hashing first makes the lengths equal. */
export function secretMatches(header: string | null, secret: string) {
  if (header === null) return false;
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(header), digest(secret));
}

const replies: Record<BotLocale, { text: string; templates: string; mine: string }> = {
  uz: { text: "Astron’ga xush kelibsiz! Dizayn tanlang va raqamli taklifnoma yarating.", templates: "Shablonlarni ko‘rish", mine: "Mening taklifnomalarim" },
  ru: { text: "Добро пожаловать в Astron! Выберите дизайн и создайте цифровое приглашение.", templates: "Выбрать дизайн", mine: "Мои приглашения" },
  en: { text: "Welcome to Astron! Pick a design and create a digital invitation.", templates: "Browse templates", mine: "My invitations" },
};

let warnedInsecure = false;

/** Without a supported language the buttons open `/`, where the visitor's choice (or the picker) decides. */
export function buildReply(chatId: number, locale: BotLocale | undefined, siteUrl: string) {
  // Telegram accepts web_app buttons only with HTTPS URLs.
  const secure = siteUrl.startsWith("https://");
  if (!secure && !warnedInsecure) {
    warnedInsecure = true;
    console.warn("telegram: NEXT_PUBLIC_SITE_URL is not https, sending URL buttons instead of web_app buttons");
  }
  const button = (text: string, target: EntryTarget) => {
    const url = locale ? `${siteUrl}/${locale}/${target}` : `${siteUrl}/${target === "my" ? "?next=my" : ""}`;
    return secure ? { text, web_app: { url } } : { text, url };
  };
  const t = replies[locale ?? "uz"];
  return {
    chat_id: chatId,
    text: t.text,
    reply_markup: { inline_keyboard: [[button(t.templates, "templates")], [button(t.mine, "my")]] },
  };
}

type Update = {
  message?: {
    text?: unknown;
    chat?: { id?: unknown; type?: unknown };
    from?: { language_code?: unknown; is_bot?: unknown };
  };
};

/** The chat to answer, or undefined: only text from a person in a private chat (web_app buttons work nowhere else). */
export function readPrivateText(update: unknown) {
  const message = (update as Update | null | undefined)?.message;
  if (!message || typeof message.text !== "string" || message.from?.is_bot) return undefined;
  const chatId = message.chat?.id;
  if (message.chat?.type !== "private" || typeof chatId !== "number") return undefined;
  return { chatId, locale: localeFromLanguageCode(message.from?.language_code) };
}

/** Never throws and never logs the URL (it contains the token). */
export async function sendMessage(config: BotConfig, body: ReturnType<typeof buildReply>) {
  try {
    const response = await fetch(`${config.apiBase}/bot${config.token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) console.error(`telegram: sendMessage failed with status ${response.status}`);
  } catch {
    console.error("telegram: sendMessage request failed");
  }
}
