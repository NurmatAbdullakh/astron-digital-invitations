import assert from "node:assert/strict";
import test from "node:test";
import { searchTemplates } from "./search";
import { invitationTemplates } from "./templates";

const ids = (query: string) => searchTemplates(query).map((hit) => hit.template.id);

test("an empty query returns every template", () => {
  assert.equal(ids("  ").length, invitationTemplates.length);
});

test("matches names in any language, ignoring case", () => {
  for (const query of ["botanika", "БОТАНИКА", "Botanical"]) assert.deepEqual(ids(query), ["botanical"]);
});

test("matches event types and shows that event", () => {
  const hits = searchTemplates("гендер");
  assert.ok(hits.length > 0);
  assert.ok(hits.every((hit) => hit.type === "genderparty"));
  assert.deepEqual(ids("выпускной"), []);
});

test("treats Uzbek apostrophes alike", () => {
  assert.deepEqual(ids("to'y"), ids("toʻy"));
  assert.ok(ids("to'y").length > 0);
});

test("nothing matches nonsense", () => {
  assert.deepEqual(ids("zzzz"), []);
});
