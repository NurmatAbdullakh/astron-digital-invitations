import assert from "node:assert/strict";
import test from "node:test";
import { initialsOf, sealText } from "./initials";

test("initials come from the first and last host", () => {
  assert.deepEqual(initialsOf("Aziz & Malika"), ["A", "M"]);
  assert.deepEqual(initialsOf("Азиз и Малика"), ["А", "М"]);
  assert.deepEqual(initialsOf("aziz va malika"), ["A", "M"]);
  assert.deepEqual(initialsOf("Aziz, Malika and family Karimov"), ["A", "K"]);
});

test("a single name or an empty line still gives a seal", () => {
  assert.deepEqual(initialsOf("Madina"), ["M"]);
  assert.deepEqual(initialsOf("   "), []);
  assert.equal(sealText("Aziz & Malika"), "A·M");
  assert.equal(sealText(""), "✦");
});
