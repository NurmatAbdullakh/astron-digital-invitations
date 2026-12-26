import assert from "node:assert/strict";
import test from "node:test";
import { invitationLocales, isOffered, isSubtypeOf, offeredEventTypes } from "./draft";
import { copyFor, sampleDetails, visibleDetails } from "./invitation-copy";
import { autoTitle, newYearDate, newYearOpen, occasionKey, occasionName, occasions, occasionTemplates, showcaseType, weddingSides } from "./occasions";
import { invitationTemplates } from "./templates";

test("the first screen offers exactly four occasions, weddings ask whose side", () => {
  assert.deepEqual(occasions.map(occasionKey), ["wedding", "birthday", "newyear", "genderparty"]);
  assert.deepEqual(occasions.map((item) => item.type), [...offeredEventTypes]);
  assert.deepEqual(weddingSides.map(occasionKey),
    ["wedding:guests", "wedding:bride", "wedding:groom", "wedding:bridesmaids", "wedding:groomsmen"]);
  for (const { type, subtype } of weddingSides) assert.ok(isSubtypeOf(type, subtype!));
});

test("every occasion has a name in every language and 3 distinct designs", () => {
  for (const occasion of [...occasions, ...weddingSides]) {
    for (const locale of invitationLocales) assert.ok(occasionName(occasion, locale).trim());
    assert.equal(new Set(occasionTemplates(occasion).map((template) => template.id)).size, 3, occasionKey(occasion));
    for (const template of occasionTemplates(occasion)) {
      assert.ok((template.recommendedFor as readonly string[]).includes(occasion.type), `${occasionKey(occasion)}: ${template.id}`);
    }
  }
  assert.deepEqual(occasions.map((item) => occasionName(item, "uz")), ["To‘y", "Tug‘ilgan kun", "Yangi yil tabrigi", "Gender party"]);
  assert.equal(occasionName({ type: "wedding", subtype: "bridesmaids" }, "uz"), "Qiz bazmi");
});

test("no design is shown as a hidden occasion", () => {
  for (const template of invitationTemplates) assert.ok(isOffered(showcaseType(template)), template.id);
});

test("a New Year greeting shows no day or place and never says invitation", () => {
  const shown = visibleDetails("newyear", sampleDetails("newyear", "uz"));
  assert.deepEqual([shown.date, shown.time, shown.venue, shown.address], ["", "", "", ""]);
  assert.ok(visibleDetails("wedding", sampleDetails("wedding", "uz")).date);
  for (const locale of invitationLocales) {
    const copy = copyFor(locale, "newyear");
    assert.doesNotMatch(Object.values(copy).filter((value) => typeof value === "string").join(" "), /taklif|приглаш|invit/i);
  }
  assert.equal(newYearDate("2027-01-02"), "2027-12-31");
});

test("the headline with an age reads correctly in uz, ru and en", () => {
  const title = (locale: "uz" | "ru" | "en", age: string, hosts = "") => autoTitle("birthday", locale, { age, hosts });
  assert.equal(title("uz", "30", "Aziza"), "Aziza 30 yoshda!");
  assert.equal(title("uz", "30"), "30 yoshga to‘lish bayrami");
  assert.deepEqual(["1", "3", "5", "11", "21", "30", "104"].map((age) => title("ru", age, "Азиза")),
    ["Азиза — 1 год!", "Азиза — 3 года!", "Азиза — 5 лет!", "Азиза — 11 лет!", "Азиза — 21 год!", "Азиза — 30 лет!", "Азиза — 104 года!"]);
  assert.equal(title("ru", "7"), "Мне 7 лет!");
  assert.equal(title("en", "30", "Aziza"), "Aziza turns 30!");
  assert.deepEqual(["1", "2", "3", "11", "12", "13", "21", "111"].map((age) => title("en", age).split(" ")[0]),
    ["1st", "2nd", "3rd", "11th", "12th", "13th", "21st", "111th"]);
});

test("without a usable age, and for other events, the default headline stays", () => {
  assert.equal(autoTitle("birthday", "uz", { age: "", hosts: "Aziza" }), "Tug‘ilgan kun");
  assert.equal(autoTitle("birthday", "uz", { age: "200" }), "Tug‘ilgan kun");
  assert.equal(autoTitle("wedding", "en", { age: "30" }), "Our wedding");
  assert.equal(autoTitle("newyear", "uz"), "Yangi yil muborak!");
  assert.equal(autoTitle("newyear", "ru", { subtype: "corporate" }), "С Новым годом!");
  assert.equal(autoTitle("genderparty", "en"), "Girl or boy?");
  assert.equal(autoTitle("wedding", "uz", { subtype: "bride" }), "Qiz uzatish to‘yi");
  assert.ok(autoTitle("birthday", "uz", { age: "30", hosts: "x".repeat(90) }).length <= 90);
});

test("the New Year greeting is offered until the end date, by the Tashkent calendar", () => {
  assert.equal(newYearOpen(new Date("2026-12-26T12:00:00Z"), ""), true);
  assert.equal(newYearOpen(new Date("2027-01-07T18:59:00Z"), undefined), true);
  assert.equal(newYearOpen(new Date("2027-01-07T19:00:00Z"), undefined), false);
  assert.equal(newYearOpen(new Date("2027-01-10T12:00:00Z"), "2027-01-15"), true);
  assert.equal(newYearOpen(new Date("2027-01-10T12:00:00Z"), "soon"), false);
});
