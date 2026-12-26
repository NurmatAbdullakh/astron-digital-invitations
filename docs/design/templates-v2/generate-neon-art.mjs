// Neon «Night sign» — original illustration generator (TASK-ASTRON-TEMPLATE-NEON-001, spec §10.22).
//
// A night-party wall: dark bricks, a mirror ball on a chain, light beams and glass-tube neon signs
// (cocktails, stars, a bolt, notes, a ring for the age) over a retro reflective floor. The glow is
// built from stacked translucent strokes, so no SVG filters are needed. Everything is drawn from
// scratch with simple geometry and seeded variation; nothing is traced or copied.
// Run:  node docs/design/templates-v2/generate-neon-art.mjs
// Output: public/templates/neon/*.svg (committed; the app serves the files as static assets).

import { mkdirSync, writeFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";

const OUT = fileURLToPath(new URL("../../../public/templates/neon/", import.meta.url));
mkdirSync(OUT, { recursive: true });

const r = (n) => { const v = Math.round(n * 10) / 10; return v === 0 ? 0 : v; };
let seed = 97;
const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + ((seed - 1) / 2147483646) * (b - a); };
const pick = (list) => list[Math.floor(rnd(0, list.length - 0.001))];

const C = { magenta: "#FF3DBB", cyan: "#38E8FF", amber: "#FFC247", violet: "#A77BFF", white: "#FFF3FA" };

