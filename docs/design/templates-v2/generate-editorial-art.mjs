// Editorial v2 «Журнал»: original duotone ink illustration (TASK-ASTRON-TEMPLATES-003).
//
// An evening still life (calla lilies and anemones in a ribbed vase, two coupes, cherries) in front
// of a vermilion sun, drawn like a two-colour print: tapered brush strokes, hatching, halftone dots
// and a slightly off-register second colour. Everything is built from beziers and circles here;
// nothing is traced or copied from existing artwork.
// Run:  node docs/design/templates-v2/generate-editorial-art.mjs
// Output: public/templates/editorial/*.svg

import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const OUT = fileURLToPath(new URL("../../../public/templates/editorial/", import.meta.url));
mkdirSync(OUT, { recursive: true });

const INK = "#121110", PAPER = "#FAF7F1", RED = "#E8462A";

// ───────────── helpers ─────────────
let seed = 7;
const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + ((seed - 1) / 2147483646) * (b - a); };
const r = (n) => Math.round(n * 10) / 10;
const path = (d, fill, extra = "") => `<path d="${d}" fill="${fill}"${extra}/>`;
const line = (d, stroke, width, extra = "") => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round"${extra}/>`;
const dot = (x, y, rad, fill) => `<circle cx="${r(x)}" cy="${r(y)}" r="${r(rad)}" fill="${fill}"/>`;
const off = (body, x = 7, y = -5) => `<g transform="translate(${x} ${y})">${body}</g>`;

/** Point and normal on a cubic bezier [p0,p1,p2,p3] at t. */
function at(c, t) {
  const u = 1 - t;
  const p = [0, 1].map((i) => u * u * u * c[0][i] + 3 * u * u * t * c[1][i] + 3 * u * t * t * c[2][i] + t * t * t * c[3][i]);
  const d = [0, 1].map((i) => 3 * u * u * (c[1][i] - c[0][i]) + 6 * u * t * (c[2][i] - c[1][i]) + 3 * t * t * (c[3][i] - c[2][i]));
  const len = Math.hypot(...d) || 1;
  return { p, n: [-d[1] / len, d[0] / len] };
}
/** A brush stroke along a cubic: thin ends, `w` at the belly, a little hand wobble. */
function brush(c, w, fill = INK, { start = 0.12, end = 0.08, steps = 11 } = {}) {
  const left = [], right = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const { p, n } = at(c, t);
    const swell = Math.sin(Math.PI * t) ** 0.6;
    const half = (w * ((t < 0.5 ? start : end) * (1 - swell) + swell)) / 2 + rnd(-0.25, 0.25);
    left.push(`${r(p[0] + n[0] * half)} ${r(p[1] + n[1] * half)}`);
    right.unshift(`${r(p[0] - n[0] * half)} ${r(p[1] - n[1] * half)}`);
  }
  return path(`M${left.join("L")}L${right.join("L")}Z`, fill);
}
/** Outline of a closed or open shape given as cubic segments: one brush stroke per segment. */
const inked = (segs, w, color = INK) => segs.map((c) => brush(c, w, color, { start: 0.35, end: 0.3, steps: 10 })).join("");
const shape = (segs) => `M${segs[0][0]}${segs.map((c) => `C${c[1]} ${c[2]} ${c[3]}`).join("")}Z`;

