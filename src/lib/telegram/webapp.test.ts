import assert from "node:assert/strict";
import test from "node:test";
import { botUsername, isTelegramLaunch } from "./webapp";

function memory() {
  const items = new Map<string, string>();
  const storage = { getItem: (k: string) => items.get(k) ?? null, setItem: (k: string, v: string) => void items.set(k, v) };
  return () => storage;
}

test("an ordinary visitor is not a Telegram launch", () => {
  assert.equal(isTelegramLaunch("", memory()), false);
  assert.equal(isTelegramLaunch("#section", memory()), false);
});

test("launch parameters are detected and remembered for the session", () => {
  for (const hash of ["#tgWebAppData=x&tgWebAppVersion=8.0", "#tgWebAppVersion=8.0&tgWebAppPlatform=ios"]) {
    const storage = memory();
    assert.equal(isTelegramLaunch(hash, storage), true);
    assert.equal(isTelegramLaunch("", storage), true);
  }
});

test("blocked storage does not throw", () => {
  const blocked = () => { throw new Error("SecurityError"); };
  assert.equal(isTelegramLaunch("#tgWebAppPlatform=web", blocked), true);
  assert.equal(isTelegramLaunch("", blocked), false);
});

test("bot username is validated", () => {
  assert.equal(botUsername("@astron_bot"), "astron_bot");
  assert.equal(botUsername("bad/name?x"), "");
  assert.equal(botUsername(undefined), "");
});
