// Minimal v2 «Letterpress»: original art generator (TASK-ASTRON-TEMPLATES-003).
//
// Everything is constructed from simple geometry (bezier strokes, arcs, noisy polylines) and a
// seeded random generator. Nothing is traced or copied; no stock and no AI images.
// Run:  node docs/design/templates-v2/generate-minimal-art.mjs
// Output: public/templates/minimal/*.svg (committed; the app serves the files as static assets).

import { mkdirSync, writeFileSync, readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const OUT = fileURLToPath(new URL("../../../public/templates/minimal/", import.meta.url));
mkdirSync(OUT, { recursive: true });

const C = {
  paper: "#F8F4EC", desk: "#E9E2D5", ink: "#23201C", shade: "#5A4A30",
  gold: "#B08D4F", goldLight: "#EFDCA8", goldDeep: "#7C5F2C", cinnabar: "#8C3524",
};

let seed = 29;
const rnd = (a = 0, b = 1) => { seed = (seed * 48271) % 2147483647; return a + (seed / 2147483647) * (b - a); };
const r = (n) => Math.round(n * 10) / 10;
const rad = (d) => (d * Math.PI) / 180;
const at = (x, y, radius, deg) => [x + radius * Math.cos(rad(deg)), y + radius * Math.sin(rad(deg))];
const p = ([x, y]) => `${r(x)} ${r(y)}`;
const path = (d, fill, extra = "") => `<path d="${d}" fill="${fill}"${extra}/>`;
const line = (d, stroke, width, extra = "") => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
const stops = (list) => list.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? "" : ` stop-opacity="${a}"`}/>`).join("");
const foil = (id) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">${stops([[0, C.goldDeep], [0.28, C.goldLight], [0.5, C.gold], [0.72, C.goldLight], [1, C.goldDeep]])}</linearGradient>`;
const grain = (id, freq, alpha) => `<filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="3" seed="7" stitchTiles="stitch"/><feColorMatrix type="matrix" values="0 0 0 0 .36  0 0 0 0 .29  0 0 0 0 .18  0 0 0 ${alpha} ${-alpha * 0.42}"/></filter>`;