/** A solid ink leaf from base to tip, with a paper midrib and side veins. */
function leaf(x, y, tx, ty, w, bend = 0.18, fill = INK) {
  const dx = tx - x, dy = ty - y, len = Math.hypot(dx, dy), n = [-dy / len, dx / len];
  const q = (t, s) => [r(x + dx * t + n[0] * s), r(y + dy * t + n[1] * s)];
  const b = bend * len;
  const side = (s) => [q(0.22, b * 0.6 + s * w), q(0.68, b + s * w * 0.8)];
  const [a1, a2] = side(1), [b1, b2] = side(-1);
  let out = path(`M${q(0, 0)}C${a1} ${a2} ${q(1, 0)}C${b2} ${b1} ${q(0, 0)}Z`, fill);
  const rib = [q(0.04, 0), q(0.3, b * 0.62), q(0.62, b * 0.86), q(0.93, b * 0.14)];
  const vein = fill === INK ? PAPER : INK;
  out += brush(rib, 2.6, vein);
  for (let i = 1; i < 9; i++) {
    const t = i / 10;
    const { p, n: m } = at(rib, t);
    const reach = w * 0.55 * Math.sin(Math.PI * t);
    for (const s of [1, -1]) {
      out += line(`M${r(p[0])} ${r(p[1])}q${r(m[0] * s * reach * 0.6 + (dx / len) * 8)} ${r(m[1] * s * reach * 0.6 + (dy / len) * 8)} ${r(m[0] * s * reach + (dx / len) * 22)} ${r(m[1] * s * reach + (dy / len) * 22)}`, vein, 1);
    }
  }
  return out;
}

/** Calla lily: a furled cone with its lip curling to a point, vermilion spadix. Drawn upright at the origin. */
function calla(x, y, scale, angle) {
  const cone = [
    [[0, 0], [-26, -18], [-58, -60], [-60, -108]],
    [[-60, -108], [-62, -142], [-20, -130], [8, -138]],
    [[8, -138], [30, -144], [40, -168], [66, -186]],
    [[66, -186], [60, -150], [62, -112], [44, -78]],
    [[44, -78], [30, -46], [10, -30], [0, 0]],
  ];
  let s = off(path(shape(cone), RED, ' opacity=".22"'), 9, -6) + path(shape(cone), PAPER);
  const throat = [[[-60, -108], [-36, -92], [20, -104], [66, -186]], [[66, -186], [40, -168], [30, -144], [8, -138]], [[8, -138], [-20, -130], [-62, -142], [-60, -108]]];
  s += path(shape(throat), INK);
  s += path("M-6-106C-10-132 2-154 16-162C24-156 16-128 8-106Z", RED);
  for (let i = 0; i < 16; i++) s += dot(rnd(-3, 11), rnd(-150, -112), rnd(0.8, 1.7), PAPER);
  for (let i = 0; i < 17; i++) {
    const k = i / 16;
    s += line(`M${r(-4 + k * 6)} ${r(-4 - k * 4)}C${r(-44 + k * 60)} ${r(-40 - k * 8)} ${r(-52 + k * 84)} ${r(-70 - k * 6)} ${r(-52 + k * 104)} ${r(-96 - k * 30)}`, INK, i % 3 ? 0.8 : 1.4, i < 9 ? "" : ' opacity=".55"');
  }
  s += inked(cone, 5.5) + brush([[-60, -108], [-34, -86], [20, -100], [64, -182]], 4);
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">${s}</g>`;
}

