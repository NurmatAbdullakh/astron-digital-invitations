// Integration tests against a real PostgreSQL with migrations applied.
// Run: DATABASE_URL_TEST=postgresql://… npm run test:integration
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { Client } from "pg";
import type { InvitationDraftInput } from "@/lib/invitations/draft";
import { assignPublicSlug, insertDraft } from "@/server/invitations/repository";
import { createAccessToken, hashAccessToken } from "@/server/invitations/secrets";
import { listRsvpResponses, submitRsvp } from "@/server/rsvp/repository";
import { addGuests, findGuestByCode, listGuests, removeGuest } from "./repository";

const url = process.env.DATABASE_URL_TEST;
const client = new Client({ connectionString: url });

const base: InvitationDraftInput = {
  locale: "ru", eventType: "wedding", templateId: "minimal",
  details: { title: "Свадьба", hosts: "Тимур и Камила", date: "2027-09-18", time: "17:00", venue: "", address: "", message: "", mapUrl: "", schedule: [], rsvp: true, music: "", guestbook: false, giftCard: "", giftHolder: "", giftLink: "", giftNote: "" },
};

before(async () => {
  if (!url) throw new Error("DATABASE_URL_TEST is required for integration tests.");
  await client.connect();
});
after(async () => {
  await client.end();
});

async function published() {
  await client.query("BEGIN");
  const record = await insertDraft(client, base, hashAccessToken(createAccessToken()), 180);
  const slug = await assignPublicSlug(client, record.id);
  await client.query(`UPDATE invitations SET status = 'published', published_at = now() WHERE id = $1`, [record.id]);
  await client.query("COMMIT");
  return { id: record.id, slug };
}

async function tx<T>(work: () => Promise<T>) {
  await client.query("BEGIN");
  try { const value = await work(); await client.query("COMMIT"); return value; } catch (error) { await client.query("ROLLBACK"); throw error; }
}

test("adds guests once each and finds them by their personal code", async () => {
  const { id, slug } = await published();
  const first = await tx(() => addGuests(client, id, ["Дильшод и Нигора", "Семья Каримовых"]));
  assert.equal(first.kind, "added");
  const again = await tx(() => addGuests(client, id, ["дильшод и нигора", "Сардор"]));
  assert.equal(again.kind === "added" && again.guests.length, 3);

  const guests = await listGuests(client, id);
  const found = await findGuestByCode(client, slug, guests[0].code);
  assert.equal(found?.name, "Дильшод и Нигора");
  assert.equal(await findGuestByCode(client, "nonexistent0", guests[0].code), null);
});

test("a reply from a personal link is tied to the guest and replaced, not duplicated", async () => {
  const { id, slug } = await published();
  await tx(() => addGuests(client, id, ["Сардор"]));
  const [guest] = await listGuests(client, id);
  const answer = (attending: boolean) => tx(() => submitRsvp(client, slug, { name: "Сардор", attending, partySize: attending ? 2 : 0, note: "" }, hashAccessToken(createAccessToken()), null, guest.code));

  assert.equal((await answer(true)).kind, "created");
  assert.equal((await answer(false)).kind, "updated", "same guest from another device");
  assert.equal((await listRsvpResponses(client, id)).length, 1);
  assert.deepEqual((await listGuests(client, id))[0].reply, { attending: false, partySize: 0 });

  // Removing the guest keeps the reply, unlinked.
  assert.equal(await removeGuest(client, id, guest.id), true);
  assert.equal((await listRsvpResponses(client, id)).length, 1);
});

test("a code from another invitation does not link the reply", async () => {
  const a = await published();
  const b = await published();
  await tx(() => addGuests(client, a.id, ["Гость A"]));
  const [guestA] = await listGuests(client, a.id);
  const result = await tx(() => submitRsvp(client, b.slug, { name: "X", attending: true, partySize: 1, note: "" }, hashAccessToken(createAccessToken()), null, guestA.code));
  assert.equal(result.kind, "created");
  assert.equal((await listGuests(client, a.id))[0].reply, null);
});

test("guest list is capped per invitation", async () => {
  const { id } = await published();
  const names = Array.from({ length: 200 }, (_, i) => `Гость ${i}`);
  for (let batch = 0; batch < 5; batch += 1) {
    const result = await tx(() => addGuests(client, id, names.map((n) => `${n}-${batch}`)));
    assert.equal(result.kind, "added");
  }
  assert.equal((await tx(() => addGuests(client, id, ["Лишний"]))).kind, "full");
});
