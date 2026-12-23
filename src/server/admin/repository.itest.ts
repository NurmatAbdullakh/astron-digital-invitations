import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { Client } from "pg";
import { startCheckout } from "@/server/commerce/orders";
import { insertDraft } from "@/server/invitations/repository";
import { createAccessToken, hashAccessToken } from "@/server/invitations/secrets";
import { getOrderDetail, searchOrders } from "./repository";

const client = new Client({ connectionString: process.env.DATABASE_URL_TEST });

before(async () => {
  if (!process.env.DATABASE_URL_TEST) throw new Error("DATABASE_URL_TEST is required for integration tests.");
  await client.connect();
});
after(async () => {
  await client.end();
});

test("admin search finds an order by number, phone digits and email; detail includes its history", async () => {
  const tokenHash = hashAccessToken(createAccessToken());
  const phoneTail = String(Date.now()).slice(-7);
  const email = `guest-${phoneTail}@example.com`;
  await client.query("BEGIN");
  const record = await insertDraft(client, {
    locale: "ru", eventType: "birthday", templateId: "minimal",
    details: { title: "ДР", hosts: "Анна", date: "2027-01-01", time: "", venue: "", address: "", message: "", mapUrl: "", schedule: [], rsvp: false, music: "", guestbook: false, giftCard: "", giftHolder: "", giftLink: "", giftNote: "" },
  }, tokenHash, 180);
  const checkout = await startCheckout(client, { invitationId: record.id, tokenHash, contact: { name: null, phone: `+99890${phoneTail}`, email }, priceMinor: 4_900_000, currency: "UZS" });
  await client.query("COMMIT");
  assert.equal(checkout.kind, "ok");
  if (checkout.kind !== "ok") return;
  const number = checkout.order.orderNumber;

  assert.equal((await searchOrders(client, number.toLowerCase()))[0]?.order_number, number);
  assert.equal((await searchOrders(client, `90 ${phoneTail}`))[0]?.order_number, number);
  assert.equal((await searchOrders(client, email.toUpperCase()))[0]?.order_number, number);
  assert.equal((await searchOrders(client, number, "paid")).length, 0);
  assert.equal((await searchOrders(client, "' OR 1=1 --")).length, 0);

  const detail = await getOrderDetail(client, checkout.order.id);
  assert.equal(detail?.order.order_number, number);
  assert.deepEqual(detail?.audit.map((a) => a.event_type), ["draft_created", "checkout_started"]);
});