/** Anemone: cupped petals with fine radiating lines around an ink heart. */
function anemone(x, y, R, { fill = PAPER, lines = INK, petals = 7, turn = 0, squash = 0.86 } = {}) {
  let s = "";
  for (let k = 0; k < petals; k++) {
    const a = turn + (k * 360) / petals + rnd(-6, 6), len = R * rnd(0.9, 1.08), w = R * rnd(0.6, 0.72);
    const segs = [
      [[0, 0], [r(-w * 0.55), r(-len * 0.3)], [r(-w), r(-len * 0.95)], [r(-w * 0.15), r(-len)]],
      [[r(-w * 0.15), r(-len)], [r(w * 0.2), r(-len * 1.02)], [r(w * 0.1), r(-len * 0.92)], [r(w * 0.35), r(-len * 0.97)]],
      [[r(w * 0.35), r(-len * 0.97)], [r(w * 1.05), r(-len * 0.8)], [r(w * 0.5), r(-len * 0.28)], [0, 0]],
    ];
    let p = path(shape(segs), fill) + inked(segs, R * 0.05);
    for (let i = 0; i < 9; i++) {
      const spread = (i - 4) / 4;
      p += line(`M${r(spread * 4)} ${r(-R * 0.18)}Q${r(spread * w * 0.35)} ${r(-len * 0.45)} ${r(spread * w * 0.5)} ${r(-len * rnd(0.5, 0.78))}`, lines, 0.9);
    }
    s += `<g transform="rotate(${r(a)})">${p}</g>`;
  }
  s += dot(0, 0, R * 0.25, INK);
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * Math.PI * 2, far = R * rnd(0.32, 0.45);
    s += line(`M${r(Math.cos(a) * R * 0.2)} ${r(Math.sin(a) * R * 0.2)}L${r(Math.cos(a) * far)} ${r(Math.sin(a) * far)}`, INK, 0.9) + dot(Math.cos(a) * far, Math.sin(a) * far, R * 0.028, INK);
  }
  for (let i = 0; i < 14; i++) s += dot(rnd(-0.15, 0.15) * R, rnd(-0.15, 0.15) * R, 1.3, PAPER);
  return `<g transform="translate(${x} ${y}) scale(1 ${squash})">${s}</g>`;
}

/** A coupe glass standing on (x, y): vermilion wine off register, ink glass. */
function coupe(x, y, scale, tilt = 0) {
  const bowl = [[[-58, -132], [-54, -92], [-30, -76], [0, -76]], [[0, -76], [30, -76], [54, -92], [58, -132]]];
  const rimBack = [[-58, -132], [-40, -146], [40, -146], [58, -132]], rimFront = [[-58, -132], [-40, -118], [40, -118], [58, -132]];
  let s = path("M-55-132C-51-92-30-76 0-76S51-92 55-132C40-120-40-120-55-132Z", PAPER);
  s += off(path("M-50-118C-44-90-26-80 0-80S44-90 50-118C30-108-30-108-50-118Z", RED), 4, -3);
  s += line("M-49-118C-28-110 28-110 49-118", INK, 1.2);
  for (let i = 0; i < 11; i++) s += `<circle cx="${r(rnd(-22, 22))}" cy="${r(rnd(-106, -86))}" r="${r(rnd(1.2, 3))}" fill="none" stroke="${PAPER}" stroke-width="1.1"/>`;
  s += inked(bowl, 5) + brush(rimBack, 2.6) + brush(rimFront, 3.6);
  s += brush([[0, -76], [-4, -52], [-3, -30], [0, -8]], 5.5, INK, { start: 0.8, end: 0.9 });
  s += path("M-36 0C-30-8-10-10 0-10S30-8 36 0C24 7-24 7-36 0Z", INK) + line("M-22-3C-10-6 8-6 20-4", PAPER, 1.4);
  s += line("M-44-122C-42-106-36-96-26-90", INK, 1.4) + line("M42-112C40-104 36-99 31-95", INK, 1.2);
  return `<g transform="translate(${x} ${y}) rotate(${tilt}) scale(${scale})">${s}</g>`;
}

const cherry = (x, y, R) =>
  off(dot(x, y, R, RED), 3, -2) + `<circle cx="${x}" cy="${y}" r="${R}" fill="none" stroke="${INK}" stroke-width="2.4"/>` +
  line(`M${r(x - R * 0.45)} ${r(y - R * 0.3)}a${r(R * 0.55)} ${r(R * 0.55)} 0 0 1 ${r(R * 0.45)} ${r(-R * 0.35)}`, PAPER, 2.6);

/** Halftone dots inside a circle, growing downwards: each row is one dashed round-capped line. */
function halftone(cx, cy, R, from, color, step = 13) {
  let out = "";
  for (let row = 0, y = cy + from; y < cy + R; y += step * 0.86, row++) {
    const size = Math.min(1, (y - cy - from) / (R - from)) * step * 0.92;
    const half = Math.sqrt(Math.max(0, R * R - (y - cy) ** 2)) - size;
    const shift = row % 2 ? step / 2 : 0;
    const first = Math.ceil((-half - shift) / step) * step + shift;
    if (size > 1.4 && first < half) out += line(`M${r(cx + first)} ${r(y)}H${r(cx + half)}`, color, r(size), ` stroke-dasharray="0 ${step}"`);
  }
  return out;
}

