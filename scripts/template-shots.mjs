#!/usr/bin/env node
// Cheap review screenshots: 1x, viewport-sized, JPEG, at a true 390 px width.
// Headless Chrome will not shrink its window below ~500 px, so the viewport is emulated over the
// DevTools protocol instead of using --window-size.
// Usage: npm run -s shots -- <templateId> [--base http://localhost:3072] [--out dir] [--locale ru] [--desktop]
//        [--path /ru/my] [--storage file.json]   (any page; <templateId> then only names the files)
// --storage fills localStorage before the page loads; --eval runs JavaScript (may be async) before the shot.
// Needs a running `next start` and Google Chrome (or CHROME_PATH).
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

const args = process.argv.slice(2);
const id = args[0]?.startsWith("--") ? undefined : args[0];
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
if (!id || !/^[a-z0-9-]+$/.test(id)) {
  console.error("Usage: npm run -s shots -- <templateId> [--base url] [--out dir] [--locale ru] [--desktop] [--path /ru/my] [--storage file.json]");
  process.exit(1);
}

const base = opt("base", "http://localhost:3072").replace(/\/$/, "");
const locale = opt("locale", "ru");
const path = opt("path", `/${locale}/templates/${id}`);
const out = opt("out", join(tmpdir(), "astron-shots", id));
const storageFile = opt("storage");
const script = opt("eval");
const chrome = process.env.CHROME_PATH
  ?? ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium"].find(existsSync);
if (!chrome) {
  console.error("Chrome not found; set CHROME_PATH.");
  process.exit(1);
}
mkdirSync(out, { recursive: true });

const sizes = [{ label: "390", width: 390, height: 844, mobile: true }];
if (args.includes("--desktop")) sizes.push({ label: "1280", width: 1280, height: 800, mobile: false });

const profile = mkdtempSync(join(tmpdir(), "astron-chrome-"));
const browser = spawn(chrome, ["--headless=new", "--hide-scrollbars", "--disable-gpu", "--no-first-run",
  "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank"], { stdio: "ignore" });

let socket;
try {
  const portFile = join(profile, "DevToolsActivePort");
  let port = "";
  for (let i = 0; i < 100 && !port; i++) {
    await sleep(100);
    if (existsSync(portFile)) port = readFileSync(portFile, "utf8").split("\n")[0];
  }
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  socket = new WebSocket(targets.find((target) => target.type === "page").webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let next = 0;
  const pending = new Map();
  socket.onmessage = (event) => {
    const message = JSON.parse(event.data);
    pending.get(message.id)?.(message);
    pending.delete(message.id);
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const call = ++next;
    pending.set(call, (message) => (message.error ? reject(new Error(`${method}: ${message.error.message}`)) : resolve(message.result)));
    socket.send(JSON.stringify({ id: call, method, params }));
  });

  await send("Page.enable");
  if (storageFile) {
    const entries = JSON.stringify(Object.entries(JSON.parse(readFileSync(storageFile, "utf8"))));
    await send("Page.addScriptToEvaluateOnNewDocument", { source: `for (const [k, v] of ${entries}) localStorage.setItem(k, v);` });
  }
  for (const { label, width, height, mobile } of sizes) {
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile });
    await send("Page.navigate", { url: `${base}${path}` });
    await sleep(4000); // fonts, entrance animations and client data
    if (script) {
      await send("Runtime.evaluate", { expression: script, awaitPromise: true });
      await sleep(1000);
    }
    const { data } = await send("Page.captureScreenshot", { format: "jpeg", quality: 70 });
    const file = join(out, `${id}-${locale}-${label}.jpg`);
    writeFileSync(file, Buffer.from(data, "base64"));
    console.log(file);
  }
} finally {
  socket?.close();
  browser.kill();
  await sleep(500);
  rmSync(profile, { recursive: true, force: true });
}
