import assert from "node:assert/strict";
import test from "node:test";
import { invitationEventTypes, invitationLocales, isSubtypeOf } from "./draft";
import { autoTitle, occasionKey, occasionName, occasions, occasionTemplates } from "./occasions";

test("the first screen offers every event type, birthdays twice", () => {
  assert.deepEqual(occasions.map(occasionKey),
    ["wedding", "birthday:kids", "birthday:adult", "newyear", "family", "corporate", "graduation"]);
  assert.deepEqual(new Set(occasions.map((item) => item.type)), new Set(invitationEventTypes));
  for (const { type, subtype } of occasions) if (subtype) assert.ok(isSubtypeOf(type, subtype));
});

test("every occasion has a name in every language and 3 distinct designs", () => {
  for (const occasion of occasions) {
    for (const locale of invitationLocales) assert.ok(occasionName(occasion, locale).trim());
    assert.equal(new Set(occasionTemplates(occasion).map((template) => template.id)).size, 3, occasionKey(occasion));
    for (const template of occasionTemplates(occasion)) {
      assert.ok((template.recommendedFor as readonly string[]).includes(occasion.type), `${occasionKey(occasion)}: ${template.id}`);
    }
  }
  assert.equal(occasionName({ type: "birthday", subtype: "kids" }, "uz"), "Bolalar tug‘ilgan kuni");
  assert.equal(occasionName({ type: "newyear" }, "ru"), "Новый год");
});

test("the headline with an age reads correctly in uz, ru and en", () => {
  const title = (locale: "uz" | "ru" | "en", age: string, hosts = "") => autoTitle("birthday", locale, { age, hosts });
  assert.equal(title("uz", "30", "Aziza"), "Aziza 30 yoshda!");
  assert.equal(title("uz", "30"), "30 yoshga to‘lish bayrami");
  assert.deepEqual(["1", "3", "5", "11", "21", "30", "104"].map((age) => title("ru", age, "Азиза")),
    ["Азиза — 1 год!", "Азиза — 3 года!", "Азиза — 5 лет!", "Азиза — 11 лет!", "Азиза — 21 год!", "Азиза — 30 лет!", "Азиза — 104 года!"]);
  assert.equal(title("ru", "7"), "Нам 7 лет!");
  assert.equal(title("en", "30", "Aziza"), "Aziza turns 30!");
  assert.deepEqual(["1", "2", "3", "11", "12", "13", "21", "111"].map((age) => title("en", age).split(" ")[0]),
    ["1st", "2nd", "3rd", "11th", "12th", "13th", "21st", "111th"]);
});

test("without a usable age, and for other events, the default headline stays", () => {
  assert.equal(autoTitle("birthday", "uz", { age: "", hosts: "Aziza" }), "Tug‘ilgan kun");
  assert.equal(autoTitle("birthday", "uz", { age: "200" }), "Tug‘ilgan kun");
  assert.equal(autoTitle("wedding", "en", { age: "30" }), "Our wedding");
  assert.equal(autoTitle("newyear", "uz"), "Yangi yil kechasi");
  assert.equal(autoTitle("newyear", "ru", { subtype: "corporate" }), "Новогодний корпоратив");
  assert.equal(autoTitle("newyear", "en", { subtype: "family" }), "New Year’s Eve");
  assert.ok(autoTitle("birthday", "uz", { age: "30", hosts: "x".repeat(90) }).length <= 90);
});
