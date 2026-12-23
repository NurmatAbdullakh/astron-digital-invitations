import assert from "node:assert/strict";
import test from "node:test";
import { guestLink, parseGuestNames } from "./guests";

test("one guest per line, trimmed, repeats and blanks dropped", () => {
  assert.deepEqual(parseGuestNames("  Дильшод и Нигора \n\nСемья  Каримовых\nдильшод и нигора\r\nSardor"), ["Дильшод и Нигора", "Семья Каримовых", "Sardor"]);
  assert.deepEqual(parseGuestNames(["A", " B "]), ["A", "B"]);
});

test("rejects unusable lists", () => {
  assert.equal(parseGuestNames(""), null);
  assert.equal(parseGuestNames("\n \n"), null);
  assert.equal(parseGuestNames("x".repeat(81)), null);
  assert.equal(parseGuestNames(["A", 1]), null);
  assert.equal(parseGuestNames("a\u0007b"), null);
  assert.equal(parseGuestNames(Array.from({ length: 201 }, (_, i) => `Guest ${i}`)), null);
  assert.equal(parseGuestNames({ names: "A" }), null);
});

test("personal links carry the guest code", () => {
  assert.equal(guestLink("https://astron.uz", "ru", "gwfadhupbbub", "abcdefghjk"), "https://astron.uz/ru/i/gwfadhupbbub?g=abcdefghjk");
});
