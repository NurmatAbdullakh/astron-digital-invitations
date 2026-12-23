// Integration tests against a real PostgreSQL with migrations applied.
// Run: DATABASE_URL_TEST=postgresql://… npm run test:integration
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { Client } from "pg";
import type { InvitationDraftInput } from "@/lib/invitations/draft";
import { assignPublicSlug, insertDraft } from "@/server/invitations/repository";
import { createAccessToken, hashAccessToken } from "@/server/invitations/secrets";
import { listRsvpResponses, submitRsvp } from "./repository";

const url = process.env.DATABASE_URL_TEST;
const client = new Client({ connectionString: url });

const base: InvitationDraftInput = {
  locale: "uz", eventType: "wedding", templateId: "botanical",
  details: { title: "To‘y", hosts: "Aziz va Malika", date: "2027-06-12", time: "18:00", venue: "", address: "", message: "", mapUrl: "", schedule: [], rsvp: true, music: "", guestbook: false, giftCard: "", giftHolder: "", giftLink: "", giftNote: "" },
};

before(async () => {
  if (!url) throw new Error("DATABASE_URL_TEST is required for integration tests.");
  await client.connect();
});
after(async () => {
  await client.end();
});

async function invitation(options: { rsvp: boolean; publish: boolean }) {
  await client.query("BEGIN");
  const record = await insertDraft(client, { ...base, details: { ...base.details, rsvp: options.rsvp } }, hashAccessToken(createAccessToken()), 180);
  const slug = await assignPublicSlug(client, record.id);
  if (options.publish) await client.query(`UPDATE invitations SET status = 'published', published_at = now() WHERE id = $1`, [record.id]);
  await client.query("COMMIT");
  return { id: record.id, slug };
}

async function answer(slug: string, input: Parameters<typeof submitRsvp>[2], editToken: string | null = null) {
  const token = createAccessToken();
  await client.query("BEGIN");
  const result = await submitRsvp(client, slug, input, hashAccessToken(token), editToken ? hashAccessToken(editToken) : null);
  await client.query("COMMIT");
  return { result, token };
}

test("a guest answers and later changes their own answer", async () => {
  const { id, slug } = await invitation({ rsvp: true, publish: true });
  const first = await answer(slug, { name: "Dilshod", attending: true, partySize: 3, note: "" });
  assert.equal(first.result.kind, "created");
  const changed = await answer(slug, { name: "Dilshod", attending: false, partySize: 0, note: "Afsus" }, first.token);
  assert.equal(changed.result.kind, "updated");
  const list = await listRsvpResponses(client, id);
  assert.equal(list.length, 1);
  assert.equal(list[0].attending, false);
  assert.equal(list[0].note, "Afsus");
});

test("an edit token from another invitation is refused", async () => {
  const a = await invitation({ rsvp: true, publish: true });
  const b = await invitation({ rsvp: true, publish: true });
  const own = await answer(a.slug, { name: "Nigora", attending: true, partySize: 1, note: "" });
  const foreign = await answer(b.slug, { name: "Nigora", attending: false, partySize: 0, note: "" }, own.token);
  assert.equal(foreign.result.kind, "unknown_token");
  assert.equal((await listRsvpResponses(client, b.id)).length, 0);
  assert.equal((await listRsvpResponses(client, a.id))[0].attending, true);
});

test("no answers to unpublished invitations or with RSVP off", async () => {
  const draft = await invitation({ rsvp: true, publish: false });
  assert.equal((await answer(draft.slug, { name: "A", attending: true, partySize: 1, note: "" })).result.kind, "closed");
  const off = await invitation({ rsvp: false, publish: true });
  assert.equal((await answer(off.slug, { name: "A", attending: true, partySize: 1, note: "" })).result.kind, "closed");
  assert.equal((await answer("nonexistent0", { name: "A", attending: true, partySize: 1, note: "" })).result.kind, "closed");
});

test("the database refuses inconsistent party sizes", async () => {
  const { id } = await invitation({ rsvp: true, publish: true });
  await assert.rejects(client.query(
    `INSERT INTO rsvp_responses (invitation_id, edit_token_sha256, guest_name, attending, party_size) VALUES ($1, $2, 'X', false, 2)`,
    [id, hashAccessToken(createAccessToken())],
  ));
});
