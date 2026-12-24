import assert from "node:assert/strict";
import { test } from "node:test";
import { builderAction } from "./draft-sync";

const ref = { id: "id", token: "token" };

test("builderAction: reuse, new or ask", () => {
  assert.equal(builderAction(null, null), "reuse");
  assert.equal(builderAction(ref, "draft"), "reuse");
  assert.equal(builderAction(ref, "not_found"), "reuse");
  assert.equal(builderAction(ref, null), "reuse");
  assert.equal(builderAction(ref, "pending_payment"), "ask");
  assert.equal(builderAction(ref, "paid"), "new");
  assert.equal(builderAction(ref, "published"), "new");
  assert.equal(builderAction(ref, "cancelled"), "new");
});
