import assert from "node:assert/strict";
import test from "node:test";
import { getAdminCredentials, isAdminAuthorized } from "./auth";

const basic = (value: string) => `Basic ${Buffer.from(value).toString("base64")}`;

test("admin is off without credentials or with a short password", () => {
  assert.equal(getAdminCredentials({}), null);
  assert.equal(getAdminCredentials({ ADMIN_USERNAME: "ops", ADMIN_PASSWORD: "short" }), null);
  assert.deepEqual(getAdminCredentials({ ADMIN_USERNAME: "ops", ADMIN_PASSWORD: "a-long-enough-pass" }), { username: "ops", password: "a-long-enough-pass" });
});

test("accepts only the exact username and password", () => {
  const credentials = { username: "ops", password: "a-long-enough-pass:with-colon" };
  assert.ok(isAdminAuthorized(basic("ops:a-long-enough-pass:with-colon"), credentials));
  assert.ok(!isAdminAuthorized(basic("ops:a-long-enough-pass"), credentials));
  assert.ok(!isAdminAuthorized(basic("OPS:a-long-enough-pass:with-colon"), credentials));
  assert.ok(!isAdminAuthorized(basic("nocolon"), credentials));
  assert.ok(!isAdminAuthorized("Bearer x", credentials));
  assert.ok(!isAdminAuthorized(null, credentials));
});
