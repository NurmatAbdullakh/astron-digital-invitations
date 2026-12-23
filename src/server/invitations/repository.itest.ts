// Integration tests against a real PostgreSQL with migrations applied.
// Run: DATABASE_URL_TEST=postgresql://… npm run test:integration
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { Client } from "pg";
import type { InvitationDraftInput } from "@/lib/invitations/draft";
import { assignPublicSlug, findByAccess, findPublishedBySlug, insertDraft, updateDraft } from "./repository";
import { createAccessToken, createPublicSlug, hashAccessToken } from "./secrets";

const url = process.env.DATABASE_URL_TEST;
const client = new Client({ connectionString: url });

const draft: InvitationDraftInput = {
  locale: "ru",
  eventType: "birthday",
  templateId: "editorial",
  details: { title: "День рождения", hosts: "Анна", date: "2027-03-01", time: "", venue: "", address: "", message: "", mapUrl: "", schedule: [], rsvp: false, music: "", guestbook: false, giftCard: "", giftHolder: "", giftLink: "", giftNote: "" },
};

before(async () => {
  if (!url) throw new Error("DATABASE_URL_TEST is required for integration tests.");
  await client.connect();
});
after(async () => {
  await client.end();
});

async function createDraft() {
  const token = createAccessToken();
  await client.query("BEGIN");
  const record = await insertDraft(client, draft, hashAccessToken(token), 180);
  await client.query("COMMIT");
  return { record, token };
}

test("creates a private draft with a hashed token and an audit event", async () => {
  const { record, token } = await createDraft();
  assert.equal(record.status, "draft");
  assert.equal(record.publicSlug, null);

  const stored = await client.query("SELECT token_sha256, expires_at FROM invitation_access_tokens WHERE invitation_id = $1", [record.id]);
  assert.equal(stored.rows[0].token_sha256, hashAccessToken(token));
  assert.notEqual(stored.rows[0].token_sha256, token);
  assert.ok(stored.rows[0].expires_at > new Date());

  const audit = await client.query("SELECT event_type, actor_type FROM audit_events WHERE aggregate_id = $1", [record.id]);
  assert.deepEqual(audit.rows, [{ event_type: "draft_created", actor_type: "customer" }]);
});

test("reads a draft only with its own live token", async () => {
  const first = await createDraft();
  const second = await createDraft();

  assert.equal((await findByAccess(client, first.record.id, hashAccessToken(first.token)))?.id, first.record.id);
  // Another guest's valid token must not open this draft (IDOR).
  assert.equal(await findByAccess(client, first.record.id, hashAccessToken(second.token)), null);
  assert.equal(await findByAccess(client, first.record.id, hashAccessToken(createAccessToken())), null);

  await client.query("UPDATE invitation_access_tokens SET revoked_at = now() WHERE invitation_id = $1", [first.record.id]);
  assert.equal(await findByAccess(client, first.record.id, hashAccessToken(first.token)), null);

  await client.query("UPDATE invitation_access_tokens SET expires_at = now() - interval '1 second' WHERE invitation_id = $1", [second.record.id]);
  assert.equal(await findByAccess(client, second.record.id, hashAccessToken(second.token)), null);
});

test("updates a draft freely until payment is confirmed", async () => {
  const { record, token } = await createDraft();
  const changed = { ...draft, templateId: "minimal" as const, details: { ...draft.details, venue: "Villa Garden" } };

  const updated = await updateDraft(client, record.id, hashAccessToken(token), changed);
  assert.equal(updated.kind, "updated");
  if (updated.kind === "updated") {
    assert.equal(updated.record.templateId, "minimal");
    assert.equal(updated.record.details.venue, "Villa Garden");
  }

  assert.equal((await updateDraft(client, record.id, hashAccessToken(createAccessToken()), changed)).kind, "not_found");

  await client.query("UPDATE invitations SET status = 'pending_payment' WHERE id = $1", [record.id]);
  assert.equal((await updateDraft(client, record.id, hashAccessToken(token), changed)).kind, "updated", "still editable while awaiting payment");

});

test("a paid invitation changes in place, within limits", async () => {
  const { record, token } = await createDraft();
  const hash = hashAccessToken(token);
  await client.query("UPDATE invitations SET status = 'published', public_slug = $2, published_at = now() WHERE id = $1", [record.id, createPublicSlug()]);

  const fixed = { ...draft, details: { ...draft.details, hosts: "Анна и Тимур", venue: "Villa Garden" } };
  const updated = await updateDraft(client, record.id, hash, fixed);
  assert.equal(updated.kind, "updated");
  if (updated.kind === "updated") {
    assert.equal(updated.record.status, "published");
    assert.equal(updated.record.details.hosts, "Анна и Тимур");
  }
  const audit = await client.query<{ metadata: { fields: string[] } }>(
    "SELECT metadata FROM audit_events WHERE aggregate_id = $1 AND event_type = 'live_content_updated'", [record.id]);
  assert.deepEqual(audit.rows[0].metadata.fields.sort(), ["hosts", "venue"]);

  assert.deepEqual(await updateDraft(client, record.id, hash, { ...fixed, templateId: "minimal" }), { kind: "locked", status: "published", reason: "design" });
  assert.deepEqual(await updateDraft(client, record.id, hash, { ...fixed, details: { ...fixed.details, hosts: " " } }), { kind: "incomplete" });

  // 30 days after the event that was paid for, the invitation is frozen.
  await client.query(`UPDATE invitations SET event_details = jsonb_set(event_details, '{date}', '"2020-01-01"') WHERE id = $1`, [record.id]);
  assert.deepEqual(await updateDraft(client, record.id, hash, fixed), { kind: "locked", status: "published", reason: "window" });

  await client.query("UPDATE invitations SET status = 'cancelled', public_slug = NULL, published_at = NULL WHERE id = $1", [record.id]);
  assert.deepEqual(await updateDraft(client, record.id, hash, fixed), { kind: "locked", status: "cancelled", reason: "status" });
});

test("allocates a stable slug once and retries on collision", async () => {
  const a = await createDraft();
  const b = await createDraft();
  const [first, second] = [createPublicSlug(), createPublicSlug()];
  const slugA = await assignPublicSlug(client, a.record.id, () => first);
  assert.equal(slugA, first);
  assert.equal(await assignPublicSlug(client, a.record.id), slugA, "second call keeps the first slug");

  // The generator first offers A's slug (taken), then a free one.
  const sequence = [first, second];
  const slugB = await assignPublicSlug(client, b.record.id, () => sequence.shift() ?? createPublicSlug());
  assert.equal(slugB, second);
});

test("only published invitations resolve by slug", async () => {
  const { record } = await createDraft();
  const slug = await assignPublicSlug(client, record.id);
  assert.equal(await findPublishedBySlug(client, slug), null, "a draft with a slug stays private");

  await client.query("UPDATE invitations SET status = 'published', published_at = now() WHERE id = $1", [record.id]);
  const published = await findPublishedBySlug(client, slug);
  assert.equal(published?.id, record.id);
  assert.equal(published?.details.hosts, "Анна");
});
