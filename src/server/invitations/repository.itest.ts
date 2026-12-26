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
  details: { title: "День рождения", hosts: "Анна", date: "2027-03-01", time: "", venue: "", address: "", message: "" },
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

test("updates a draft until payment is confirmed, then locks it", async () => {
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

  await client.query("UPDATE invitations SET status = 'paid' WHERE id = $1", [record.id]);
  assert.deepEqual(await updateDraft(client, record.id, hashAccessToken(token), changed), { kind: "locked", status: "paid" });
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

test("an already shared 12-character slug keeps resolving next to new 8-character ones", async () => {
  const { record } = await createDraft();
  const legacy = `${createPublicSlug()}${createPublicSlug().slice(0, 4)}`;
  assert.equal(await assignPublicSlug(client, record.id, () => legacy), legacy);
  await client.query("UPDATE invitations SET status = 'published', published_at = now() WHERE id = $1", [record.id]);
  assert.equal((await findPublishedBySlug(client, legacy))?.id, record.id);
});

test("stores a gender reveal draft (migration 009)", async () => {
  await client.query("BEGIN");
  const record = await insertDraft(client, { ...draft, eventType: "genderparty", templateId: "confetti" }, hashAccessToken(createAccessToken()), 180);
  await client.query("COMMIT");
  assert.equal(record.eventType, "genderparty");
});

test("stores a New Year draft with its subtype (migration 009)", async () => {
  const newYear: InvitationDraftInput = { ...draft, eventType: "newyear", templateId: "night", details: { ...draft.details, subtype: "corporate" } };
  await client.query("BEGIN");
  const record = await insertDraft(client, newYear, hashAccessToken(createAccessToken()), 180);
  await client.query("COMMIT");
  assert.equal(record.eventType, "newyear");
  assert.equal(record.details.subtype, "corporate");
});