const made = [];
const svg = (name, w, h, inner, extra = "") => {
  writeFileSync(OUT + name, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"${extra}>${inner}</svg>`);
  made.push(name);
};
const circle = (cx, cy, rad, fill, x = "") => `<circle cx="${r(cx)}" cy="${r(cy)}" r="${r(rad)}" fill="${fill}"${x}/>`;
const rect = (x, y, w, h, fill, e = "") => `<rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}" fill="${fill}"${e}/>`;
const path = (d, fill, x = "") => `<path d="${d}" fill="${fill}"${x}/>`;

/** A lit glass tube: three halos, the coloured glass and a hot white core. */
const tube = (d, color, w = 4) => [[w * 4.4, color, 0.07], [w * 2.8, color, 0.14], [w * 1.8, color, 0.32], [w, color, 1], [w * 0.34, "#FFF", 0.85]]
  .map(([width, stroke, o]) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${r(width)}" stroke-opacity="${o}" stroke-linecap="round" stroke-linejoin="round"/>`).join("");
/** The dark clips that hold a tube to the wall. */
const clip = (x, y) => circle(x, y, 2.6, "#0B0614") + circle(x - 0.7, y - 0.7, 0.8, "#8C7BB0");

const ringPath = (cx, cy, rad) => `M${r(cx - rad)} ${r(cy)}a${r(rad)} ${r(rad)} 0 1 0 ${r(rad * 2)} 0a${r(rad)} ${r(rad)} 0 1 0 ${r(-rad * 2)} 0Z`;
const star = (cx, cy, out, inn, points, turn = -90) => `M${Array.from({ length: points * 2 }, (_, i) => {
  const a = ((turn + (i * 180) / points) * Math.PI) / 180, d = i % 2 ? inn : out;
  return `${r(cx + Math.cos(a) * d)} ${r(cy + Math.sin(a) * d)}`;
}).join("L")}Z`;
const twinkle = (cx, cy, s, fill, o = 1) => path(`M${r(cx)} ${r(cy - s)}Q${r(cx)} ${r(cy)} ${r(cx + s)} ${r(cy)}Q${r(cx)} ${r(cy)} ${r(cx)} ${r(cy + s)}Q${r(cx)} ${r(cy)} ${r(cx - s)} ${r(cy)}Q${r(cx)} ${r(cy)} ${r(cx)} ${r(cy - s)}Z`, fill, ` opacity="${o}"`);

// ───────────── brick wall tile (240×144, seamless) with grain ─────────────
{
  const bw = 60, bh = 24;
  let s = rect(0, 0, 240, 144, "#0D0719");
  for (let row = 0; row < 6; row++) {
    const off = row % 2 ? -bw / 2 : 0;
    const fills = Array.from({ length: 4 }, () => pick(["#1C0F31", "#1A0E2D", "#201135", "#180C29", "#231338"]));
    for (let col = 0; col <= 4; col++) {
      const x = col * bw + off + 1.5, y = row * bh + 1.5, f = fills[col % 4];
      s += rect(x, y, bw - 3, bh - 3, f, ' rx="2"') + rect(x + 2, y, bw - 7, 1.2, "#8F6BC4", ' opacity=".2"') + rect(x + 2, y + bh - 4.4, bw - 7, 1.4, "#000", ' opacity=".35"');
      for (let k = 0; k < 5; k++) s += circle(x + rnd(3, bw - 8), y + rnd(3, bh - 7), rnd(0.4, 1.2), pick(["#5A3D85", "#05020A"]), ' opacity=".4"');
    }
  }
  svg("wall.svg", 240, 144, s);
}

// ───────────── mirror ball on a chain ─────────────
{
  const cx = 110, cy = 208, R = 82;
  let s = `<defs><radialGradient id="h"><stop offset="0" stop-color="#FFF" stop-opacity=".5"/><stop offset=".35" stop-color="${C.magenta}" stop-opacity=".22"/><stop offset="1" stop-color="${C.magenta}" stop-opacity="0"/></radialGradient><radialGradient id="d" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#FFF" stop-opacity=".35"/><stop offset=".55" stop-color="#FFF" stop-opacity="0"/><stop offset="1" stop-color="#05010D" stop-opacity=".75"/></radialGradient></defs>`;
  s += circle(cx, cy, 108, "url(#h)");
  for (let y = 0; y < cy - R - 8; y += 9) s += `<ellipse cx="${cx}" cy="${r(y + 5)}" rx="${y % 18 ? 1.2 : 3}" ry="6" fill="none" stroke="#9C8CC0" stroke-width="1.6"/>`;
  s += rect(cx - 9, cy - R - 9, 18, 10, "#6E5F94", ' rx="3"') + circle(cx, cy, R, "#241640");
  const rows = 15;
  for (let i = 0; i < rows; i++) {
    const a0 = -Math.PI / 2 + (i / rows) * Math.PI, a1 = -Math.PI / 2 + ((i + 1) / rows) * Math.PI;
    const n = Math.max(4, Math.round(Math.cos((a0 + a1) / 2) * 26));
    for (let j = 0; j < n; j++) {
      const l0 = -Math.PI / 2 + (j / n) * Math.PI, l1 = -Math.PI / 2 + ((j + 0.9) / n) * Math.PI;
      const p = (a, l) => `${r(cx + R * Math.cos(a) * Math.sin(l))} ${r(cy + R * Math.sin(a))}`;
      const fill = rnd() < 0.2 ? pick([C.magenta, C.cyan, C.amber, C.violet]) : pick(["#5C4A86", "#7C6AA8", "#A795CF", "#3D2D66", "#CDBFEB", "#2E2054"]);
      s += path(`M${p(a0 + 0.012, l0)}L${p(a0 + 0.012, l1)}L${p(a1 - 0.012, l1)}L${p(a1 - 0.012, l0)}Z`, fill);
    }
  }
  s += circle(cx, cy, R, "url(#d)");
  for (const [x, y, z] of [[80, 172, 19], [142, 190, 11], [96, 250, 8], [160, 154, 14], [46, 224, 9]]) s += circle(x, y, z * 0.42, "#FFF", ' opacity=".35"') + twinkle(x, y, z, "#FFF");
  svg("disco.svg", 220, 310, s);
}

// ───────────── light beams and floating disco spots behind the hero ─────────────
{
  let s = `<defs>${[["m", C.magenta], ["c", C.cyan], ["a", C.amber]].map(([id, c]) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity=".34"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient>`).join("")}</defs>`;
  for (const [x, w, g] of [[-190, 90, "c"], [-90, 40, "m"], [20, 70, "a"], [190, 54, "m"], [330, 84, "c"], [500, 90, "m"]]) s += path(`M195 110L${x} 640L${x + w} 640Z`, `url(#${g})`, ' opacity=".55"');
  for (let i = 0; i < 90; i++) {
    const x = rnd(4, 386), y = rnd(4, 640), rad = rnd(1, 3.6), c = pick([C.magenta, C.cyan, C.amber, C.white]);
    s += `<ellipse cx="${r(x)}" cy="${r(y)}" rx="${r(rad * 1.5)}" ry="${r(rad)}" fill="${c}" opacity="${r(rnd(0.15, 0.55))}" transform="rotate(${r(Math.atan2(y - 110, x - 195) * 57.3 + 90)} ${r(x)} ${r(y)})"/>`;
  }
  svg("beams.svg", 390, 640, s);
}

// ───────────── signs ─────────────
const sparkle = (x, y, s, c) => tube(`M${x} ${y - s}V${y - s * 0.45}M${x} ${y + s * 0.45}V${y + s}M${x - s} ${y}H${x - s * 0.45}M${x + s * 0.45} ${y}H${x + s}`, c, 2);
{
  // Two cocktails clinking.
  const glass = (color, drink) => tube("M-34 -34H34L0 4Z", color, 3.6) + tube("M0 4V42M-20 44H20", color, 3.6) + tube("M-23 -22q11 -6 23 0t23 0", drink, 2.6) + tube(ringPath(14, -36, 9), C.amber, 2.2) + tube("M-6 -16L-22 -52", C.white, 1.6) + clip(-34, -34) + clip(34, -34);
  svg("glasses.svg", 240, 160, `<g transform="translate(76 92) rotate(-13)">${glass(C.cyan, C.magenta)}</g><g transform="translate(164 92) rotate(13) scale(-1 1)">${glass(C.magenta, C.cyan)}</g>`
    + tube("M120 16V34M101 24L108 39M139 24L132 39", C.amber, 3) + sparkle(30, 30, 11, C.white) + sparkle(214, 36, 9, C.amber)
    + [[58, 20], [186, 16], [120, 60]].map(([x, y]) => twinkle(x, y, 5, C.white, 0.9)).join(""));
}
svg("star.svg", 100, 100, tube(star(50, 52, 34, 15, 5), C.amber, 4) + tube(star(50, 52, 17, 7.5, 5), C.magenta, 2) + twinkle(84, 16, 8, C.white) + twinkle(14, 82, 5, C.cyan));
svg("bolt.svg", 80, 130, tube("M46 14L20 70H40L30 116L62 52H42L58 14Z", C.cyan, 4) + twinkle(68, 96, 7, C.white) + twinkle(14, 30, 5, C.amber));
svg("note.svg", 100, 120, tube("M38 88V30L78 20V76", C.magenta, 4) + tube("M38 46L78 36", C.magenta, 3) + tube(ringPath(27, 90, 11), C.cyan, 3.6) + tube(ringPath(67, 79, 11), C.cyan, 3.6) + twinkle(82, 108, 6, C.white));
svg("heart.svg", 120, 110, tube("M60 92C30 70 16 54 16 37a21 21 0 0 1 44-9a21 21 0 0 1 44 9c0 17-14 33-44 55Z", C.magenta, 4.4) + tube("M60 76C42 62 31 51 31 40a11 11 0 0 1 29-7", C.cyan, 2.2));
svg("arrow.svg", 180, 60, tube("M14 30H134", C.amber, 4) + tube("M126 12L160 30L126 48", C.magenta, 4.4) + tube("M14 18H60M14 42H60", C.cyan, 2.6) + [40, 68, 96].map((x) => clip(x, 30)).join(""));
{
  // The ring around the age: two tubes, rays and marquee bulbs.
  let s = tube(ringPath(150, 150, 104), C.magenta, 5) + tube(ringPath(150, 150, 90), C.cyan, 2.4);
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2, x = 150 + Math.cos(a) * 121, y = 150 + Math.sin(a) * 121;
    s += circle(x, y, 6, C.amber, ' opacity=".16"') + circle(x, y, 2.6, i % 2 ? C.amber : "#FFF3D2");
  }
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * Math.PI * 2;
    s += tube(`M${r(150 + Math.cos(a) * 130)} ${r(150 + Math.sin(a) * 130)}L${r(150 + Math.cos(a) * (i % 2 ? 138 : 145))} ${r(150 + Math.sin(a) * (i % 2 ? 138 : 145))}`, i % 2 ? C.cyan : C.amber, 2);
  }
  s += [-150, -30, 90].map((d) => clip(150 + Math.cos((d * Math.PI) / 180) * 104, 150 + Math.sin((d * Math.PI) / 180) * 104)).join("");
  svg("ring.svg", 300, 300, s);
}
{
  // Intro sign: a scalloped tube flower, stars and a ring the button sits in.
  let d = "";
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * Math.PI * 2 - Math.PI / 2, x = r(180 + Math.cos(a) * 128), y = r(180 + Math.sin(a) * 128);
    d += i === 0 ? `M${x} ${y}` : `A30 30 0 0 1 ${x} ${y}`;
  }
  let s = tube(d, C.magenta, 4.6) + tube(ringPath(180, 180, 100), C.cyan, 3) + tube(ringPath(180, 180, 78), C.amber, 1.8);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    s += circle(180 + Math.cos(a) * 89, 180 + Math.sin(a) * 89, 2.2, "#FFF3D2", ' opacity=".85"');
  }
  s += tube(star(52, 46, 24, 10, 5, -104), C.amber, 3) + tube(star(316, 316, 19, 8, 5, -76), C.cyan, 2.6) + sparkle(312, 52, 17, C.cyan) + sparkle(46, 314, 14, C.magenta);
  svg("intro.svg", 360, 360, s);
}

