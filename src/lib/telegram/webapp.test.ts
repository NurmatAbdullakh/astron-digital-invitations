import assert from "node:assert/strict";
import test from "node:test";
import { botUsername, confirmClosing, disableSwipes, isTelegramLaunch, pushBackHandler, topBackHandler, type TelegramWebApp } from "./webapp";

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

function client(version: number) {
  const calls: string[] = [];
  const app = {
    isVersionAtLeast: (wanted: string) => version >= Number(wanted),
    disableVerticalSwipes: () => calls.push("swipes"),
    enableClosingConfirmation: () => calls.push("confirm"),
    disableClosingConfirmation: () => calls.push("unconfirm"),
  } as unknown as TelegramWebApp;
  return { app, calls };
}

test("new clients block the swipe, older ones ask before closing", () => {
  const modern = client(8.0);
  disableSwipes(modern.app);
  assert.equal(confirmClosing(modern.app), undefined);
  assert.deepEqual(modern.calls, ["swipes"]);
  const old = client(7.0);
  disableSwipes(old.app);
  confirmClosing(old.app)?.();
  assert.deepEqual(old.calls, ["confirm", "unconfirm"]);
  assert.equal(confirmClosing(client(6.1).app), undefined);
});

test("the latest BackButton handler wins and is removed cleanly", () => {
  const first = () => undefined, second = () => undefined;
  const offFirst = pushBackHandler(first);
  const offSecond = pushBackHandler(second);
  assert.equal(topBackHandler(), second);
  offSecond();
  assert.equal(topBackHandler(), first);
  offFirst();
  assert.equal(topBackHandler(), undefined);
});
