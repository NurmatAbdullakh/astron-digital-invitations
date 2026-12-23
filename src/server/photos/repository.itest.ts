// Integration tests against a real PostgreSQL with migrations applied.
// Run: DATABASE_URL_TEST=postgresql://… npm run test:integration
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { Client } from "pg";
import type { InvitationDraftInput } from "@/lib/invitations/draft";
import { photoLimits } from "@/lib/invitations/photos";
import { assignPublicSlug, insertDraft } from "@/server/invitations/repository";
import { createAccessToken, hashAccessToken } from "@/server/invitations/secrets";
import { addPhoto, listPhotos, readOwnerPhoto, readPublicPhoto, removePhoto } from "./repository";

const url = process.env.DATABASE_URL_TEST;
const client = new Client({ connectionString: url });

const base: InvitationDraftInput = {
  locale: "uz", eventType: "wedding", templateId: "botanical",
  details: { title: "To‘y", hosts: "Aziz va Malika", date: "2027-06-12", time: "18:00", venue: "", address: "", message: "", mapUrl: "", schedule: [], rsvp: false, music: "", guestbook: false, giftCard: "", giftHolder: "", giftLink: "", giftNote: "" },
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

async function draft(date = base.details.date) {
  return tx(() => insertDraft(client, { ...base, details: { ...base.details, date } }, hashAccessToken(createAccessToken()), 180));
}

function photo(fill: number) {
  return { width: 1600, height: 1067, bytes: Buffer.concat([Buffer.from([0xff, 0xd8]), Buffer.alloc(500, fill), Buffer.from([0xff, 0xd9])]) };
}

test("a draft takes up to six photos and serves them only once it is public", async () => {
  const record = await draft();
  for (let i = 0; i < photoLimits.perInvitation; i += 1) {
    const added = await tx(() => addPhoto(client, record.id, photo(i + 1)));
    assert.equal(added.kind, "added");
  }
  assert.deepEqual(await tx(() => addPhoto(client, record.id, photo(9))), { kind: "full" });
  const photos = await listPhotos(client, record.id);
  assert.equal(photos.length, photoLimits.perInvitation);
  assert.equal(photos[0].width, 1600);
  assert.deepEqual(await readOwnerPhoto(client, record.id, photos[0].id), photo(1).bytes, "kept in upload order");

  const slug = await assignPublicSlug(client, record.id);
  assert.equal(await readPublicPhoto(client, slug, photos[0].id), null, "draft photos are not public");
  await client.query(`UPDATE invitations SET status = 'published', published_at = now() WHERE id = $1`, [record.id]);
  assert.deepEqual(await readPublicPhoto(client, slug, photos[1].id), photo(2).bytes);

  const other = await draft();
  assert.equal(await readOwnerPhoto(client, other.id, photos[0].id), null, "another invitation cannot read it");
  assert.equal(await tx(() => removePhoto(client, other.id, photos[0].id)), false);
  assert.equal(await tx(() => removePhoto(client, record.id, photos[0].id)), true);
  assert.equal((await listPhotos(client, record.id)).length, photoLimits.perInvitation - 1);

  await client.query(`UPDATE invitations SET status = 'cancelled' WHERE id = $1`, [record.id]);
  assert.equal(await readPublicPhoto(client, slug, photos[1].id), null, "cancelled invitations stop serving photos");
  assert.deepEqual(await tx(() => addPhoto(client, record.id, photo(7))), { kind: "locked", reason: "status" });
});

test("photos of a paid invitation follow the edit window, removal always works", async () => {
  const record = await draft("2020-01-10");
  const added = await tx(() => addPhoto(client, record.id, photo(3)));
  assert.equal(added.kind, "added");
  await client.query(`UPDATE invitations SET status = 'paid' WHERE id = $1`, [record.id]);
  assert.deepEqual(await tx(() => addPhoto(client, record.id, photo(4))), { kind: "locked", reason: "window" });
  if (added.kind === "added") assert.equal(await tx(() => removePhoto(client, record.id, added.photo.id)), true);
  const audit = await client.query<{ event_type: string }>(`SELECT event_type FROM audit_events WHERE aggregate_id = $1 ORDER BY created_at`, [record.id]);
  assert.deepEqual(audit.rows.map((row) => row.event_type), ["draft_created", "photo_added", "photo_removed"]);
});
