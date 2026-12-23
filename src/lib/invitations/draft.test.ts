import assert from "node:assert/strict";
import test from "node:test";
import { directionsUrl, eventStart, formatCardNumber, hasGift, isAllowedGiftUrl, isAllowedMapUrl, isInvitationComplete, normalizeDetails, validateInvitationDraft, visibleSchedule } from "./draft";

const valid = {
  locale: "uz",
  eventType: "wedding",
  templateId: "botanical",
  details: { title: "To‘yimiz", hosts: "Aziza va Mirjalol", date: "2027-05-14", time: "18:00", venue: "Versal", address: "Toshkent", message: "" },
};

test("accepts a complete draft", () => {
  const result = validateInvitationDraft(valid);
  assert.equal(result.ok, true);
  // Drafts from before map, schedule and RSVP existed get safe defaults.
  if (result.ok) assert.deepEqual(result.value.details, { ...valid.details, mapUrl: "", schedule: [], rsvp: false, music: "", guestbook: false, giftCard: "", giftHolder: "", giftLink: "", giftNote: "" });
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

test("accepts a programme, a map link and RSVP", () => {
  const details = { ...valid.details, mapUrl: "https://maps.app.goo.gl/abc123", schedule: [{ time: "18:00", label: "Встреча гостей" }, { time: "", label: "Первый танец" }], rsvp: true };
  const result = validateInvitationDraft({ ...valid, details });
  assert.equal(result.ok, true);
  if (result.ok) assert.deepEqual(result.value.details, { ...details, music: "", guestbook: false, giftCard: "", giftHolder: "", giftLink: "", giftNote: "" });
});

test("rejects bad programmes", () => {
  const withSchedule = (schedule: unknown) => validateInvitationDraft({ ...valid, details: { ...valid.details, schedule } });
  assert.deepEqual(withSchedule("18:00 dinner"), { ok: false, field: "details.schedule" });
  assert.deepEqual(withSchedule(Array.from({ length: 7 }, () => ({ time: "", label: "x" }))), { ok: false, field: "details.schedule" });
  assert.deepEqual(withSchedule([{ time: "25:00", label: "x" }]), { ok: false, field: "details.schedule" });
  assert.deepEqual(withSchedule([{ time: "", label: "x".repeat(61) }]), { ok: false, field: "details.schedule" });
  assert.deepEqual(withSchedule([{ time: "", label: "a\nb" }]), { ok: false, field: "details.schedule" });
  assert.deepEqual(withSchedule([{ time: "", label: "x", href: "javascript:1" }]), { ok: false, field: "details.schedule" });
  assert.deepEqual(validateInvitationDraft({ ...valid, details: { ...valid.details, rsvp: "yes" } }), { ok: false, field: "details.rsvp" });
});

test("accepts map links only from map services", () => {
  for (const url of ["https://maps.app.goo.gl/x1", "https://www.google.com/maps/place/Tashkent", "https://yandex.uz/maps/-/CDabc", "https://2gis.uz/tashkent/firm/1", "https://go.2gis.com/abc"]) {
    assert.equal(isAllowedMapUrl(url), true, url);
  }
  for (const url of ["http://maps.app.goo.gl/x1", "https://www.google.com/search?q=x", "https://google.evil.com/maps", "https://yandex.ru/search", "https://evil.com/maps", "javascript:alert(1)", "https://user@maps.app.goo.gl/x", "https://maps.app.goo.gl:8443/x"]) {
    assert.equal(isAllowedMapUrl(url), false, url);
  }
  assert.deepEqual(validateInvitationDraft({ ...valid, details: { ...valid.details, mapUrl: "https://evil.com" } }), { ok: false, field: "details.mapUrl" });
});

test("directions fall back to a map search for the venue", () => {
  assert.equal(directionsUrl({ mapUrl: "https://yandex.uz/maps/-/CD", venue: "", address: "" }), "https://yandex.uz/maps/-/CD");
  assert.equal(directionsUrl({ mapUrl: "", venue: "Versal", address: "Toshkent" }), "https://www.google.com/maps/search/?api=1&query=Versal%2C%20Toshkent");
  assert.equal(directionsUrl({ mapUrl: "", venue: " ", address: "" }), "");
});

test("the event starts in Tashkent time", () => {
  assert.equal(eventStart({ date: "2027-06-12", time: "18:00" })?.toISOString(), "2027-06-12T13:00:00.000Z");
  assert.equal(eventStart({ date: "2027-06-12", time: "" })?.toISOString(), "2027-06-11T19:00:00.000Z");
  assert.equal(eventStart({ date: "", time: "18:00" }), null);
});

test("old stored details and programme order", () => {
  assert.deepEqual(normalizeDetails({ hosts: "A" }).schedule, []);
  assert.equal(normalizeDetails({ hosts: "A" }).rsvp, false);
  assert.deepEqual(visibleSchedule([{ time: "20:00", label: "B" }, { time: "18:00", label: "A" }, { time: "19:00", label: " " }]).map((i) => i.label), ["A", "B"]);
  assert.deepEqual(visibleSchedule([{ time: "20:00", label: "B" }, { time: "", label: "A" }]).map((i) => i.label), ["B", "A"]);
});

test("accepts music, guest book and gift details", () => {
  const details = { ...valid.details, music: "silk", guestbook: true, giftCard: "8600123412341234", giftHolder: "Aziza R.", giftLink: "https://my.click.uz/services/pay?service_id=1", giftNote: "Rahmat!" };
  const result = validateInvitationDraft({ ...valid, details });
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.value.details.music, "silk");
    assert.equal(hasGift(result.value.details), true);
  }
});

test("rejects unknown music, malformed cards and foreign gift links", () => {
  assert.deepEqual(validateInvitationDraft({ ...valid, details: { ...valid.details, music: "rock" } }), { ok: false, field: "details.music" });
  assert.deepEqual(validateInvitationDraft({ ...valid, details: { ...valid.details, guestbook: "yes" } }), { ok: false, field: "details.guestbook" });
  for (const card of ["8600 1234 1234 1234", "86001234", "8600abcd12341234", "86001234123412341234"]) {
    assert.deepEqual(validateInvitationDraft({ ...valid, details: { ...valid.details, giftCard: card } }), { ok: false, field: "details.giftCard" });
  }
  assert.deepEqual(validateInvitationDraft({ ...valid, details: { ...valid.details, giftHolder: "A\nB" } }), { ok: false, field: "details.giftHolder" });
  assert.deepEqual(validateInvitationDraft({ ...valid, details: { ...valid.details, giftLink: "https://evil.example/pay" } }), { ok: false, field: "details.giftLink" });
});

test("gift links are limited to payment services and banks of Uzbekistan", () => {
  for (const ok of ["https://my.click.uz/x", "https://payme.uz/@aziza", "https://checkout.paycom.uz/abc", "https://www.uzumbank.uz/p2p"]) assert.equal(isAllowedGiftUrl(ok), true, ok);
  for (const bad of ["http://payme.uz/x", "https://payme.uz.evil.com/x", "https://evilclick.uz/x", "https://user:pw@payme.uz/", "https://payme.uz:8443/", "javascript:alert(1)"]) assert.equal(isAllowedGiftUrl(bad), false, bad);
  assert.equal(formatCardNumber("8600123412341234"), "8600 1234 1234 1234");
});
