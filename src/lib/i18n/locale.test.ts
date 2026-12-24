import assert from "node:assert/strict";
import test from "node:test";
import { entryTarget, resolveLocale, swapLocale } from "./locale";

test("saved choice beats start param, which beats Telegram's language", () => {
  assert.equal(resolveLocale({ saved: "en", startParam: "ru", languageCode: "uz" }), "en");
  assert.equal(resolveLocale({ saved: null, startParam: "ru", languageCode: "uz" }), "ru");
  assert.equal(resolveLocale({ startParam: "promo", languageCode: "ru-RU" }), "ru");
});

test("unknown or missing language means the picker", () => {
  assert.equal(resolveLocale({ languageCode: "de" }), undefined);
  assert.equal(resolveLocale({ saved: "kk", startParam: "", languageCode: undefined }), undefined);
});

test("next accepts only known pages", () => {
  assert.equal(entryTarget("my"), "my");
  assert.equal(entryTarget("https://evil.example"), "templates");
  assert.equal(entryTarget(undefined), "templates");
});

test("switching language keeps the page and query", () => {
  assert.equal(swapLocale("/uz/templates", "?q=toy", "ru"), "/ru/templates?q=toy");
  assert.equal(swapLocale("/ru/my", "", "en"), "/en/my");
});
