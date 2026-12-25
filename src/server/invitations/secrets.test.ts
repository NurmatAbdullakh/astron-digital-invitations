import assert from "node:assert/strict";
import test from "node:test";
import {
  createAccessToken, createPublicSlug, hashAccessToken, isUuid, isWellFormedAccessToken,
  isWellFormedPublicSlug, PUBLIC_SLUG_LENGTH, readBearerToken,
} from "./secrets";

test("access tokens are 256-bit base64url strings and unique", () => {
  const tokens = new Set(Array.from({ length: 200 }, createAccessToken));
  assert.equal(tokens.size, 200);
  for (const token of tokens) assert.ok(isWellFormedAccessToken(token));
});

test("token hashes are SHA-256 hex and never equal the token", () => {
  const token = createAccessToken();
  const hash = hashAccessToken(token);
  assert.match(hash, /^[0-9a-f]{64}$/);
  assert.notEqual(hash, token);
  assert.equal(hashAccessToken(token), hash);
});

test("public slugs are opaque, fixed-length and avoid look-alike characters", () => {
  for (let i = 0; i < 500; i += 1) {
    const slug = createPublicSlug();
    assert.equal(slug.length, PUBLIC_SLUG_LENGTH);
    assert.ok(isWellFormedPublicSlug(slug));
    assert.doesNotMatch(slug, /[01ilo]/);
  }
  assert.equal(isWellFormedPublicSlug("../../etc"), false);
});

test("bearer tokens are read only from a well-formed Authorization header", () => {
  const token = createAccessToken();
  assert.equal(readBearerToken(`Bearer ${token}`), token);
  assert.equal(readBearerToken(`bearer ${token}`), token);
  assert.equal(readBearerToken(token), null);
  assert.equal(readBearerToken("Bearer short"), null);
  assert.equal(readBearerToken(null), null);
});

test("ids must be UUIDs", () => {
  assert.equal(isUuid("3f2b8c1e-5d4a-4b6f-9a1e-2c3d4e5f6a7b"), true);
  assert.equal(isUuid("1 OR 1=1"), false);
});

test("accepts new 8 and already shared 12 character slugs, nothing else", () => {
  assert.equal(createPublicSlug().length, 8);
  assert.equal(isWellFormedPublicSlug("abcd2345"), true);
  assert.equal(isWellFormedPublicSlug("abcd2345efgh"), true);
  for (const value of ["", "abcd234", "abcd23456", "abcd2345ef", "abcd2345efg", "abcd2345efghj", "abcd2340", "abcd234l", "ABCD2345", "abcd/345", "abcd2345\n"]) {
    assert.equal(isWellFormedPublicSlug(value), false, JSON.stringify(value));
  }
});