function svg(name, w, h, body, attrs = "") {
  writeFileSync(OUT + name, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"${attrs}>${body}</svg>\n`);
}

/** Cotton fibres: short faint curls, dark and light. */
function fibres(n, w, h, inset = 0) {
  let dark = "", light = "";
  for (let i = 0; i < n; i++) {
    const x = rnd(inset, w - inset), y = rnd(inset, h - inset), a = rnd(0, 360), len = rnd(2, 7);
    const d = `M${p([x, y])}Q${p(at(x, y, len * 0.6, a + rnd(-60, 60)))} ${p(at(x, y, len, a))}`;
    if (i % 3) dark += d; else light += d;
  }
  return line(dark, C.shade, 0.45, ' opacity=".16"') + line(light, "#FFFFFF", 0.9, ' opacity=".8"');
}

// ───────────── sheets: cotton paper with a torn (deckled) edge, its shadow, fibres and grain ─────────────
/** A closed outline with a ragged edge: a slow wander plus fine tearing. */
function deckle(w, h, m) {
  const points = [];
  const edge = (from, to, nx, ny) => {
    const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
    let wander = 0;
    for (let s = 0; s < len; s += rnd(3.4, 7)) {
      wander = wander * 0.82 + rnd(-0.8, 0.8);
      const off = wander + rnd(-0.9, 0.9) + (rnd() > 0.95 ? rnd(-2.4, 1) : 0);
      points.push([from[0] + ((to[0] - from[0]) * s) / len + nx * off, from[1] + ((to[1] - from[1]) * s) / len + ny * off]);
    }
  };
  edge([m, m], [w - m, m], 0, 1); edge([w - m, m], [w - m, h - m], 1, 0);
  edge([w - m, h - m], [m, h - m], 0, 1); edge([m, h - m], [m, m], 1, 0);
  return `M${points.map(p).join("L")}Z`;
}
function sheet(name, w, h, specks) {
  const m = 9, d = deckle(w, h, m);
  // the outline is written once and reused (shadow, paper, clip, rim)
  const ref = (extra) => `<use href="#o"${extra}/>`;
  let s = `<defs><path id="o" d="${d}"/>${grain("g", ".82", 0.36)}<clipPath id="c">${ref("")}</clipPath><filter id="b" x="-5%" y="-5%" width="110%" height="112%"><feGaussianBlur stdDeviation="4"/></filter></defs>`;
  s += ref(` fill="${C.shade}" opacity=".22" transform="translate(1 5)" filter="url(#b)"`);
  s += ref(` fill="${C.shade}" opacity=".12" transform="translate(.4 1.4)"`);
  s += ref(` fill="${C.paper}"`);
  s += `<g clip-path="url(#c)">${fibres(specks, w, h, m)}<rect width="${w}" height="${h}" filter="url(#g)"/>`;
  s += ref(' fill="none" stroke="#FFFFFF" stroke-width="4" opacity=".85"') + `</g>` + ref(` fill="none" stroke="${C.shade}" stroke-width=".5" opacity=".2"`);
  svg(name, w, h, s, ' preserveAspectRatio="none"');
}
sheet("sheet-tall.svg", 390, 844, 420);
sheet("sheet-wide.svg", 1160, 740, 640);
sheet("sheet-card.svg", 600, 420, 260);

// ───────────── desk linen and vellum tiles ─────────────
{
  let dark = "", light = "";
  for (let i = 0; i < 260; i++) {
    const x = rnd(0, 228), y = rnd(0, 228), len = rnd(5, 26);
    const d = i % 2 ? `M${p([x, y])}h${r(Math.min(len, 240 - x))}` : `M${p([x, y])}v${r(Math.min(len, 240 - y))}`;
    if (i % 4 < 2) dark += d; else light += d;
  }
  svg("linen.svg", 240, 240, `<defs>${grain("g", ".7", 0.6)}</defs>${line(dark, C.shade, 0.6, ' opacity=".14"')}${line(light, "#FFFFFF", 0.7, ' opacity=".55"')}<rect width="240" height="240" filter="url(#g)"/>`);
  svg("vellum.svg", 300, 300, `${fibres(190, 300, 300, 8)}`);
}

// ───────────── ginkgo: one fine-line drawing ─────────────
/**
 * A fan leaf from the petiole end (x, y), opening towards `dir` (degrees): wavy rim with the
 * ginkgo notch and dozens of forking veins. `gold` fills it with foil.
 */
function leaf(x, y, size, dir, { gold = false, span = 148, veins = 34, width = 1 } = {}) {
  const half = span / 2;
  const rim = (t) => {
    // t: 0..1 across the fan; two lobes, a notch in the middle, small scallops
    const notch = Math.exp(-(((t - 0.52) / 0.035) ** 2)) * 0.3;
    const lobe = 1 - 0.16 * Math.abs(t * 2 - 1) ** 2.2;
    return size * (lobe - notch + 0.022 * Math.sin(t * 41) + 0.016 * Math.sin(t * 17 + size));
  };
  const point = (t, k = 1) => at(x, y, rim(t) * k, dir - half + span * t + (1 - k) * 0);
  const edge = [];
  for (let i = 0; i <= 80; i++) edge.push(point(i / 80));
  const left = at(x, y, rim(0) * 0.5, dir - half * 0.62), right = at(x, y, rim(1) * 0.5, dir + half * 0.62);
  const outline = `M${p([x, y])}Q${p(left)} ${p(edge[0])}L${edge.slice(1).map(p).join("L")}Q${p(right)} ${p([x, y])}Z`;
  let fine = "", faint = "";
  for (let i = 0; i < veins; i++) {
    const t = (i + 0.5) / veins, end = rim(t) * rnd(0.86, 0.97);
    const a = dir - half + span * t, bow = (t - 0.5) * 22;
    const d = `M${p([x, y])}Q${p(at(x, y, end * 0.45, a - bow))} ${p(at(x, y, end, a))}`;
    fine += d;
    if (i % 2 === 0) faint += `M${p(at(x, y, end * 0.55, a - bow * 0.45))}Q${p(at(x, y, end * 0.75, a + 2))} ${p(at(x, y, end * 0.93, a + rnd(2.4, 4)))}`;
  }
  let s = "";
  if (gold) {
    s += path(outline, "url(#f)") + line(fine, C.goldDeep, 0.55 * width, ' opacity=".75"') + line(faint, "#FFF6D8", 0.7 * width, ' opacity=".9"');
    let flecks = "";
    for (let i = 0; i < 150; i++) flecks += `M${p(at(x, y, size * Math.sqrt(rnd(0.05, 0.8)), dir + rnd(-half, half) * 0.9))}h0`;
    s += line(flecks, "#FFF8E0", 1.1, ' opacity=".75"') + line(outline, C.goldDeep, 0.8 * width);
  } else {
    s += path(outline, C.paper, ' opacity=".55"') + line(fine, C.ink, 0.42 * width, ' opacity=".55"') + line(faint, C.ink, 0.35 * width, ' opacity=".4"') + line(outline, C.ink, 0.95 * width);
  }
  return s;
}
const stalk = (from, ctrl, to, color = C.ink, w = 0.9) => line(`M${p(from)}Q${p(ctrl)} ${p(to)}`, color, w) + line(`M${p([from[0] + 2.4, from[1] + 1])}Q${p([ctrl[0] + 2.4, ctrl[1] + 1])} ${p(to)}`, color, w * 0.55);

{
  // the branch: enters at the lower right and climbs to the upper left
  const spine = [[398, 372], [318, 340], [262, 268], [214, 204], [176, 170], [132, 156], [92, 122]];
  const stem = (offset) => `M${p([spine[0][0], spine[0][1] + offset])}C${p([spine[1][0], spine[1][1] + offset])} ${p([spine[2][0] + offset * 0.6, spine[2][1] + offset * 0.4])} ${p([spine[3][0] + offset * 0.5, spine[3][1] + offset * 0.5])}S${p([spine[5][0], spine[5][1] + offset * 0.3])} ${p(spine[6])}`;
  let s = `<defs>${foil("f")}</defs>`;
  // petioles first, so that leaves sit on top of them
  s += stalk([330, 331], [344, 282], [322, 244]) + stalk([266, 267], [258, 302], [228, 322]) + stalk([234, 230], [258, 184], [250, 150]);
  s += stalk([190, 182], [152, 214], [118, 228]) + stalk([142, 158], [148, 118], [164, 92], C.goldDeep, 1.1) + stalk([92, 122], [78, 112], [72, 98]);
  s += line(stem(0), C.ink, 1.3) + line(stem(9), C.ink, 0.9);
  // bark: short cross ticks and two knotted spurs
  let bark = "";
  for (let i = 0; i < 70; i++) {
    const t = rnd(0, 1), x = 398 - 230 * t + rnd(-3, 3), y = 372 - 200 * t ** 0.85 + rnd(1, 7);
    bark += `M${p([x, y])}q${r(rnd(-3, -1))} ${r(rnd(0.5, 2))} ${r(rnd(-7, -3))} ${r(rnd(-1, 1.5))}`;
  }
  s += line(bark, C.ink, 0.55, ' opacity=".7"');
  for (const [x, y, dir] of [[234, 232, -62], [144, 160, -100], [300, 315, 128]]) {
    const tip = at(x, y, 15, dir);
    s += line(`M${p([x - 4, y])}L${p([tip[0] - 4, tip[1] + 2])}Q${p(at(x, y, 22, dir))} ${p([tip[0] + 4, tip[1] + 2])}L${p([x + 5, y])}`, C.ink, 0.9);
    s += line(`M${p([tip[0] - 4, tip[1] + 5])}q4 2.4 8 0M${p([tip[0] - 4, tip[1] + 9])}q4 2.4 8 0`, C.ink, 0.6);
  }
  s += leaf(322, 244, 74, -112, { veins: 36 });
  s += leaf(228, 322, 60, 116, { veins: 30 });
  s += leaf(250, 150, 66, -72, { veins: 32 });
  s += leaf(118, 228, 72, 158, { veins: 34 });
  s += leaf(164, 92, 84, -76, { gold: true, veins: 44 });
  s += leaf(72, 98, 46, -134, { veins: 24, span: 130 });
  // two seeds on long stalks
  s += stalk([214, 206], [232, 236], [240, 262], C.ink, 0.7) + stalk([214, 206], [206, 244], [214, 270], C.ink, 0.7);
  for (const [x, y] of [[242, 272], [214, 280]]) {
    s += `<circle cx="${x}" cy="${y}" r="10" fill="url(#f)" stroke="${C.goldDeep}" stroke-width=".8"/>` + line(`M${x - 6} ${y - 2}q2-5 7-5.4`, "#FFF6D8", 1.3);
  }
  svg("branch.svg", 400, 390, s);
}
{
  const one = (name, gold) => svg(name, 120, 100, `<defs>${foil("f")}</defs>${stalk([60, 98], [56, 86], [60, 74], gold ? C.goldDeep : C.ink, 1.2)}${leaf(60, 74, 62, -90, { gold, veins: 30, width: 1.4 })}`);
  one("leaf-gold.svg", true);
  one("leaf-line.svg", false);
}

// ───────────── blind emboss: a pressed medallion (light from the upper left) ─────────────
{
  const circle = (radius, dx, dy, color, width, opacity, extra = "") => `<circle cx="${160 + dx}" cy="${160 + dy}" r="${radius}" fill="none" stroke="${color}" stroke-width="${width}" opacity="${opacity}"${extra}/>`;
  const groove = (radius, width, extra = "") => circle(radius, -1, -1.2, C.shade, width, 0.28, extra) + circle(radius, 1.1, 1.4, "#FFFFFF", width, 1, extra) + circle(radius, 0, 0, "#EDE6D8", width * 0.6, 1, extra);
  let s = `<defs><radialGradient id="d" cx=".42" cy=".4">${stops([[0, C.shade, 0.0], [0.72, C.shade, 0.025], [1, C.shade, 0.085]])}</radialGradient><linearGradient id="e" x1="0" y1="0" x2="1" y2="1">${stops([[0, C.shade, 0.34], [0.5, C.shade, 0], [1, "#FFFFFF", 1]])}</linearGradient></defs>`;
  s += `<circle cx="160" cy="160" r="150" fill="url(#d)"/><circle cx="160" cy="160" r="150" fill="none" stroke="url(#e)" stroke-width="5"/>`;
  s += groove(138, 2.2) + groove(130, 1.1) + groove(120, 3.2, ' stroke-dasharray="0.1 9.3" stroke-linecap="round"');
  // a wreath of tiny pressed fans between the two inner rings
  let dark = "", light = "";
  for (let a = 0; a < 360; a += 15) {
    const [x, y] = at(160, 160, 104, a);
    for (let k = -3; k <= 3; k++) {
      const end = at(x, y, 10, a + k * 17);
      dark += `M${p([x - 0.6, y - 0.8])}L${p([end[0] - 0.6, end[1] - 0.8])}`;
      light += `M${p([x + 0.7, y + 0.9])}L${p([end[0] + 0.7, end[1] + 0.9])}`;
    }
  }
  s += line(dark, C.shade, 0.8, ' opacity=".22"') + line(light, "#FFFFFF", 1.1);
  svg("emboss.svg", 320, 320, s);
}

// ───────────── hanko: a worn cinnabar stamp (initials are set on top in HTML) ─────────────
{
  const d = deckle(100, 100, 6);
  let holes = "";
  for (let i = 0; i < 170; i++) holes += `M${p([rnd(8, 92), rnd(8, 92)])}h0`;
  let rim = "";
  for (let i = 0; i < 40; i++) rim += `M${p([rnd(7, 93), i % 2 ? rnd(6, 9) : rnd(91, 94)])}h0M${p([i % 2 ? rnd(6, 9) : rnd(91, 94), rnd(7, 93)])}h0`;
  svg("hanko.svg", 100, 100, path(d, C.cinnabar) + `<rect x="13" y="13" width="74" height="74" rx="3" fill="none" stroke="${C.paper}" stroke-width="1.6" opacity=".8"/>` + line(holes, C.paper, 1, ' opacity=".55"') + line(rim, C.paper, 2.2, ' opacity=".6"'));
}

let raw = 0, gz = 0;
for (const file of readdirSync(OUT)) {
  const data = readFileSync(OUT + file);
  raw += data.length; gz += gzipSync(data).length;
  console.log(file.padEnd(18), data.length);
}
console.log(`total ${(raw / 1024).toFixed(1)} KB raw, ${(gz / 1024).toFixed(1)} KB gzip`);
