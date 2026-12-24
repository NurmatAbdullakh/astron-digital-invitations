import assert from "node:assert/strict";
import test from "node:test";
import { POST } from "@/app/api/telegram/webhook/route";
import { buildReply, readPrivateText, secretMatches } from "./bot";

test("an unsupported language opens the site root", () => {
  const message = { text: "/start", chat: { id: 1, type: "private" } };
  assert.equal(readPrivateText({ message: { ...message, from: { language_code: "en-GB" } } })?.locale, "en");
  assert.equal(readPrivateText({ message: { ...message, from: { language_code: "de" } } })?.locale, undefined);
  const rows = buildReply(1, undefined, "https://invite.example.uz").reply_markup.inline_keyboard;
  assert.deepEqual(rows.map((row) => "web_app" in row[0] && row[0].web_app?.url), ["https://invite.example.uz/", "https://invite.example.uz/?next=my"]);
});

test("web_app buttons need https, otherwise plain URL buttons", () => {
  const secure = buildReply(1, "ru", "https://invite.example.uz").reply_markup.inline_keyboard;
  assert.deepEqual(secure[0][0], { text: "Выбрать дизайн", web_app: { url: "https://invite.example.uz/ru/templates" } });
  assert.deepEqual(secure[1][0], { text: "Мои приглашения", web_app: { url: "https://invite.example.uz/ru/my" } });
  const warn = console.warn;
  console.warn = () => undefined;
  const plain = buildReply(1, "uz", "http://localhost:3000").reply_markup.inline_keyboard;
  console.warn = warn;
  assert.equal("url" in plain[0][0] && plain[0][0].url, "http://localhost:3000/uz/templates");
  assert.ok(!("web_app" in plain[0][0]));
});

test("secret comparison", () => {
  assert.equal(secretMatches("s3cret", "s3cret"), true);
  assert.equal(secretMatches("s3cre", "s3cret"), false);
  assert.equal(secretMatches("", "s3cret"), false);
  assert.equal(secretMatches(null, "s3cret"), false);
});

const update = { update_id: 1, message: { text: "/start", chat: { id: 42, type: "private" }, from: { language_code: "ru" } } };
const call = (body: unknown, secret?: string) => POST(new Request("http://localhost/api/telegram/webhook", {
  method: "POST",
  headers: secret ? { "X-Telegram-Bot-Api-Secret-Token": secret } : {},
  body: JSON.stringify(body),
}));

test("webhook: off, unauthorised, /start and ignored updates", async (t) => {
  const sent: { url: string; body: { chat_id: number } }[] = [];
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    sent.push({ url, body: JSON.parse(String(init.body)) });
    return new Response("{}");
  });
  const saved = { ...process.env };
  t.after(() => { process.env = saved; });
  delete process.env.TELEGRAM_BOT_TOKEN;
  delete process.env.TELEGRAM_WEBHOOK_SECRET;
  delete process.env.TELEGRAM_API_BASE;
  assert.equal((await call(update, "s")).status, 404);

  process.env.TELEGRAM_BOT_TOKEN = "1:fake";
  process.env.TELEGRAM_WEBHOOK_SECRET = "s";
  assert.equal((await call(update, "wrong")).status, 401);
  assert.equal((await call(update)).status, 401);
  assert.equal(sent.length, 0);

  assert.equal((await call(update, "s")).status, 200);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].url, "https://api.telegram.org/bot1:fake/sendMessage");
  assert.equal(sent[0].body.chat_id, 42);

  for (const ignored of [{}, null, { callback_query: {} }, { message: { ...update.message, chat: { id: -1, type: "group" } } }, { message: { chat: update.message.chat } }]) {
    assert.equal((await call(ignored, "s")).status, 200);
  }
  assert.equal(sent.length, 1);
});