// ───────────── the floor: a glossy retro grid that mirrors the signs ─────────────
{
  let s = `<defs><linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2A0F48" stop-opacity="0"/><stop offset=".16" stop-color="#1B0934"/><stop offset="1" stop-color="#08030F"/></linearGradient></defs>` + rect(0, 0, 390, 130, "url(#f)");
  for (let i = 0; i < 34; i++) {
    const x = rnd(0, 390), c = pick([C.magenta, C.cyan, C.amber]);
    s += `<ellipse cx="${r(x)}" cy="${r(rnd(30, 110))}" rx="${r(rnd(0.6, 2.2))}" ry="${r(rnd(10, 34))}" fill="${c}" opacity="${r(rnd(0.1, 0.22))}"/>`;
  }
  const lines = [];
  for (let i = -12; i <= 12; i++) lines.push(`M${r(195 + i * 17)} 22L${r(195 + i * 62)} 130`);
  for (let i = 0, y = 22; y < 130; i++) { lines.push(`M0 ${r(y)}H390`); y += 5 + i * 4.2; }
  s += lines.map((d) => `<path d="${d}" stroke="${C.violet}" stroke-width="1" opacity=".42" fill="none"/>`).join("");
  s += tube("M-10 22H400", C.magenta, 2.4);
  svg("floor.svg", 390, 130, s, ' preserveAspectRatio="xMidYMin slice"');
}

let total = 0;
for (const name of made) { const size = statSync(OUT + name).size; total += size; console.log(name, (size / 1024).toFixed(1), "KB"); }
console.log("total", (total / 1024).toFixed(1), "KB");
