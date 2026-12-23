// Integration tests against a real PostgreSQL with migrations applied.
// Run: DATABASE_URL_TEST=postgresql://… npm run test:integration
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { Client } from "pg";
import type { InvitationDraftInput } from "@/lib/invitations/draft";
import { wishLimits } from "@/lib/invitations/wishes";
import { addGuests } from "@/server/guests/repository";
import { assignPublicSlug, insertDraft } from "@/server/invitations/repository";
import { createAccessToken, hashAccessToken } from "@/server/invitations/secrets";
import { addWish, listWishes, removeWish } from "./repository";

const url = process.env.DATABASE_URL_TEST;
const client = new Client({ connectionString: url });

const base: InvitationDraftInput = {
  locale: "ru", eventType: "birthday", templateId: "editorial",
  details: { title: "Юбилей", hosts: "Анна", date: "2027-04-04", time: "", venue: "", address: "", message: "", mapUrl: "", schedule: [], rsvp: false, music: "", guestbook: true, giftCard: "", giftHolder: "", giftLink: "", giftNote: "" },
};

before(async () => {
  if (!url) throw new Error("DATABASE_URL_TEST is required for integration tests.");
  await client.connect();
});
after(async () => {
  await client.end();
});

async function tx<T>(work: () => Promise<T>) {
  await client.query("BEGIN");
  try { const value = await work(); await client.query("COMMIT"); return value; } catch (error) { await client.query("ROLLBACK"); throw error; }
}

async function invitation({ guestbook = true, publish = true } = {}) {
  return tx(async () => {
    const record = await insertDraft(client, { ...base, details: { ...base.details, guestbook } }, hashAccessToken(createAccessToken()), 180);
    const slug = await assignPublicSlug(client, record.id);
    if (publish) await client.query(`UPDATE invitations SET status = 'published', published_at = now() WHERE id = $1`, [record.id]);
    return { id: record.id, slug };
  });
}

test("guests leave wishes, newest first, tied to their personal link", async () => {
  const { id, slug } = await invitation();
  const guests = await tx(() => addGuests(client, id, ["Сардор"]));
  assert.equal(guests.kind, "added");
  const code = guests.kind === "added" ? guests.guests[0].code : "";
  const first = await tx(() => addWish(client, slug, { author: "Нигора", message: "С днём рождения!" }));
  const second = await tx(() => addWish(client, slug, { author: "Сардор", message: "Счастья!" }, code));
  assert.equal(first.kind, "added");
  assert.equal(second.kind, "added");
  const wishes = await listWishes(client, id);
  assert.deepEqual(wishes.map((wish) => wish.author), ["Сардор", "Нигора"]);
  const linked = await client.query<{ name: string | null }>(
    `SELECT g.name FROM guestbook_entries w LEFT JOIN invitation_guests g ON g.id = w.guest_id WHERE w.invitation_id = $1 ORDER BY w.created_at`, [id]);
  assert.deepEqual(linked.rows.map((row) => row.name), [null, "Сардор"]);
});

test("the guest book is closed for drafts, when off, and when full", async () => {
  const draft = await invitation({ publish: false });
  assert.deepEqual(await tx(() => addWish(client, draft.slug, { author: "A", message: "B" })), { kind: "closed" });
  const off = await invitation({ guestbook: false });
  assert.deepEqual(await tx(() => addWish(client, off.slug, { author: "A", message: "B" })), { kind: "closed" });

  const full = await invitation();
  await client.query(
    `INSERT INTO guestbook_entries (invitation_id, author, message) SELECT $1, 'Гость', 'Ура' FROM generate_series(1, $2)`,
    [full.id, wishLimits.perInvitation],
  );
  assert.deepEqual(await tx(() => addWish(client, full.slug, { author: "A", message: "B" })), { kind: "full" });
});

test("only the invitation's hosts remove its wishes", async () => {
  const a = await invitation();
  const b = await invitation();
  const added = await tx(() => addWish(client, a.slug, { author: "Спамер", message: "Купите" }));
  assert.equal(added.kind, "added");
  if (added.kind !== "added") return;
  assert.equal(await removeWish(client, b.id, added.wish.id), false);
  assert.equal(await removeWish(client, a.id, added.wish.id), true);
  assert.equal((await listWishes(client, a.id)).length, 0);
});
