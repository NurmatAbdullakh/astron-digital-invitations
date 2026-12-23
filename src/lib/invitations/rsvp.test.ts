import assert from "node:assert/strict";
import test from "node:test";
import { summarizeRsvp, validateRsvp } from "./rsvp";

test("accepts a guest who comes with family", () => {
  assert.deepEqual(validateRsvp({ name: "  Dilshod  ", attending: true, partySize: 3, note: "Tabriklaymiz!" }),
    { ok: true, value: { name: "Dilshod", attending: true, partySize: 3, note: "Tabriklaymiz!" } });
});

test("a guest who declines counts as zero people", () => {
  assert.deepEqual(validateRsvp({ name: "Nigora", attending: false, partySize: 4 }), { ok: true, value: { name: "Nigora", attending: false, partySize: 0, note: "" } });
});

test("rejects bad answers", () => {
  assert.deepEqual(validateRsvp({ name: " ", attending: true, partySize: 1 }), { ok: false, field: "name" });
  assert.deepEqual(validateRsvp({ name: "x".repeat(81), attending: true, partySize: 1 }), { ok: false, field: "name" });
  assert.deepEqual(validateRsvp({ name: "A\nB", attending: true, partySize: 1 }), { ok: false, field: "name" });
  assert.deepEqual(validateRsvp({ name: "A", attending: "yes", partySize: 1 }), { ok: false, field: "attending" });
  assert.deepEqual(validateRsvp({ name: "A", attending: true, partySize: 0 }), { ok: false, field: "partySize" });
  assert.deepEqual(validateRsvp({ name: "A", attending: true, partySize: 11 }), { ok: false, field: "partySize" });
  assert.deepEqual(validateRsvp({ name: "A", attending: true, partySize: 1.5 }), { ok: false, field: "partySize" });
  assert.deepEqual(validateRsvp({ name: "A", attending: true, partySize: 1, note: "x".repeat(301) }), { ok: false, field: "note" });
  for (const body of [null, [], "x"]) assert.deepEqual(validateRsvp(body), { ok: false, field: "body" });
});

test("totals count people, not answers", () => {
  assert.deepEqual(summarizeRsvp([{ attending: true, partySize: 3 }, { attending: false, partySize: 0 }, { attending: true, partySize: 1 }]),
    { responses: 3, attending: 2, declined: 1, guests: 4 });
});

test("countdown words agree with the number", async () => {
  const { pluralize } = await import("./extras-copy");
  assert.equal(pluralize("день|дня|дней", 171, "ru"), "день");
  assert.equal(pluralize("день|дня|дней", 3, "ru"), "дня");
  assert.equal(pluralize("день|дня|дней", 12, "ru"), "дней");
  assert.equal(pluralize("day|days", 1, "en"), "day");
  assert.equal(pluralize("kun", 5, "uz"), "kun");
});
