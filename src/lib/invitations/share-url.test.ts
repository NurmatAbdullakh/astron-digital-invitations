import assert from "node:assert/strict";
import { test } from "node:test";
import { publicInvitationPath, publicInvitationUrl } from "./share-url";

test("builds the short public address without a locale", () => {
  assert.equal(publicInvitationPath("abcd2345"), "/i/abcd2345");
  assert.equal(publicInvitationUrl("abcd2345", "https://invite.example.uz"), "https://invite.example.uz/i/abcd2345");
  assert.equal(publicInvitationUrl("abcd2345", "https://invite.example.uz/ "), "https://invite.example.uz/i/abcd2345");
});
