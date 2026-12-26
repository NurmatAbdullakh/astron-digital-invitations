import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { buildClickPayUrl, clickAmountToMinor, clickSignature } from "./click";
import { availableProviders, getCommerceConfig, parsePriceMinor } from "./config";
import { isWellFormedOrderNumber, createOrderNumber, normalizeContact } from "./orders";
import { buildPaymeCheckoutUrl, isAuthorizedPayme } from "./payme";

const full = {
  ONLINE_PROVIDERS_ENABLED: "true",
  INVITATION_PRICE_UZS: "49000",
  PAYME_MERCHANT_ID: "m1", PAYME_KEY: "k1",
  CLICK_SERVICE_ID: "11", CLICK_MERCHANT_ID: "22", CLICK_SECRET_KEY: "s",
  NEXT_PUBLIC_SITE_URL: "https://invite.example.uz",
};

test("checkout fails closed without an approved price or credentials", () => {
  assert.deepEqual(availableProviders(getCommerceConfig({})), []);
  assert.deepEqual(availableProviders(getCommerceConfig({ ...full, INVITATION_PRICE_UZS: "" })), []);
  assert.deepEqual(availableProviders(getCommerceConfig({ ...full, PAYME_KEY: "" })), ["click"]);
  assert.deepEqual(availableProviders(getCommerceConfig({ ...full, CLICK_SERVICE_ID: "abc" })), ["payme"]);
  assert.deepEqual(availableProviders(getCommerceConfig(full)), ["click", "payme"]);
  // Off by default: a configured merchant is not enough to start a new online checkout.
  assert.deepEqual(availableProviders(getCommerceConfig({ ...full, ONLINE_PROVIDERS_ENABLED: "" })), []);
  assert.ok(getCommerceConfig({ ...full, ONLINE_PROVIDERS_ENABLED: "" }).click, "callbacks of existing orders keep their config");
  // In production the return link must be a real HTTPS origin (localhost allowed for stands).
  assert.deepEqual(availableProviders(getCommerceConfig({ ...full, NODE_ENV: "production", NEXT_PUBLIC_SITE_URL: "http://invite.example.uz" })), []);
  assert.deepEqual(availableProviders(getCommerceConfig({ ...full, NODE_ENV: "production", NEXT_PUBLIC_SITE_URL: "" })), []);
  assert.equal(getCommerceConfig({ ...full, NODE_ENV: "production", NEXT_PUBLIC_SITE_URL: "http://localhost:3060" }).siteUrl, "http://localhost:3060");
});

test("price is whole sum within bounds, stored in tiyin", () => {
  assert.equal(parsePriceMinor("49000"), 4_900_000);
  for (const bad of ["", "0", "999", "49000.5", "-1", "1e5", "10000001"]) assert.equal(parsePriceMinor(bad), null, bad);
});

test("Payme auth is exact and the checkout link encodes the order", () => {
  assert.ok(isAuthorizedPayme(`Basic ${Buffer.from("Paycom:k1").toString("base64")}`, "k1"));
  assert.ok(!isAuthorizedPayme(`Basic ${Buffer.from("Paycom:k2").toString("base64")}`, "k1"));
  assert.ok(!isAuthorizedPayme(null, "k1"));
  const config = getCommerceConfig(full).payme!;
  const link = buildPaymeCheckoutUrl(config, "ABCDEFGH23", 4_900_000, "https://invite.example.uz/uz/order/x", "uz");
  const decoded = Buffer.from(link.split("/").at(-1)!, "base64").toString();
  assert.equal(decoded, "m=m1;ac.order_id=ABCDEFGH23;a=4900000;c=https://invite.example.uz/uz/order/x;l=uz");
});

test("Click signature, amount and pay link", () => {
  const params = { click_trans_id: "1", service_id: "11", merchant_trans_id: "ORD", merchant_prepare_id: "5", amount: "49000", action: "1", sign_time: "2026-12-22 12:00:00" };
  assert.equal(clickSignature("s", params, 1), createHash("md5").update("111sORD5490001" + "2026-12-22 12:00:00").digest("hex"));
  assert.equal(clickAmountToMinor("49000"), 4_900_000);
  assert.equal(clickAmountToMinor("49000.5"), 4_900_050);
  assert.equal(clickAmountToMinor("49000.00"), 4_900_000);
  assert.equal(clickAmountToMinor("4.9e4"), null);
  const link = new URL(buildClickPayUrl(getCommerceConfig(full).click!, "ORD", 4_900_000, "https://r"));
  assert.equal(link.searchParams.get("amount"), "49000");
  assert.equal(link.searchParams.get("transaction_param"), "ORD");
});

test("order numbers and contacts", () => {
  for (let i = 0; i < 50; i += 1) assert.ok(isWellFormedOrderNumber(createOrderNumber()));
  assert.equal(normalizeContact({ phone: "90 123 45 67" })?.phone, "+998901234567");
  assert.equal(normalizeContact({ phone: "+998 (90) 123-45-67" })?.phone, "+998901234567");
  assert.equal(normalizeContact({ phone: "123" }), null);
  const empty = { name: null, phone: null, email: null };
  assert.deepEqual(normalizeContact(undefined), empty);
  assert.deepEqual(normalizeContact({ phone: "  " }), empty);
  assert.equal(normalizeContact("901234567"), null);
  assert.equal(normalizeContact({ phone: "901234567", email: "bad" }), null);
});
