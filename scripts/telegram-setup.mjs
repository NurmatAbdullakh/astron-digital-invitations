// One-off bot setup: webhook, menu button, commands and descriptions. Safe to re-run.
// Needs TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET and an https NEXT_PUBLIC_SITE_URL.
const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
const secret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
const apiBase = process.env.TELEGRAM_API_BASE?.trim() || "https://api.telegram.org";

if (!token || !secret || !siteUrl?.startsWith("https://")) {
  console.error("Set TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET and an https NEXT_PUBLIC_SITE_URL.");
  process.exit(1);
}
if (!/^[A-Za-z0-9_-]{1,256}$/.test(secret)) {
  console.error("TELEGRAM_WEBHOOK_SECRET may contain only A-Z, a-z, 0-9, _ and - (use: openssl rand -hex 32).");
  process.exit(1);
}

const texts = {
  uz: { start: "Boshlash", short: "Raqamli taklifnomalar: to‘y, tug‘ilgan kun va boshqa bayramlar.", long: "Astron — raqamli taklifnomalar. Dizayn tanlang, ma’lumotlarni kiriting va havolani mehmonlarga yuboring." },
  ru: { start: "Начать", short: "Цифровые приглашения на свадьбу, день рождения и другие праздники.", long: "Astron — цифровые приглашения. Выберите дизайн, заполните детали и отправьте ссылку гостям." },
  en: { start: "Start", short: "Digital invitations for weddings, birthdays and celebrations.", long: "Astron — digital invitations. Pick a design, add your details and send the link to your guests." },
};

const calls = [
  ["setWebhook", { url: `${siteUrl}/api/telegram/webhook`, secret_token: secret, allowed_updates: ["message"] }],
  ["setChatMenuButton", { menu_button: { type: "web_app", text: "Astron", web_app: { url: `${siteUrl}/uz/templates` } } }],
  // Uzbek is the default for users whose language has no own entry.
  ...["", "uz", "ru", "en"].flatMap((code) => {
    const t = texts[code || "uz"];
    const language = code ? { language_code: code } : {};
    return [
      ["setMyCommands", { commands: [{ command: "start", description: t.start }], ...language }],
      ["setMyDescription", { description: t.long, ...language }],
      ["setMyShortDescription", { short_description: t.short, ...language }],
    ];
  }),
];

let failed = false;
for (const [method, body] of calls) {
  const label = body.language_code ? `${method} (${body.language_code})` : method;
  try {
    const response = await fetch(`${apiBase}/bot${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10_000),
    });
    const result = await response.json();
    if (result.ok) console.log(`ok    ${label}`);
    else {
      failed = true;
      console.log(`FAIL  ${label}: ${result.error_code} ${String(result.description).replaceAll(token, "***")}`);
    }
  } catch {
    failed = true;
    console.log(`FAIL  ${label}: request failed`);
  }
}
process.exit(failed ? 1 : 0);
