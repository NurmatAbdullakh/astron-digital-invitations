import assert from "node:assert/strict";
import test from "node:test";
import { parseStartParam, queryString, toSourceCode } from "./entry-link";

test("a start param names the event, the language and the source in any order", () => {
  assert.deepEqual(parseStartParam("wedding"), { type: "wedding" });
  assert.deepEqual(parseStartParam("wedding_ru"), { type: "wedding", locale: "ru" });
  assert.deepEqual(parseStartParam("ig_birthday_uz"), { type: "birthday", locale: "uz", src: "ig" });
  assert.deepEqual(parseStartParam("ru"), { locale: "ru" });
});

test("unknown, malformed or oversized values are ignored", () => {
  assert.deepEqual(parseStartParam("promo_2027"), {});
  assert.deepEqual(parseStartParam("wedding&x=1"), {});
  assert.deepEqual(parseStartParam("wedding_".repeat(20)), {});
  assert.deepEqual(parseStartParam(undefined), {});
  assert.equal(toSourceCode("evil"), undefined);
});

test("queryString skips empty values", () => {
  assert.equal(queryString({ type: "wedding", src: undefined }), "?type=wedding");
  assert.equal(queryString({ src: undefined }), "");
});

test("subtypes and New Year in a start param", () => {
  for (const side of ["guests", "bride", "groom", "bridesmaids", "groomsmen"]) {
    assert.deepEqual(parseStartParam(`wedding_${side}`), { type: "wedding", subtype: side });
    assert.deepEqual(parseStartParam(`wedding_${side}_ru`), { type: "wedding", subtype: side, locale: "ru" });
  }
  assert.deepEqual(parseStartParam("genderparty_uz"), { type: "genderparty", locale: "uz" });
  assert.deepEqual(parseStartParam("newyear"), { type: "newyear" });
  assert.deepEqual(parseStartParam("corporate_newyear_ig"), { type: "newyear", subtype: "corporate", src: "ig" });
  // Occasions that are no longer offered open the first screen.
  for (const type of ["family", "corporate", "graduation"]) assert.deepEqual(parseStartParam(type), {});
  assert.deepEqual(parseStartParam("wedding_kids"), { type: "wedding" });
});
