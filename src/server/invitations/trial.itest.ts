// Integration tests against a real PostgreSQL with migrations applied.
// Run: DATABASE_URL_TEST=postgresql://… npm run test:integration
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { Client } from "pg";
import type { InvitationDraftInput } from "@/lib/invitations/draft";
import { markPaidAndPublish, startCheckout } from "@/server/commerce/orders";
import { addGuests, findGuestByCode } from "@/server/guests/repository";
import { submitRsvp } from "@/server/rsvp/repository";
import { findPublishedBySlug, insertDraft, isTrialEndedSlug, startTrial } from "./repository";
import { createAccessToken, hashAccessToken } from "./secrets";

const url = process.env.DATABASE_URL_TEST;
const client = new Client({ connectionString: url });

const base: InvitationDraftInput = {
  locale: "ru", eventType: "wedding", templateId: "botanical",
  details: { title: "Свадьба", hosts: "Тимур и Камила", date: "2030-09-18", time: "17:00", venue: "", address: "", message: "", mapUrl: "", schedule: [], rsvp: true, music: "", guestbook: false, giftCard: "", giftHolder: "", giftLink: "", giftNote: "" },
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

async function draft(details: Partial<InvitationDraftInput["details"]> = {}) {
  const token = createAccessToken();
  const record = await tx(() => insertDraft(client, { ...base, details: { ...base.details, ...details } }, hashAccessToken(token), 180));
  return { id: record.id, hash: hashAccessToken(token) };
}

test("a trial opens the invitation to guests, once, and payment keeps the link", async () => {
  const { id, hash } = await draft();
  const started = await tx(() => startTrial(client, id, hash, 3));
  assert.equal(started.kind, "started");
  if (started.kind !== "started") return;
  const slug = started.record.publicSlug!;
  assert.ok(slug);
  const ends = Date.parse(started.record.trialEndsAt!);
  assert.ok(Math.abs(ends - Date.now() - 3 * 86_400_000) < 60_000, "ends in three days");
  assert.equal((await findPublishedBySlug(client, slug))?.id, id, "guests can open it");

  const again = await tx(() => startTrial(client, id, hash, 3));
  assert.equal(again.kind, "running", "starting again changes nothing");
  if (again.kind === "running") assert.equal(again.record.trialEndsAt, started.record.trialEndsAt);

  // Guests can reply during the trial.
  const reply = await tx(() => submitRsvp(client, slug, { name: "Сардор", attending: true, partySize: 2, note: "" }, hashAccessToken(createAccessToken()), null));
  assert.equal(reply.kind, "created");

  // The trial ends: the link stops working and cannot be restarted.
  await client.query(`UPDATE invitations SET trial_ends_at = now() - interval '1 second' WHERE id = $1`, [id]);
  assert.equal(await findPublishedBySlug(client, slug), null);
  assert.equal(await isTrialEndedSlug(client, slug), true);
  assert.deepEqual(await tx(() => startTrial(client, id, hash, 3)), { kind: "used" });

  // Paying publishes the very same link.
  const checkout = await tx(() => startCheckout(client, { invitationId: id, tokenHash: hash, contact: { name: null, phone: "+998901234567", email: null }, priceMinor: 4_900_000, currency: "UZS" }));
  assert.equal(checkout.kind, "ok");
  if (checkout.kind !== "ok") return;
  const published = await tx(() => markPaidAndPublish(client, checkout.order.id, "click"));
  assert.equal(published, slug);
  assert.equal((await findPublishedBySlug(client, slug))?.status, "published");
  assert.equal(await isTrialEndedSlug(client, slug), false);

  const audit = await client.query<{ event_type: string }>(`SELECT event_type FROM audit_events WHERE aggregate_id = $1 ORDER BY created_at`, [id]);
  assert.ok(audit.rows.some((row) => row.event_type === "trial_started"));
});

test("a trial needs a complete invitation for an event after the trial", async () => {
  const incomplete = await draft({ hosts: "" });
  assert.deepEqual(await tx(() => startTrial(client, incomplete.id, incomplete.hash, 3)), { kind: "incomplete" });

  const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
  const soon = await draft({ date: tomorrow });
  assert.deepEqual(await tx(() => startTrial(client, soon.id, soon.hash, 3)), { kind: "too_soon" }, "the trial must not cover the event itself");

  const other = await draft();
  assert.deepEqual(await tx(() => startTrial(client, other.id, hashAccessToken(createAccessToken()), 3)), { kind: "not_found" }, "wrong token");
  await client.query(`UPDATE invitations SET status = 'published', published_at = now(), public_slug = $2 WHERE id = $1`, [other.id, `t${Date.now().toString(36).slice(-11)}`]);
  assert.deepEqual(await tx(() => startTrial(client, other.id, other.hash, 3)), { kind: "already_paid" });
});

test("a draft without a trial stays private, personal links included", async () => {
  const { id } = await draft();
  const slug = `p${Date.now().toString(36).slice(-11)}`;
  await client.query(`UPDATE invitations SET public_slug = $2 WHERE id = $1`, [id, slug]);
  const guests = await tx(() => addGuests(client, id, ["Гость"]));
  assert.equal(guests.kind, "added");
  assert.equal(await findPublishedBySlug(client, slug), null);
  if (guests.kind === "added") assert.equal(await findGuestByCode(client, slug, guests.guests[0].code), null);
});

test("the guest list honours a smaller limit during the trial", async () => {
  const { id } = await draft();
  const names = Array.from({ length: 20 }, (_, i) => `Гость ${i + 1}`);
  assert.equal((await tx(() => addGuests(client, id, names, undefined, 20))).kind, "added");
  assert.deepEqual(await tx(() => addGuests(client, id, ["Ещё один"], undefined, 20)), { kind: "full" });
  assert.equal((await tx(() => addGuests(client, id, ["Ещё один"]))).kind, "added", "after payment the full limit applies");
});

test("during the trial the event date cannot move into the trial", async () => {
  const { updateDraft } = await import("./repository");
  const { id, hash } = await draft();
  assert.equal((await tx(() => startTrial(client, id, hash, 3))).kind, "started");
  const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
  const moved = await tx(() => updateDraft(client, id, hash, { ...base, details: { ...base.details, date: tomorrow } }));
  assert.deepEqual(moved, { kind: "locked", status: "draft", reason: "trial_date" });
  const cleared = await tx(() => updateDraft(client, id, hash, { ...base, details: { ...base.details, date: "" } }));
  assert.equal(cleared.kind, "locked", "nor be removed");
  const later = await tx(() => updateDraft(client, id, hash, { ...base, details: { ...base.details, date: "2031-01-10", message: "Ждём!" } }));
  assert.equal(later.kind, "updated");
  const other = await tx(() => updateDraft(client, id, hash, { ...base, templateId: "minimal", details: { ...base.details, date: "2031-01-10" } }));
  assert.equal(other.kind, "updated", "other edits stay free during the trial");
});
