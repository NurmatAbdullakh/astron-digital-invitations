import assert from "node:assert/strict";
import test from "node:test";
import { invitationDetailLimits, invitationLocales, isValidIsoDate, isValidTime } from "./draft";
import { occasionKey, occasions, weddingSides } from "./occasions";
import { readRecentVenues, rememberVenue } from "./recent-venues";
import { ageSuggestions, dateSuggestions, followingTitle, hostsExample, hostsQuestion, isBadAge, messageSuggestions, timeSuggestions, titleSuggestions } from "./suggestions";

const contexts = [...occasions, ...weddingSides, { type: "newyear" as const, subtype: "family" }, { type: "newyear" as const, subtype: "corporate" }];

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
      assert.ok(hostsQuestion(context, locale).endsWith("?"), `${id} ${locale} question`);
    }
    const times = timeSuggestions(context);
    assert.ok(times.length >= 3 && times.length <= 4 && times.every(isValidTime), id);
  }
  for (const age of ageSuggestions) assert.equal(isBadAge(age), false);
  assert.ok(ageSuggestions.length <= 4);
});

test("each wedding side speaks for itself", () => {
  const ask = (subtype: string) => hostsQuestion({ type: "wedding", subtype }, "uz");
  // One field, one answer: the couple for the three wedding invitations, one name for the two parties.
  assert.equal(new Set(weddingSides.map(({ subtype }) => ask(subtype!))).size, 3);
  assert.equal(ask("bride"), "Kelin va kuyovning ismlari?");
  assert.doesNotMatch(weddingSides.flatMap((side) => titleSuggestions(side, "uz")).join(" "), /Fotiha/);
  assert.equal(new Set(weddingSides.flatMap((side) => messageSuggestions(side, "uz"))).size, 15);
  assert.equal(titleSuggestions({ type: "wedding", subtype: "bridesmaids" }, "uz")[0], "Qiz bazmi");
  assert.equal(titleSuggestions({ type: "wedding", subtype: "groomsmen" }, "uz")[0], "Jo‘ralar oshi");
  // A wedding without a side reads as the guests' invitation.
  assert.deepEqual(messageSuggestions({ type: "wedding" }, "ru"), messageSuggestions({ type: "wedding", subtype: "guests" }, "ru"));
});

test("Uzbek and Russian texts are not left in another script", () => {
  for (const context of contexts) {
    for (const text of messageSuggestions(context, "uz")) assert.doesNotMatch(text, /\p{Script=Cyrillic}/u);
    for (const text of messageSuggestions(context, "ru")) assert.match(text, /\p{Script=Cyrillic}/u);
  }
});

test("date shortcuts are the two coming Saturdays", () => {
  // 2026-12-26 is a Saturday: the shortcuts start a week later, not today.
  assert.deepEqual(dateSuggestions("2026-12-26"), ["2027-01-02", "2027-01-09"]);
  assert.deepEqual(dateSuggestions("2027-01-01"), ["2027-01-02", "2027-01-09"]);
  for (const day of dateSuggestions("2027-02-10")) assert.ok(isValidIsoDate(day));
});

test("a ready headline follows the answers, a typed one is kept", () => {
  const before = { type: "birthday" } as const;
  const after = { ...before, age: "30", hosts: "Aziza" };
  assert.equal(followingTitle("Tug‘ilgan kun", before, after, "uz"), "Aziza 30 yoshda!");
  assert.equal(followingTitle("", before, after, "uz"), "Aziza 30 yoshda!");
  assert.equal(followingTitle("Bizning bayram", before, after, "uz"), "Bizning bayram");
  // The second suggestion stays the second one after a change of occasion.
  assert.equal(followingTitle("Yubiley oqshomi", before, { type: "wedding" }, "uz"), "Visol oqshomi");
});

test("recent venues: newest first, no repeats, three at most, broken storage ignored", () => {
  const values = new Map<string, string>();
  const storage = { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => void values.set(key, value) } as unknown as Storage;
  for (const venue of ["A", "B", "C", " ", "b", "D"]) rememberVenue(venue, "Toshkent", storage);
  assert.deepEqual(readRecentVenues(storage).map((item) => item.venue), ["D", "b", "C"]);
  values.set("astron:recent-venues:v1", "{broken");
  assert.deepEqual(readRecentVenues(storage), []);
});