const sparkle = (x, y, R, fill) => path(`M${x} ${y - R}Q${x + R * 0.12} ${y - R * 0.12} ${x + R} ${y}Q${x + R * 0.12} ${y + R * 0.12} ${x} ${y + R}Q${x - R * 0.12} ${y + R * 0.12} ${x - R} ${y}Q${x - R * 0.12} ${y - R * 0.12} ${x} ${y - R}Z`, fill);

function svg(name, w, h, body) {
  writeFileSync(OUT + name, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>\n`);
}

// ───────────── the cover still life (600 × 660) ─────────────
function stillLife() {
  let s = dot(322, 262, 236, RED) + halftone(322, 262, 236, 20, INK);
  // stems first, then leaves behind the blooms
  for (const c of [
    [[296, 452], [280, 380], [232, 300], [196, 238]], [[306, 452], [306, 340], [330, 250], [318, 186]],
    [[316, 452], [340, 380], [380, 320], [430, 268]], [[300, 452], [262, 410], [208, 380], [160, 372]],
    [[314, 452], [350, 420], [400, 410], [428, 396]],
  ]) s += brush(c, 8, INK, { start: 0.8, end: 0.6 });
  s += leaf(286, 440, 70, 238, 46, 0.2) + leaf(322, 440, 548, 196, 50, -0.2) + leaf(292, 430, 196, 96, 30, 0.12) +
    leaf(330, 446, 540, 372, 34, -0.16) + leaf(280, 448, 96, 420, 30, 0.14);
  s += calla(196, 250, 1.08, -30) + calla(318, 196, 1.2, 4) + calla(430, 280, 0.96, 34);
  s += anemone(218, 362, 82, { turn: 12 }) + anemone(392, 392, 70, { fill: RED, turn: 40, petals: 6 }) + anemone(150, 372, 38, { fill: RED, turn: 5, petals: 6 });
  // buds and berries
  for (const [x, y, c] of [[528, 300, [[400, 420], [470, 390], [520, 350], [528, 304]]], [66, 340, [[220, 430], [120, 420], [80, 390], [66, 346]]]]) {
    s += brush(c, 3.4) + path(`M${x - 13} ${y}C${x - 16} ${y - 26} ${x - 4} ${y - 32} ${x} ${y - 40}C${x + 10} ${y - 28} ${x + 18} ${y - 14} ${x + 10} ${y}Z`, INK) + line(`M${x - 3} ${y - 28}q-6 12-2 24`, PAPER, 1.6);
  }
  // table
  s += brush([[20, 626], [180, 612], [420, 634], [584, 618]], 6);
  for (let i = 0; i < 90; i++) {
    const x = rnd(190, 470), y = rnd(626, 650);
    s += line(`M${r(x)} ${r(y)}l${r(rnd(18, 46))} ${r(rnd(-1, 1))}`, INK, rnd(0.7, 1.8), ` opacity="${r(1 - (y - 622) / 40)}"`);
  }
  // ribbed vase
  const vase = [
    [[258, 440], [270, 436], [346, 436], [358, 440]], [[358, 440], [346, 458], [346, 474], [362, 488]],
    [[362, 488], [412, 520], [414, 590], [354, 624]], [[354, 624], [330, 632], [288, 632], [262, 624]],
    [[262, 624], [202, 590], [204, 520], [254, 488]], [[254, 488], [270, 474], [270, 458], [258, 440]],
  ];
  s += off(path(shape(vase), RED), 10, -7) + path(shape(vase), PAPER);
  for (let i = 0; i <= 12; i++) {
    const k = i / 12 - 0.5;
    s += brush([[r(308 + k * 56), 484], [r(308 + k * 180), 508], [r(308 + k * 184), 590], [r(308 + k * 76), 626]], i < 4 ? 2.2 : 3 + (i - 4) * 1.05, INK);
  }
  s += inked(vase, 6) + path("M254 438C286 430 330 430 362 438L360 448C330 442 286 442 256 448Z", INK) + brush([[262, 486], [290, 494], [326, 494], [354, 486]], 7);
  // two coupes, cherries, sparkles
  s += coupe(128, 622, 1.12, -3) + coupe(478, 624, 0.96, 6);
  s += brush([[402, 622], [404, 596], [414, 580], [430, 570]], 2.4) + brush([[446, 628], [444, 602], [438, 584], [430, 570]], 2.4);
  s += cherry(402, 618, 15) + cherry(431, 632, 13) + leaf(430, 570, 468, 556, 9, 0.2);
  for (const [x, y, R, f] of [[92, 122, 24, INK], [136, 164, 11, INK], [534, 108, 18, RED], [548, 452, 22, INK], [62, 488, 14, RED], [112, 456, 7, INK]]) s += sparkle(x, y, R, f);
  return s;
}
svg("still.svg", 600, 680, `<g transform="translate(0 22)">${stillLife()}</g>`);

// ───────────── spots ─────────────
seed = 31;
svg("coupes.svg", 300, 220,
  dot(150, 100, 86, RED) + halftone(150, 100, 86, 4, INK, 9) + coupe(68, 204, 0.94, 9) + coupe(232, 204, 0.94, -9) +
  sparkle(150, 40, 22, INK) + sparkle(176, 62, 9, INK) + sparkle(120, 58, 7, INK) + brush([[30, 212], [100, 204], [200, 218], [272, 208]], 3.4));
seed = 53;
svg("bloom.svg", 220, 220, leaf(96, 130, 14, 206, 20, 0.16) + leaf(120, 130, 210, 190, 18, -0.18) + leaf(110, 90, 196, 24, 17, -0.14) + anemone(104, 108, 78, { turn: 20 }));
seed = 71;
svg("stem.svg", 160, 240, brush([[52, 232], [78, 190], [86, 160], [80, 136]], 7, INK, { start: 0.7, end: 0.9 }) + leaf(68, 208, 142, 112, 17, -0.2) + calla(80, 140, 0.7, -4));

// ───────────── small pieces ─────────────
{ // 24-point sticker burst for the intro button
  const pts = Array.from({ length: 48 }, (_, i) => { const R = i % 2 ? 88 : 99, a = (i * Math.PI) / 24; return `${r(100 + R * Math.cos(a))} ${r(100 + R * Math.sin(a))}`; });
  svg("burst.svg", 200, 200, path(`M${pts.join("L")}Z`, "#C8321A") + `<circle cx="100" cy="100" r="76" fill="none" stroke="${PAPER}" stroke-width="1.6" stroke-dasharray="3 5"/>`);
}
{ // decorative bar code (random widths: encodes nothing)
  seed = 97;
  let x = 0, d = "";
  while (x < 116) { const w = Math.round(rnd(1, 3.6)); d += `M${x} 0h${w}v36h-${w}z`; x += w + Math.round(rnd(1, 3)); }
  svg("barcode.svg", x, 36, path(d, INK));
}
svg("paper.svg", 160, 160, `<filter id="g" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" seed="4" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .35 0 0 0 0 .28 0 0 0 0 .2 0 0 0 .11 0"/></filter><rect width="160" height="160" filter="url(#g)"/>`);

// ───────────── size report ─────────────
const { readdirSync, readFileSync } = await import("node:fs");
let raw = 0, zipped = 0;
for (const file of readdirSync(OUT)) {
  const data = readFileSync(OUT + file);
  raw += data.length; zipped += gzipSync(data).length;
  console.log(file.padEnd(14), data.length);
}
console.log("total", raw, "gzip", zipped);
