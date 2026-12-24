// Confetti v2 «Paper party»: original art generator (TASK-ASTRON-TEMPLATES-003).
//
// Cut-paper shapes built from simple geometry (arcs, beziers, waves) with drop shadows between the
// layers and a seeded random scatter. Nothing is traced or copied; no stock and no AI images.
// Run:  node docs/design/templates-v2/generate-confetti-art.mjs
// Output: public/templates/confetti/*.svg (committed; the app serves the files as static assets).

import { mkdirSync, writeFileSync, readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const OUT = fileURLToPath(new URL("../../../public/templates/confetti/", import.meta.url));
mkdirSync(OUT, { recursive: true });

const C = {
  cream: "#FFF4E6", white: "#FFFDF9", ink: "#23204A", shadow: "#3A1E28",
  coral: "#FF6F61", coralDeep: "#E4493F", coralLight: "#FF9C8F",
  mint: "#8FD9C1", mintDeep: "#35A98B", mintLight: "#C4EEDF",
  sun: "#FFC233", sunDeep: "#EDA10C", sunLight: "#FFDD85",
  lilac: "#B7B0F5", lilacDeep: "#857BE0", blush: "#FFD3C9",
};
const party = [C.coral, C.mintDeep, C.sun, C.lilacDeep, C.mint, C.coralLight];

let seed = 71;
const rnd = (a = 0, b = 1) => { seed = (seed * 48271) % 2147483647; return a + (seed / 2147483647) * (b - a); };
const r = (n) => Math.round(n * 10) / 10;
const rad = (d) => (d * Math.PI) / 180;
const at = (x, y, radius, deg) => [x + radius * Math.cos(rad(deg)), y + radius * Math.sin(rad(deg))];
const p = ([x, y]) => `${r(x)} ${r(y)}`;
const path = (d, fill, extra = "") => `<path d="${d}" fill="${fill}"${extra}/>`;
const line = (d, stroke, width, extra = "") => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
const circle = (x, y, radius, fill, extra = "") => `<circle cx="${r(x)}" cy="${r(y)}" r="${r(radius)}" fill="${fill}"${extra}/>`;
const rect = (x, y, w, h, fill, rx = 0, extra = "") => `<rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}" rx="${rx}" fill="${fill}"${extra}/>`;

/** One sheet of cut paper: its shapes cast a soft shadow on the sheets below. */
const sheet = (body, depth = "s") => `<g filter="url(#${depth})">${body}</g>`;
const shadowDef = (id, dy, blur, alpha) => `<filter id="${id}" x="-20%" y="-20%" width="140%" height="150%" color-interpolation-filters="sRGB"><feDropShadow dx="${r(dy * 0.35)}" dy="${dy}" stdDeviation="${blur}" flood-color="${C.shadow}" flood-opacity="${alpha}"/></filter>`;
const defs = (extra = "") => `<defs>${shadowDef("s", 3, 2.4, 0.24)}${shadowDef("s2", 1.4, 1, 0.22)}${extra}</defs>`;

function svg(name, w, h, body, attrs = "") {
  writeFileSync(OUT + name, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"${attrs}>${body}</svg>\n`);
}

/** A wavy closed band: the top edge is a wave, the rest goes to the bottom of the box. */
function wave(w, h, y, amp, length, phase) {
  let d = `M0 ${h}L0 ${r(y + amp * Math.sin(phase))}`;
  for (let x = 6; x <= w + 6; x += 6) d += `L${r(Math.min(x, w))} ${r(y + amp * Math.sin((x / length) * Math.PI * 2 + phase))}`;
  return `${d}L${w} ${h}Z`;
}
function star(x, y, outer, inner, points, turn = -90) {
  return `M${Array.from({ length: points * 2 }, (_, i) => p(at(x, y, i % 2 ? inner : outer, turn + (180 / points) * i))).join("L")}Z`;
}
/** One confetto: dot, strip, triangle or curl. */
function confetto(x, y, size, color, kind, turn) {
  if (kind === 0) return circle(x, y, size * 0.45, color);
  if (kind === 1) return rect(x - size * 0.25, y - size * 0.7, size * 0.5, size * 1.4, color, 1.5, ` transform="rotate(${r(turn)} ${r(x)} ${r(y)})"`);
  if (kind === 2) return path(`M${p(at(x, y, size * 0.7, turn))}L${p(at(x, y, size * 0.7, turn + 120))}L${p(at(x, y, size * 0.7, turn + 240))}Z`, color);
  const a = at(x, y, size, turn), b = at(x, y, size, turn + 180);
  return line(`M${p(a)}Q${p(at(x, y, size * 0.9, turn + 90))} ${p([x, y])}T${p(b)}`, color, r(size * 0.28));
}

// ───────────── paper grain ─────────────
svg("paper.svg", 220, 220, `<defs><filter id="g" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="3" seed="11" stitchTiles="stitch"/><feColorMatrix type="matrix" values="0 0 0 0 .45  0 0 0 0 .25  0 0 0 0 .2  0 0 0 .34 -.14"/></filter></defs><rect width="220" height="220" filter="url(#g)"/>`);

// ───────────── confetti scatter tile ─────────────
{
  let s = "";
  for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
    s += confetto(col * 75 + rnd(12, 62), row * 75 + rnd(12, 62), rnd(6, 10), party[(row + col * 3) % party.length], (row * 5 + col) % 4, rnd(0, 360));
  }
  svg("scatter.svg", 300, 300, s);
}

// ───────────── bunting: a tile that repeats across the top ─────────────
{
  const W = 390;
  const garland = (y0, sag, flags, size, colors, shift) => {
    const yAt = (t) => y0 + 4 * sag * t * (1 - t);
    let string = `M0 ${y0}Q${W / 2} ${y0 + sag * 2} ${W} ${y0}`, body = "";
    for (let i = 0; i < flags; i++) {
      const t = (i + 0.5) / flags, x = t * W, y = yAt(t), slope = (Math.atan2(4 * sag * (1 - 2 * t), W) * 180) / Math.PI;
      const color = colors[(i + shift) % colors.length], half = size * 0.5;
      let flag = path(`M${r(x - half)} ${r(y)}L${r(x + half)} ${r(y)}L${r(x)} ${r(y + size * 1.15)}Z`, color);
      flag += path(`M${r(x - half)} ${r(y)}h${r(size)}l${r(-size * 0.07)} ${r(size * 0.16)}h${r(-size * 0.86)}Z`, C.white, ' opacity=".55"');
      if (i % 3 === 0) flag += circle(x, y + size * 0.45, size * 0.12, C.white);
      if (i % 3 === 1) flag += line(`M${r(x - size * 0.24)} ${r(y + size * 0.42)}h${r(size * 0.48)}M${r(x - size * 0.14)} ${r(y + size * 0.66)}h${r(size * 0.28)}`, C.white, 2.4);
      body += `<g transform="rotate(${r(slope)} ${r(x)} ${r(y)})">${flag}</g>`;
    }
    return sheet(body + line(string, "#9A7B8F", 1.8));
  };
  svg("bunting.svg", W, 100, defs() + garland(2, 17, 11, 25, [C.mint, C.lilac, C.sunLight, C.coralLight], 1) + garland(8, 30, 9, 31, [C.coral, C.sun, C.mintDeep, C.lilacDeep], 0));
}

// ───────────── three little flags above a section title ─────────────
svg("flags.svg", 120, 30, defs() + sheet([C.coral, C.sun, C.mintDeep, C.lilacDeep, C.coral].map((color, i) => path(`M${12 + i * 20} ${r(5 + 4 * Math.sin((i + 0.5) * 0.63))}h16l-8 18Z`, color)).join("") + line("M4 4Q60 18 116 4", "#9A7B8F", 1.6), "s2"));

// ───────────── balloons ─────────────
function balloonShape(cx, cy, rx, ry) {
  return `M${p([cx, cy + ry])}C${p([cx - rx * 0.55, cy + ry * 0.82])} ${p([cx - rx, cy + ry * 0.28])} ${p([cx - rx, cy - ry * 0.14])}C${p([cx - rx, cy - ry * 0.66])} ${p([cx - rx * 0.56, cy - ry])} ${p([cx, cy - ry])}C${p([cx + rx * 0.56, cy - ry])} ${p([cx + rx, cy - ry * 0.66])} ${p([cx + rx, cy - ry * 0.14])}C${p([cx + rx, cy + ry * 0.28])} ${p([cx + rx * 0.55, cy + ry * 0.82])} ${p([cx, cy + ry])}Z`;
}
function balloon(cx, cy, rx, color, deep, tilt = 0, pattern = "") {
  const ry = rx * 1.2;
  let s = path(balloonShape(cx, cy, rx, ry), color);
  // the second paper layer: a darker crescent along the right side
  s += path(`M${p([cx + rx * 0.2, cy - ry * 0.96])}C${p([cx + rx * 1.05, cy - ry * 0.7])} ${p([cx + rx * 1.18, cy + ry * 0.35])} ${p([cx, cy + ry])}C${p([cx + rx * 0.66, cy + ry * 0.42])} ${p([cx + rx * 0.82, cy - ry * 0.52])} ${p([cx + rx * 0.2, cy - ry * 0.96])}Z`, deep, ' opacity=".75"');
  s += pattern;
  s += line(`M${p([cx - rx * 0.66, cy - ry * 0.12])}C${p([cx - rx * 0.66, cy - ry * 0.5])} ${p([cx - rx * 0.44, cy - ry * 0.7])} ${p([cx - rx * 0.18, cy - ry * 0.74])}`, C.white, r(rx * 0.15), ' opacity=".75"');
  s += circle(cx - rx * 0.66, cy + ry * 0.1, rx * 0.07, C.white, ' opacity=".75"');
  s += path(`M${p([cx, cy + ry - 2])}l${r(rx * 0.16)} ${r(rx * 0.22)}h${r(-rx * 0.32)}Z`, deep);
  return `<g transform="rotate(${tilt} ${r(cx)} ${r(cy)})">${s}</g>`;
}
const string = (x, y, len, sway) => line(`M${p([x, y])}c${r(sway)} ${r(len * 0.22)} ${r(-sway)} ${r(len * 0.44)} 0 ${r(len * 0.66)}s${r(sway * 0.7)} ${r(len * 0.26)} ${r(-sway * 0.3)} ${r(len * 0.34)}`, C.ink, 1.2, ' opacity=".6"');

{
  const dots = (cx, cy, rx) => [[-0.1, -0.35], [0.35, 0.05], [-0.4, 0.3], [0.05, 0.55], [0.42, -0.5]].map(([dx, dy]) => circle(cx + dx * rx, cy + dy * rx * 1.2, rx * 0.1, C.white, ' opacity=".8"')).join("");
  const heartStar = (cx, cy, rx) => path(star(cx, cy + 4, rx * 0.36, rx * 0.16, 5), C.white, ' opacity=".9"');
  // left bunch
  svg("balloons-l.svg", 180, 300, defs()
    + sheet(string(60, 108, 150, 14) + string(106, 148, 132, -12) + string(48, 187, 100, 9), "s2")
    + sheet(balloon(60, 62, 39, C.mint, C.mintDeep, -12, heartStar(60, 62, 39)))
    + sheet(balloon(112, 108, 32, C.sun, C.sunDeep, 10))
    + sheet(balloon(48, 152, 28, C.coral, C.coralDeep, -7, dots(48, 152, 28))));
  svg("balloons-r.svg", 180, 300, defs()
    + sheet(string(116, 111, 156, -14) + string(70, 140, 128, 12) + string(134, 195, 96, -9), "s2")
    + sheet(balloon(116, 62, 41, C.coral, C.coralDeep, 11))
    + sheet(balloon(68, 100, 31, C.lilac, C.lilacDeep, -11, dots(68, 100, 31)))
    + sheet(balloon(134, 160, 28, C.sun, C.sunDeep, 8, heartStar(134, 160, 28))));
}
// countdown and section balloons, one file each: ink numerals sit on the light face
[["balloon-coral.svg", "#FF9488", C.coral], ["balloon-mint.svg", C.mint, "#5CC3A5"], ["balloon-sun.svg", "#FFD060", C.sun], ["balloon-lilac.svg", "#C3BDF8", "#9F96EA"]].forEach(([name, color, deep]) => {
  svg(name, 100, 150, defs() + sheet(line("M50 112c7 10-7 18 0 34", C.ink, 1.3, ' opacity=".55"'), "s2") + sheet(balloon(50, 56, 44, color, deep)));
});

// ───────────── cake: three tiers in one coordinate box, so they can drop one by one ─────────────
const CW = 320, CH = 300;
function drip(x, y, w, depth, color, count) {
  let d = `M${r(x)} ${r(y + 10)}Q${r(x)} ${r(y)} ${r(x + 10)} ${r(y)}H${r(x + w - 10)}Q${r(x + w)} ${r(y)} ${r(x + w)} ${r(y + 10)}V${r(y + 16)}`;
  const step = w / count;
  for (let i = 0; i < count; i++) {
    const right = x + w - i * step, long = depth * (i % 3 === 1 ? 1.5 : i % 3 === 2 ? 0.7 : 1);
    d += `C${r(right - step * 0.08)} ${r(y + 16 + long * 1.3)} ${r(right - step * 0.6)} ${r(y + 16 + long * 1.3)} ${r(right - step * 0.6)} ${r(y + 18)}S${r(right - step * 0.86)} ${r(y + 10)} ${r(right - step)} ${r(y + 16)}`;
  }
  return path(`${d}Z`, color);
}
const sprinkles = (x, y, w, h, n) => Array.from({ length: n }, (_, i) => {
  const cx = x + ((i + 0.5) * w) / n + rnd(-4, 4), cy = y + rnd(0, h);
  return rect(cx, cy, 3.4, 9, party[i % party.length], 1.7, ` transform="rotate(${r(rnd(-60, 60))} ${r(cx)} ${r(cy)})"`);
}).join("");
{
  // tier 1 with the stand
  let base = sheet(path("M112 298c6-14 20-18 30-20h36c10 2 24 6 30 20Z", C.lilacDeep))
    + sheet(path("M18 268h284c0 10-12 14-26 14H44c-14 0-26-4-26-14Z", C.lilac))
    + sheet(rect(34, 196, 252, 74, C.coral, 10) + path(wave(252, 74, 44, 6, 42, 0), C.coralDeep, ' transform="translate(34 196)" opacity=".8"'))
    + sheet(sprinkles(46, 232, 228, 24, 17), "s2")
    + sheet(drip(34, 196, 252, 16, C.white, 9));
  let bunting = "";
  for (let i = 0; i < 12; i++) bunting += circle(46 + i * 20.7, 268, 6.4, i % 2 ? C.sun : C.mint);
  svg("cake-1.svg", CW, CH, defs() + base + sheet(bunting, "s2"));
  let mid = sheet(rect(66, 134, 188, 66, C.mint, 10) + path(wave(188, 66, 36, 5, 31, 1.4), C.mintDeep, ' transform="translate(66 134)" opacity=".55"'));
  let dots = "";
  for (let i = 0; i < 8; i++) dots += circle(84 + i * 21.8, 180 - (i % 2) * 6, 4.6, i % 2 ? C.sun : C.white);
  mid += sheet(dots, "s2") + sheet(drip(66, 134, 188, 13, C.sunLight, 7));
  svg("cake-2.svg", CW, CH, defs() + mid);
  let top = "";
  const candles = [[124, C.coral], [142, C.mintDeep], [160, C.lilacDeep], [178, C.sunDeep], [196, C.coral]];
  for (const [x, color] of candles) {
    let c = rect(x - 4.5, 44, 9, 38, color, 3);
    for (let k = 0; k < 3; k++) c += path(`M${x - 4.5} ${54 + k * 10}l9 -6v4.5l-9 6Z`, C.white, ' opacity=".8"');
    top += c + line(`M${x} 44v-5`, C.ink, 1.4);
  }
  top = sheet(top, "s2") + sheet(rect(98, 80, 124, 58, C.sun, 10) + path(wave(124, 58, 34, 4, 25, 0.4), C.sunDeep, ' transform="translate(98 80)" opacity=".6"'));
  let hearts = "";
  for (let i = 0; i < 4; i++) hearts += path(star(118 + i * 28, 122, 7, 3.2, 5), C.white);
  top += sheet(hearts, "s2") + sheet(drip(98, 78, 124, 10, C.blush, 5));
  svg("cake-3.svg", CW, CH, defs() + top);
  // flames: every wick ends at y = 39, so the layer can flicker around that line
  let flames = "";
  for (const [x] of candles) {
    flames += circle(x, 28, 13, C.sunLight, ' opacity=".35"');
    flames += path(`M${x} 14c7 9 8 14 6 19c-1.400 4-3.600 6-6 6s-4.600-2-6-6c-2-5-1-10 6-19Z`, C.sun);
    flames += path(`M${x} 25c3.600 4.600 4 7 2.800 9.600c-.6 1.700-1.600 2.400-2.800 2.400s-2.200-.7-2.800-2.400c-1.200-2.600-.8-5 2.800-9.600Z`, C.coral);
  }
  svg("flames.svg", CW, CH, flames);
}

// ───────────── hills of cut paper under the cake ─────────────
{
  const W = 390, H = 150;
  svg("hills.svg", W, H, defs()
    + sheet(path(wave(W, H, 34, 13, 260, 0.6), C.mintLight))
    + sheet(path(wave(W, H, 62, 11, 195, 3.4), C.mint))
    + sheet(path(wave(W, H, 92, 9, 156, 1.2), C.sun))
    + sheet(path(wave(W, H, 116, 8, 130, 4.4), C.coral)), ' preserveAspectRatio="none"');
}

// ───────────── paper rosette (age medal) ─────────────
{
  const ring = (radius, n, color, turn) => path(Array.from({ length: n }, (_, i) => {
    const a = turn + (360 / n) * i, b = a + 360 / n;
    return `${i ? "" : `M${p(at(80, 80, radius, a))}`}Q${p(at(80, 80, radius * 1.16, (a + b) / 2))} ${p(at(80, 80, radius, b))}`;
  }).join("") + "Z", color);
  let folds = "";
  for (let i = 0; i < 18; i++) folds += path(`M80 80L${p(at(80, 80, 60, i * 20))}L${p(at(80, 80, 60, i * 20 + 9))}Z`, C.coralDeep, ' opacity=".35"');
  svg("rosette.svg", 160, 190, defs()
    + sheet(path("M58 116l-18 68 19-9 13 15 14-66Z", C.mintDeep) + path("M102 116l18 68-19-9-13 15-14-66Z", C.lilacDeep))
    + sheet(ring(64, 18, C.coral, 0) + folds) + sheet(ring(50, 16, C.white, 8)) + sheet(circle(80, 80, 43, C.sun))
    + line(`M80 45a35 35 0 1 1 -.1 0`, C.white, 2, ' stroke-dasharray="3 6"'));
}

// ───────────── streamer divider ─────────────
{
  const curl = (x, y, len, amp, color, phase) => {
    let d = "";
    for (let i = 0; i <= 60; i++) {
      const t = i / 60, px = x + t * len + 7 * Math.sin(t * Math.PI * 7 + phase), py = y + amp * Math.cos(t * Math.PI * 7 + phase) * (0.5 + t * 0.5);
      d += `${i ? "L" : "M"}${r(px)} ${r(py)}`;
    }
    return line(d, color, 5);
  };
  svg("streamer.svg", 240, 50, defs() + sheet(curl(18, 27, 80, 11, C.coral, 0), "s2") + sheet(curl(142, 23, 80, 11, C.mintDeep, 2), "s2")
    + sheet(path(star(120, 25, 15, 7, 5), C.sun), "s2") + sheet(confetto(8, 14, 7, C.lilacDeep, 0, 0) + confetto(232, 38, 7, C.sun, 0, 0) + confetto(106, 40, 7, C.lilacDeep, 2, 30) + confetto(136, 8, 7, C.coral, 1, 40), "s2"));
}

// ───────────── gifts (place) and cupcake (closing) ─────────────
{
  const gift = (x, y, w, h, box, lid, ribbon) => sheet(rect(x, y, w, h, box, 4)) + sheet(rect(x + w * 0.42, y, w * 0.16, h, ribbon))
    + sheet(rect(x - 4, y - 10, w + 8, 15, lid, 4) + rect(x + w * 0.42, y - 10, w * 0.16, 15, ribbon))
    + sheet(path(`M${r(x + w / 2)} ${r(y - 10)}c-10-20-30-16-24-6c3 6 14 7 24 6ZM${r(x + w / 2)} ${r(y - 10)}c10-20 30-16 24-6c-3 6-14 7-24 6Z`, ribbon), "s2");
  const hat = sheet(path("M250 120L276 44l30 76Z", C.lilac)) + sheet(path("M262 86l24-4 5 13-34 6ZM254 108l43-8 5 13-52 7Z", C.sun), "s2") + sheet(circle(276, 42, 9, C.coral), "s2");
  svg("gifts.svg", 340, 124, defs() + sheet(path(wave(340, 124, 116, 3, 90, 0), C.mint))
    + gift(48, 62, 58, 60, C.coral, C.coralDeep, C.sunLight) + gift(116, 84, 46, 38, C.sun, C.sunDeep, C.white) + gift(180, 50, 50, 72, C.mintDeep, "#2A8D73", C.blush) + hat
    + sheet([[22, 40, 0], [132, 36, 2], [164, 14, 1], [246, 20, 0], [322, 66, 3], [34, 96, 1], [100, 16, 3]].map(([x, y, k], i) => confetto(x, y, 9, party[i % party.length], k, i * 53)).join(""), "s2"));
  let liner = path("M40 94h80l-11 52H51Z", C.lilac);
  for (let i = 0; i < 6; i++) liner += path(`M${47 + i * 13} 94h6l${r(-1.5 - i * 0.4)} 52h-4Z`, C.lilacDeep, ' opacity=".55"');
  svg("cupcake.svg", 160, 150, defs() + sheet(liner)
    + sheet(path("M34 98c-12-4-10-22 8-22c-4-18 20-26 30-18c4-16 34-14 34 4c18-6 32 10 20 20c14 6 8 20-6 18c-10 8-24 6-30 0c-10 8-26 8-34 0c-8 4-18 4-22-2Z", C.blush))
    + sheet(sprinkles(48, 68, 64, 22, 7), "s2")
    + sheet(rect(76, 30, 8, 32, C.mintDeep, 3) + path("M80 6c7 8 8 14 4 18c-2 2.400-6 2.400-8 0c-4-4-3-10 4-18Z", C.sun), "s2"));
}

// ───────────── party popper (intro button) ─────────────
{
  // cone from the narrow end (bottom left) to the mouth (upper right, centre 150 74)
  const tip = [34, 196], mouth = [150, 74], a = [112, 44], b = [184, 110];
  const lerp = (u, v, t) => [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t];
  let stripes = "";
  [[0.16, 0.3], [0.46, 0.6], [0.76, 0.9]].forEach(([t0, t1], i) => {
    stripes += path(`M${p(lerp(tip, a, t0))}L${p(lerp(tip, a, t1))}L${p(lerp(tip, b, t1 - 0.06))}L${p(lerp(tip, b, t0 - 0.06))}Z`, [C.sun, C.mint, C.lilac][i]);
  });
  const rim = `<g transform="rotate(42.500 ${p(mouth)})"><ellipse cx="${mouth[0]}" cy="${mouth[1]}" rx="50" ry="17" fill="${C.sun}"/><ellipse cx="${mouth[0]}" cy="${mouth[1]}" rx="40" ry="11" fill="${C.ink}"/></g>`;
  let peek = "";
  for (let i = 0; i < 16; i++) peek += confetto(mouth[0] + rnd(-24, 28), mouth[1] + rnd(-26, 14), rnd(9, 14), party[i % party.length], i % 4, rnd(0, 360));
  svg("popper.svg", 220, 220, defs() + sheet(path(`M${p(tip)}L${p(a)}L${p(b)}Z`, C.coral) + stripes) + sheet(rim) + sheet(peek, "s2")
    + sheet(circle(...tip, 9, C.sunDeep) + line(`M${p(tip)}q-20 -2 -18 9t17 3`, C.mintLight, 4), "s2"));
}

// ───────────── scalloped edge (footer and calendar) ─────────────
{
  let d = "M0 20V12";
  for (let x = 0; x < 120; x += 24) d += `q12-20 24 0`;
  svg("scallop.svg", 120, 20, `${path(`${d}V20Z`, C.ink)}`, ' preserveAspectRatio="none"');
}

const files = readdirSync(OUT).filter((f) => f.endsWith(".svg"));
const raw = files.reduce((n, f) => n + readFileSync(OUT + f).length, 0);
const zipped = files.reduce((n, f) => n + gzipSync(readFileSync(OUT + f)).length, 0);
console.log(`${files.length} files, ${(raw / 1024).toFixed(1)} KB raw, ${(zipped / 1024).toFixed(1)} KB gzip`);
