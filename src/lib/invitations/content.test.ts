import assert from "node:assert/strict";
import test from "node:test";
import { ageFromTitle, dateParts, withTurnedCommaFallback, longestWord, mapsSearchUrl, nameScale, splitHosts, startsAt, timePhrase } from "./content";
import { designCount, sampleDetails, unitWord } from "./invitation-copy";
import { invitationEventTypes, invitationLocales, validateInvitationDraft } from "./draft";

test("splitHosts splits on the first standalone connector and keeps it as typed", () => {
  assert.deepEqual(splitHosts("Abdulazizbek va Mohinabonu"), { first: "Abdulazizbek", joiner: "va", second: "Mohinabonu" });
  assert.deepEqual(splitHosts("Абдулазизбек и Мохинабону"), { first: "Абдулазизбек", joiner: "и", second: "Мохинабону" });
  assert.deepEqual(splitHosts("Aziza & Mirjalol"), { first: "Aziza", joiner: "&", second: "Mirjalol" });
  assert.deepEqual(splitHosts("Anna AND  Michael"), { first: "Anna", joiner: "AND", second: "Michael" });
  assert.deepEqual(splitHosts("Aziz + Malika va oilasi"), { first: "Aziz", joiner: "+", second: "Malika va oilasi" });
  assert.deepEqual(splitHosts("Семья Каримовых"), { single: "Семья Каримовых" });
  assert.deepEqual(splitHosts("Ivanka"), { single: "Ivanka" }, "a connector inside a word does not split");
  assert.deepEqual(splitHosts("  "), { single: "" });
});

test("dateParts formats dates with own tables in every locale", () => {
  assert.deepEqual(dateParts("2027-06-12", "ru"), {
    day: "12", monthName: "июня", monthNumber: "06", year: "2027", weekday: "суббота",
    full: "12 июня 2027", numeric: "12.06.2027", dayMonth: "12.06",
  });
  assert.equal(dateParts("2027-06-12", "uz")?.full, "12-iyun 2027-yil");
  assert.equal(dateParts("2027-06-12", "uz")?.weekday, "shanba");
  assert.equal(dateParts("2027-06-12", "en")?.full, "June 12, 2027");
  assert.equal(dateParts("2027-06-12", "en")?.weekday, "Saturday");
  assert.equal(dateParts("2027-01-03", "ru")?.full, "3 января 2027");
  assert.equal(dateParts("2027-01-03", "ru")?.weekday, "воскресенье");
  assert.equal(dateParts("2027-01-03", "ru")?.numeric, "03.01.2027");
  assert.equal(dateParts("2026-12-31", "uz")?.weekday, "payshanba");
  assert.equal(dateParts("2027-02-30", "en"), null);
  assert.equal(dateParts("", "en"), null);
});

test("nameScale buckets the longest line", () => {
  assert.equal(nameScale(["Aziza", "Mirjalol"]), "s");
  assert.equal(nameScale(["Abdulazizbek", "Mohinabonu"]), "m");
  assert.equal(nameScale(["Абдулазизбек"]), "m");
  assert.equal(nameScale(["Karimovlar oilasi"]), "l");
  assert.equal(nameScale(["ʻOʻgʻiloy"]), "s", "Uzbek modifier letters count as characters");
  assert.equal(longestWord("Abdulazizbek va Mohinabonu"), 12);
});

test("mapsSearchUrl builds an encoded maps search", () => {
  assert.equal(mapsSearchUrl("Villa Garden", "Ташкент, улица Амира Темура"),
    "https://www.google.com/maps/search/?api=1&query=Villa%20Garden%2C%20%D0%A2%D0%B0%D1%88%D0%BA%D0%B5%D0%BD%D1%82%2C%20%D1%83%D0%BB%D0%B8%D1%86%D0%B0%20%D0%90%D0%BC%D0%B8%D1%80%D0%B0%20%D0%A2%D0%B5%D0%BC%D1%83%D1%80%D0%B0");
  const uzbek = mapsSearchUrl("", "Amir Temur ko‘chasi");
  assert.ok(uzbek.endsWith("query=Amir%20Temur%20ko%E2%80%98chasi"));
  const ampersand = new URL(mapsSearchUrl("Rock & Roll", "Main st."));
  assert.equal(ampersand.searchParams.get("query"), "Rock & Roll, Main st.");
  assert.equal(ampersand.searchParams.get("api"), "1");
});

test("time, start and age helpers", () => {
  assert.equal(timePhrase("18:00", "ru"), "в 18:00");
  assert.equal(timePhrase("18:00", "uz"), "soat 18:00 da");
  assert.equal(timePhrase("18:00", "en"), "at 18:00");
  assert.equal(timePhrase("", "en"), "");
  assert.equal(startsAt("2027-06-12", "18:30"), "2027-06-12T18:30:00+05:00");
  assert.equal(new Date(startsAt("2027-06-12", "")).toISOString(), "2027-06-11T19:00:00.000Z");
  assert.equal(ageFromTitle("Malikaga 7 yosh"), 7);
  assert.equal(ageFromTitle("Малике 7 лет"), 7);
  assert.equal(ageFromTitle("100 yoshli bobom"), 100);
  assert.equal(ageFromTitle("Итоги года 2027"), null);
  assert.equal(ageFromTitle("Wedding"), null);
  assert.equal(ageFromTitle("0 days"), null);
});

test("plurals for the catalogue count and countdown units", () => {
  assert.equal(designCount(1, "ru"), "1 дизайн");
  assert.equal(designCount(4, "ru"), "4 дизайна");
  assert.equal(designCount(8, "ru"), "8 дизайнов");
  assert.equal(designCount(3, "uz"), "3 ta dizayn");
  assert.equal(designCount(1, "en"), "1 design");
  assert.equal(designCount(5, "en"), "5 designs");
  assert.equal(unitWord(["день", "дня", "дней"], 21, "ru"), "день");
  assert.equal(unitWord(["день", "дня", "дней"], 3, "ru"), "дня");
  assert.equal(unitWord(["день", "дня", "дней"], 11, "ru"), "дней");
  assert.equal(unitWord(["kun"], 5, "uz"), "kun");
  assert.equal(unitWord(["hour", "hours"], 1, "en"), "hour");
});

test("sample content is valid invitation data in every locale", () => {
  for (const locale of invitationLocales) {
    for (const eventType of invitationEventTypes) {
      const result = validateInvitationDraft({ locale, eventType, templateId: "botanical", details: sampleDetails(eventType, locale) });
      assert.equal(result.ok, true, `${eventType}/${locale}`);
    }
  }
});

test("the U+02BB fallback keeps fields an older link left out", () => {
  const details = withTurnedCommaFallback({ hosts: "Oʻgʻiloy", age: undefined as unknown as string });
  assert.equal(details.hosts, "O‘g‘iloy");
  assert.equal(details.age, undefined);
});

test("neon shows a grown-up birthday sample; other designs keep the child's", () => {
  assert.equal(sampleDetails("birthday", "uz", undefined, "neon").title, "Azizga 30 yosh");
  assert.equal(sampleDetails("birthday", "uz", undefined, "neon").age, "30");
  assert.equal(sampleDetails("birthday", "uz", undefined, "confetti").title, "Malikaga 7 yosh");
});
