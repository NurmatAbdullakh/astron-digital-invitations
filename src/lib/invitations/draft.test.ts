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
