#!/usr/bin/env node
// Cheap review screenshots of one invitation template: 1x, viewport-sized, JPEG.
// Usage: npm run -s shots -- <templateId> [--base http://localhost:3072] [--out dir] [--locale ru] [--desktop]
// Needs a running `next start` and Google Chrome (or CHROME_PATH). JPEG conversion uses macOS `sips`
// when available; otherwise the PNG is kept.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const args = process.argv.slice(2);
const id = args.find((a) => !a.startsWith("--"));
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
if (!id || !/^[a-z0-9-]+$/.test(id)) {
  console.error("Usage: npm run -s shots -- <templateId> [--base url] [--out dir] [--locale ru] [--desktop]");
  process.exit(1);
}

const base = opt("base", "http://localhost:3072").replace(/\/$/, "");
const locale = opt("locale", "ru");
const out = opt("out", join(tmpdir(), "astron-shots", id));
const chrome = process.env.CHROME_PATH
  ?? ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium"].find(existsSync);
if (!chrome) {
  console.error("Chrome not found; set CHROME_PATH.");
  process.exit(1);
}
mkdirSync(out, { recursive: true });

const sizes = [["390", "390,844"]];
if (args.includes("--desktop")) sizes.push(["1280", "1280,800"]);
const hasSips = existsSync("/usr/bin/sips");

for (const [label, size] of sizes) {
  const png = join(out, `${id}-${locale}-${label}.png`);
  execFileSync(chrome, [
    "--headless=new", "--hide-scrollbars", "--force-device-scale-factor=1", "--disable-gpu",
    `--window-size=${size}`, "--virtual-time-budget=5000", `--screenshot=${png}`,
    `${base}/${locale}/templates/${id}`,
  ], { stdio: "ignore" });
  if (hasSips) {
    const jpg = png.replace(/\.png$/, ".jpg");
    execFileSync("/usr/bin/sips", ["-s", "format", "jpeg", "-s", "formatOptions", "70", png, "--out", jpg], { stdio: "ignore" });
    rmSync(png);
    console.log(jpg);
  } else {
    console.log(png);
  }
}
