import assert from "node:assert/strict";
import { test } from "node:test";
import { availableProviders, getCommerceConfig } from "@/server/commerce/config";
import { getManualConfig } from "./config";
import { anthropicExtractor, cleanFields, getReceiptExtractor, noExtractor } from "./extractor";
import { MAX_RECEIPT_BYTES, readLimitedBody, readReceiptFile, sniffImage } from "./files";
import { canTransition, manualStatuses, transitions } from "./status";
import { validateReceipt } from "./validation";

const env = {
  MANUAL_PAYMENT_ENABLED: "true", MANUAL_PAYMENT_CARD_NUMBER: "0000 0000 0000 4242", MANUAL_PAYMENT_CARD_HOLDER: "TEST HOLDER",
  ADMIN_USERNAME: "admin", ADMIN_PASSWORD: "a-long-test-password", INVITATION_PRICE_UZS: "49000",
};
const good = { amount: 49000, currency: "UZS", datetime: null, transaction_id: "tx 1", recipient_card: "0000 **** **** 4242", recipient_name: null, status: "success" };
const expected = { amountMinor: 4_900_000, currency: "UZS", cardNumber: "0000000000004242" };

test("manual payment is offered only when fully configured", () => {
  assert.deepEqual(availableProviders(getCommerceConfig(env)), ["manual"]);
  for (const missing of ["MANUAL_PAYMENT_ENABLED", "MANUAL_PAYMENT_CARD_NUMBER", "MANUAL_PAYMENT_CARD_HOLDER", "ADMIN_PASSWORD"]) {
    assert.equal(getManualConfig({ ...env, [missing]: "" }), null, missing);
  }
  assert.equal(getManualConfig({ ...env, NODE_ENV: "production" }), null, "production needs an upload dir");
  const testConfig = getManualConfig({ MANUAL_PAYMENT_ENABLED: "true", MANUAL_PAYMENT_TEST_MODE: "true", MANUAL_PAYMENT_CARD_NUMBER: "0000000000004242", MANUAL_PAYMENT_CARD_HOLDER: "TEST", MANUAL_PAYMENT_UPLOAD_DIR: "/tmp/receipts" });
  assert.equal(testConfig?.testMode, true, "test mode does not require admin approval credentials");
});

test("validation flags wrong or unread values and never guesses", () => {
  assert.deepEqual(validateReceipt(good, expected), []);
  assert.deepEqual(validateReceipt({ ...good, amount: 4900 }, expected), ["amount_mismatch"]);
  assert.deepEqual(validateReceipt({ ...good, recipient_card: "**** 1111" }, expected), ["recipient_mismatch"]);
  assert.deepEqual(validateReceipt(cleanFields({ amount: "49000", recipient_card: "4242 ****" }), expected), ["amount_missing", "recipient_missing", "transaction_id_missing", "status_not_success"]);
});

test("only the listed transitions are allowed; final states stay final", () => {
  assert.ok(canTransition("pending_review", "approved"));
  for (const from of manualStatuses) if (from !== "pending_review") assert.ok(!canTransition(from, "approved"), from);
  assert.ok(canTransition("pending_payment", "test_delivered"));
  assert.ok(canTransition("receipt_submitted", "test_delivered"));
  for (const final of ["approved", "test_delivered", "expired", "cancelled"] as const) assert.deepEqual(transitions[final], []);
});

test("uploads are typed by content and capped", async () => {
  assert.equal(sniffImage(Buffer.from([0xff, 0xd8, 0xff, 0xe0])), "image/jpeg");
  assert.equal(sniffImage(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), "image/png");
  assert.equal(sniffImage(Buffer.from("RIFF0000WEBP")), "image/webp");
  assert.equal(sniffImage(Buffer.from("<svg onload=alert(1)>")), null);
  assert.equal(sniffImage(Buffer.from("GIF89a")), null);
  const post = (size: number) => readLimitedBody(new Request("http://x", { method: "POST", body: Buffer.alloc(size) }));
  assert.equal(await post(MAX_RECEIPT_BYTES + 1), "too_large");
  assert.equal(await post(0), null);
  assert.equal(((await post(10)) as Buffer).length, 10);
  await assert.rejects(readReceiptFile("/tmp", "../etc/passwd"));
});

test("Anthropic extractor sends an image block and reads strict JSON (HTTP mocked)", async () => {
  let sent: { url: string; headers: Record<string, string>; body: Record<string, any> } | undefined; // eslint-disable-line @typescript-eslint/no-explicit-any
  const reply = (body: unknown, status = 200) => (async (url: string, init: RequestInit) => {
    sent = { url, headers: init.headers as Record<string, string>, body: JSON.parse(String(init.body)) };
    return new Response(JSON.stringify(body), { status });
  }) as unknown as typeof fetch;
  const extractor = (fetch: typeof globalThis.fetch) => anthropicExtractor({ apiKey: "test-key", model: "claude-haiku-5-5", fetch });

  const fields = await extractor(reply({ stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify(good) }] })).extract(Buffer.from("img"), "image/png");
  assert.deepEqual(fields, good);
  assert.equal(sent!.url, "https://api.anthropic.com/v1/messages");
  assert.equal(sent!.headers["anthropic-version"], "2023-06-01");
  assert.equal(sent!.body.messages[0].content[0].source.media_type, "image/png");
  assert.equal(sent!.body.output_config.format.type, "json_schema");

  await assert.rejects(extractor(reply({}, 529)).extract(Buffer.from("img"), "image/png"));
  await assert.rejects(extractor(reply({ stop_reason: "refusal", content: [] })).extract(Buffer.from("img"), "image/png"));
  const hanging = ((_url: string, init: RequestInit) => new Promise((_resolve, reject) => init.signal!.addEventListener("abort", () => reject(init.signal!.reason)))) as unknown as typeof fetch;
  const keepAlive = setTimeout(() => undefined, 1000);
  await assert.rejects(anthropicExtractor({ apiKey: "k", model: "m", fetch: hanging, timeoutMs: 10 }).extract(Buffer.from("img"), "image/png"));
  clearTimeout(keepAlive);
  assert.equal(getReceiptExtractor({}), noExtractor);
});
