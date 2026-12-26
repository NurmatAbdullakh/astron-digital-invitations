import assert from "node:assert/strict";
import test from "node:test";
import { invitationDetailLimits, invitationLocales, isValidIsoDate, isValidTime } from "./draft";
import { occasionKey, occasions } from "./occasions";
import { readRecentVenues, rememberVenue } from "./recent-venues";
import { ageSuggestions, dateSuggestions, followingTitle, hostsExample, isBadAge, messageSuggestions, timeSuggestions, titleSuggestions } from "./suggestions";

const contexts = [...occasions, { type: "newyear", subtype: "family" }, { type: "newyear", subtype: "corporate" }] as const;

test("every occasion has ready answers in every language, within the field limits", () => {
  for (const context of contexts) {
    const id = occasionKey(context);
    for (const locale of invitationLocales) {
      const titles = titleSuggestions(context, locale);
      assert.ok(titles.length >= 2 && titles.length <= 3, `${id} ${locale} titles`);
      assert.equal(new Set(titles).size, titles.length);
      for (const title of titles) assert.ok(title && title.length <= invitationDetailLimits.title);

      const messages = messageSuggestions(context, locale);
      assert.equal(new Set(messages).size, 3, `${id} ${locale} messages`);
      for (const text of messages) assert.ok(text.length <= invitationDetailLimits.message, `${id} ${locale}: ${text.length}`);
      assert.ok(hostsExample(context, locale).trim());
    }
    const times = timeSuggestions(context);
    assert.ok(times.length >= 3 && times.length <= 4 && times.every(isValidTime), id);
    for (const age of ageSuggestions(context)) assert.equal(isBadAge(age), false);
    assert.ok(ageSuggestions(context).length <= 4);
  }
});

test("Uzbek and Russian texts are not left in another script", () => {
  for (const context of contexts) {
    for (const text of messageSuggestions(context, "uz")) assert.doesNotMatch(text, /\p{Script=Cyrillic}/u);
    for (const text of messageSuggestions(context, "ru")) assert.match(text, /\p{Script=Cyrillic}/u);
  }
});

test("date shortcuts are the two coming Saturdays, or New Year's Eve", () => {
  // 2026-12-26 is a Saturday: the shortcuts start a week later, not today.
  assert.deepEqual(dateSuggestions({ type: "wedding" }, "2026-12-26"), ["2027-01-02", "2027-01-09"]);
  assert.deepEqual(dateSuggestions({ type: "birthday" }, "2027-01-01"), ["2027-01-02", "2027-01-09"]);
  assert.deepEqual(dateSuggestions({ type: "newyear" }, "2026-12-01"), ["2026-12-31", "2026-12-26"]);
  assert.deepEqual(dateSuggestions({ type: "newyear" }, "2026-12-28"), ["2026-12-31"]);
  assert.deepEqual(dateSuggestions({ type: "newyear" }, "2026-12-31"), ["2026-12-31"]);
  for (const day of dateSuggestions({ type: "newyear" }, "2027-02-10")) assert.ok(isValidIsoDate(day) && day.startsWith("2027-12"));
});

test("a ready headline follows the answers, a typed one is kept", () => {
  const before = { type: "birthday", subtype: "adult" } as const;
  const after = { ...before, age: "30", hosts: "Aziza" };
  assert.equal(followingTitle("Tug‘ilgan kun", before, after, "uz"), "Aziza 30 yoshda!");
  assert.equal(followingTitle("", before, after, "uz"), "Aziza 30 yoshda!");
  assert.equal(followingTitle("Bizning bayram", before, after, "uz"), "Bizning bayram");
  // The second suggestion stays the second one after a change of occasion.
  assert.equal(followingTitle("Yubiley oqshomi", before, { type: "wedding" }, "uz"), "Nikoh to‘yi");
});

test("recent venues: newest first, no repeats, three at most, broken storage ignored", () => {
  const values = new Map<string, string>();
  const storage = { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => void values.set(key, value) } as unknown as Storage;
  for (const venue of ["A", "B", "C", " ", "b", "D"]) rememberVenue(venue, "Toshkent", storage);
  assert.deepEqual(readRecentVenues(storage).map((item) => item.venue), ["D", "b", "C"]);
  values.set("astron:recent-venues:v1", "{broken");
  assert.deepEqual(readRecentVenues(storage), []);
});
