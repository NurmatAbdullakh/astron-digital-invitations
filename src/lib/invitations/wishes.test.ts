import assert from "node:assert/strict";
import test from "node:test";
import { validateWish } from "./wishes";

test("accepts a wish and tidies its spacing", () => {
  const result = validateWish({ author: "  Семья   Каримовых ", message: "Счастья вам!\r\n\r\n\r\n\r\nЛюбви!  " });
  assert.deepEqual(result, { ok: true, value: { author: "Семья Каримовых", message: "Счастья вам!\n\nЛюбви!" } });
});

test("rejects empty, long and control-character wishes", () => {
  assert.deepEqual(validateWish(null), { ok: false, field: "body" });
  assert.deepEqual(validateWish({ author: " ", message: "Hi" }), { ok: false, field: "author" });
  assert.deepEqual(validateWish({ author: "A".repeat(81), message: "Hi" }), { ok: false, field: "author" });
  assert.deepEqual(validateWish({ author: "Anna", message: "   " }), { ok: false, field: "message" });
  assert.deepEqual(validateWish({ author: "Anna", message: "x".repeat(401) }), { ok: false, field: "message" });
  assert.deepEqual(validateWish({ author: "Anna", message: "bell\u0007" }), { ok: false, field: "message" });
  assert.deepEqual(validateWish({ author: 5, message: "Hi" }), { ok: false, field: "author" });
});
