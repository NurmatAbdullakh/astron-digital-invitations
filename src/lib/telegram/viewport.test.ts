import assert from "node:assert/strict";
import test from "node:test";
import { isKeyboardOpen, visibleHeight } from "./viewport";

const base = { innerHeight: 667, visualHeight: 667, coarsePointer: false, textFocused: false };

test("the smaller of the browser and Telegram heights is visible", () => {
  assert.equal(visibleHeight({ ...base, visualHeight: 340 }), 340);
  assert.equal(visibleHeight({ ...base, telegramHeight: 400 }), 400);
  assert.equal(visibleHeight({ ...base, visualHeight: undefined, telegramHeight: 0 }), 667);
});

test("keyboard is detected by either measurement or a focused field on touch", () => {
  assert.equal(isKeyboardOpen(base), false);
  assert.equal(isKeyboardOpen({ ...base, visualHeight: 340 }), true);
  assert.equal(isKeyboardOpen({ ...base, visualHeight: 600 }), false);
  assert.equal(isKeyboardOpen({ ...base, telegramHeight: 340, telegramStableHeight: 640 }), true);
  assert.equal(isKeyboardOpen({ ...base, coarsePointer: true, textFocused: true }), true);
  assert.equal(isKeyboardOpen({ ...base, textFocused: true }), false);
});
