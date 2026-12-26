import assert from "node:assert/strict";
import test from "node:test";
import { isInvitationComplete, validateInvitationDraft } from "./draft";

const valid = {
  locale: "uz",
  eventType: "wedding",
  templateId: "botanical",
  details: { title: "To‘yimiz", hosts: "Aziza va Mirjalol", date: "2027-05-14", time: "18:00", venue: "Versal", address: "Toshkent", message: "" },
};

test("accepts a complete draft", () => {
  const result = validateInvitationDraft(valid);
  assert.equal(result.ok, true);
  if (result.ok) assert.deepEqual(result.value.details, valid.details);
});

test("accepts an incomplete draft and fills missing text fields with empty strings", () => {
  const result = validateInvitationDraft({ ...valid, details: { hosts: "Aziza" } });
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.value.details.date, "");
    assert.equal(isInvitationComplete(result.value.details), false);
  }
});

test("rejects unknown locale, event type and template", () => {
  assert.deepEqual(validateInvitationDraft({ ...valid, locale: "de" }), { ok: false, field: "locale" });
  assert.deepEqual(validateInvitationDraft({ ...valid, eventType: "party" }), { ok: false, field: "eventType" });
  assert.deepEqual(validateInvitationDraft({ ...valid, templateId: "../x" }), { ok: false, field: "templateId" });
});

test("rejects over-long text, unknown keys and control characters", () => {
  assert.deepEqual(validateInvitationDraft({ ...valid, details: { ...valid.details, hosts: "x".repeat(71) } }), { ok: false, field: "details.hosts" });
  assert.deepEqual(validateInvitationDraft({ ...valid, details: { ...valid.details, script: "<b>" } }), { ok: false, field: "details.script" });
  assert.deepEqual(validateInvitationDraft({ ...valid, details: { ...valid.details, title: "a\u0000b" } }), { ok: false, field: "details.title" });
});

test("keeps HTML-looking text as plain text (React escapes it on render)", () => {
  const result = validateInvitationDraft({ ...valid, details: { ...valid.details, message: "<script>alert(1)</script>" } });
  assert.equal(result.ok, true);
});

test("rejects impossible dates and times", () => {
  assert.equal(validateInvitationDraft({ ...valid, details: { ...valid.details, date: "2027-02-30" } }).ok, false);
  assert.equal(validateInvitationDraft({ ...valid, details: { ...valid.details, time: "24:00" } }).ok, false);
  assert.equal(validateInvitationDraft({ ...valid, details: { ...valid.details, date: 20270514 } }).ok, false);
});

test("rejects non-object bodies", () => {
  for (const body of [null, "x", [], 1]) assert.deepEqual(validateInvitationDraft(body), { ok: false, field: "body" });
});

const birthday = (details: object) => validateInvitationDraft({ ...valid, eventType: "birthday", details: { ...valid.details, ...details } });

test("age is optional, 1–120, and only for birthdays", () => {
  for (const age of ["1", "30", "120"]) {
    const result = birthday({ age });
    assert.ok(result.ok && result.value.details.age === age, age);
  }
  for (const age of ["0", "121", "-1", "7.5", "07", "abc", 30]) assert.deepEqual(birthday({ age }), { ok: false, field: "details.age" }, String(age));
  const empty = birthday({ age: "" });
  assert.ok(empty.ok && !("age" in empty.value.details));
  // Left over after the guest changed the event: dropped, not an error.
  const wedding = validateInvitationDraft({ ...valid, details: { ...valid.details, age: "30" } });
  assert.ok(wedding.ok && !("age" in wedding.value.details));
});

test("New Year and gender reveal are event types; subtypes are checked against their event", () => {
  const newYear = validateInvitationDraft({ ...valid, eventType: "newyear", templateId: "night", details: { ...valid.details, subtype: "corporate" } });
  assert.ok(newYear.ok && newYear.value.details.subtype === "corporate");
  assert.ok(validateInvitationDraft({ ...valid, eventType: "genderparty", templateId: "confetti" }).ok);
  const bride = validateInvitationDraft({ ...valid, details: { ...valid.details, subtype: "bride" } });
  assert.ok(bride.ok && bride.value.details.subtype === "bride");
  assert.deepEqual(validateInvitationDraft({ ...valid, details: { ...valid.details, subtype: "corporate" } }), { ok: false, field: "details.subtype" });
  // Birthdays have no kinds any more, and hidden event types stay valid.
  const old = birthday({ subtype: "kids" });
  assert.ok(old.ok && !("subtype" in old.value.details));
  for (const eventType of ["family", "corporate", "graduation"] as const) {
    assert.ok(validateInvitationDraft({ ...valid, eventType, templateId: "minimal" }).ok, eventType);
  }
});

test("a wedding and a gender reveal are complete only with a venue", () => {
  const result = validateInvitationDraft({ ...valid, details: { ...valid.details, venue: "" } });
  assert.ok(result.ok);
  assert.equal(isInvitationComplete(result.value.details, "wedding"), false);
  assert.equal(isInvitationComplete(result.value.details, "genderparty"), false);
  assert.equal(isInvitationComplete(result.value.details, "birthday"), true);
});
