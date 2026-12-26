// Balloons «The big reveal» — original illustration generator (spec §10.16).
//
// Glossy latex and pearl balloons, an organic balloon garland, a giant reveal balloon with a
// gold foil question mark, ribbons and confetti. Everything is drawn from scratch with bezier
// outlines, gradients and seeded variation; nothing is traced or copied.
// Run:  node docs/design/templates-v2/generate-balloons-art.mjs
// Output: public/templates/balloons/*.svg

import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const OUT = fileURLToPath(new URL("../../../public/templates/balloons/", import.meta.url));
mkdirSync(OUT, { recursive: true });

const r1 = (n) => { const v = Math.round(n * 10) / 10; return v === 0 ? 0 : v; };
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const between = (rnd, a, b) => a + (b - a) * rnd();

// ───────────── finishes: [light, body, deep] ─────────────
const FINISH = {
  pink: ["#FFD3E4", "#F48DB8", "#C94F86"],
  blush: ["#FFF0F4", "#FBC7D9", "#E294B0"],
  rose: ["#FFA9C9", "#E5609A", "#A82E68"],
  blue: ["#CFE6FF", "#7DB6EF", "#3F7CC4"],
  sky: ["#F0F8FF", "#C2DEFA", "#86AFDD"],
  cobalt: ["#A8CBFF", "#4E86DB", "#2A55A0"],
  pearl: ["#FFFFFF", "#F5EEF2", "#CBBCCB"],
  gold: ["#FFF3C9", "#D9B45C", "#8E6A22"],
};

const defs = (names, extra = "") => `<defs>${names.map((n) => {
  const [l, b, d] = FINISH[n];
  return n === "gold"
    ? `<radialGradient id="${n}" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="${l}"/><stop offset=".35" stop-color="${b}"/><stop offset=".62" stop-color="${d}"/><stop offset=".82" stop-color="#E7C877"/><stop offset="1" stop-color="${d}"/></radialGradient>`
    : `<radialGradient id="${n}" cx=".37" cy=".3" r=".78"><stop offset="0" stop-color="${l}"/><stop offset=".48" stop-color="${b}"/><stop offset="1" stop-color="${d}"/></radialGradient>`;
}).join("")}<linearGradient id="gl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".92"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>${extra}</defs>`;

/** Latex outline around (0,0) with half-width 1: round shoulders, a slight taper to the knot. */
const BODY = "M0-1.12C.66-1.12 1.04-.66 1.04-.08C1.04.56.5 1.06.06 1.18L-.06 1.18C-.5 1.06-1.04.56-1.04-.08C-1.04-.66-.66-1.12 0-1.12Z";
const ROUND = "M0-1.08C.62-1.08 1.07-.62 1.07 0C1.07.62.62 1.08 0 1.08C-.62 1.08-1.07.62-1.07 0C-1.07-.62-.62-1.08 0-1.08Z";

/** One glossy balloon in unit space. */
function shape(finish, knot, round) {
  return `<path d="${round ? ROUND : BODY}" fill="url(#${finish})"/>`
    + `<ellipse cx="-.42" cy="-.55" rx=".22" ry=".36" transform="rotate(36 -.42 -.55)" fill="url(#gl)"/>`
    + `<ellipse cx="-.66" cy="-.08" rx=".07" ry=".11" fill="#fff" opacity=".6"/>`
    + `<path d="M.82.24C.66.64.36.88.04.98C.5.94.92.6.95.12Z" fill="#fff" opacity=".3"/>`
    + (knot ? `<path d="M-.07 1.15h.14l.11.19q-.18.09-.36 0Z" fill="${FINISH[finish][2]}"/>` : "");
}
const place = (x, y, s, tilt) => `translate(${r1(x)} ${r1(y)}) rotate(${r1(tilt)}) scale(${r1(s)})`;
/** A balloon scaled into place. */
const balloon = (x, y, s, finish, tilt = 0, { knot = true, round = false } = {}) =>
  `<g transform="${place(x, y, s, tilt)}">${shape(finish, knot, round)}</g>`;

/** A small flat confetti piece: strip, dot, triangle or curl. */
function piece(rnd, x, y, color) {
  const kind = Math.floor(rnd() * 4);
  const a = r1(between(rnd, -80, 80));
  const t = `transform="translate(${r1(x)} ${r1(y)}) rotate(${a})"`;
  if (kind === 0) return `<rect ${t} x="-2" y="-4.5" width="4" height="9" rx="1" fill="${color}"/>`;
  if (kind === 1) return `<circle ${t} r="${r1(between(rnd, 1.4, 2.8))}" fill="${color}"/>`;
  if (kind === 2) return `<path ${t} d="M0-4l3.5 6.5h-7z" fill="${color}"/>`;
  return `<path ${t} d="M-7 0q3.5-6 7 0t7 0" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round"/>`;
}
const CONFETTI = ["#F06AA0", "#5C9BE6", "#C9A24A", "#FBC7D9", "#A9CFF7", "#7A5BC0"];

const ribbon = (x, y, len, sway, color) =>
  `<path d="M${r1(x)} ${r1(y)}c${r1(sway)} ${r1(len * .25)} ${r1(-sway)} ${r1(len * .5)} 0 ${r1(len * .72)}s${r1(sway * .7)} ${r1(len * .2)} ${r1(-sway * .2)} ${r1(len * .28)}" fill="none" stroke="${color}" stroke-width="1.1" stroke-linecap="round"/>`;

const files = {};
const svg = (name, w, h, body) => {
  files[name] = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`;
};

// ───────────── the garland: an organic arch, pink on the left, blue on the right ─────────────
// Two widths from one drawing: the phone arch and a wide one for desktop screens.
for (const [name, W, H] of [["garland", 400, 190], ["garland-wide", 1120, 214]]) {
  const rnd = rng(7);
  const k = W / 400, half = W / 2;
  const used = new Set();
  const piece = (x, y, s, finish, tilt, round) => {
    const id = `${finish}-${round ? "o" : "b"}`;
    used.add(id);
    return `<use href="#${id}" transform="${place(x, y, s, tilt)}"/>`;
  };
  // Height of the arch's lower edge: deep at the sides, shallow in the middle.
  const edge = (x) => 56 + 92 * Math.pow(Math.abs(x - half) / half, 2.4);
  const side = (x) => (x < half ? ["pink", "blush", "rose", "pink", "pearl", "blush"] : ["blue", "sky", "cobalt", "blue", "pearl", "sky"]);
  let out = "";
  const layer = (count, sMin, sMax, lift, opacity) => {
    let g = "";
    count = Math.round(count * (k > 1 ? k * .92 : 1));
    for (let i = 0; i < count; i++) {
      const x = (i / (count - 1)) * (W + 10) - 5 + between(rnd, -8, 8);
      const edgeness = Math.abs(x - half) / half;
      const s = between(rnd, sMin, sMax) * (0.72 + edgeness * 0.42);
      const y = Math.max(-6, edge(x) - s * 1.25 - lift + between(rnd, -9, 9));
      const list = side(x);
      const finish = list[Math.floor(rnd() * list.length)], tilt = between(rnd, -34, 34);
      g += piece(x, y, s, finish, tilt, rnd() > .45);
    }
    return opacity < 1 ? `<g opacity="${opacity}">${g}</g>` : g;
  };
  out += layer(17, 19, 27, 34, 1);
  out += layer(15, 17, 28, 14, 1);
  out += layer(14, 13, 25, -2, 1);
  for (let i = 0; i < Math.round(26 * (k > 1 ? k * .9 : 1)); i++) {
    const x = between(rnd, 4, W - 4);
    const y = edge(x) - between(rnd, -3, 30);
    out += piece(x, y, between(rnd, 4, 9), i % 4 === 0 ? "gold" : x < half ? "rose" : "cobalt", between(rnd, -40, 40), true);
  }
  for (const x of [28, 62, W - 62, W - 26]) out += ribbon(x, edge(x) - 6, between(rnd, 40, 62), between(rnd, 6, 10), "#C9A24A");
  for (let i = 0; i < Math.round(46 * (k > 1 ? k * .8 : 1)); i++) {
    const x = between(rnd, 6, W - 6);
    out += piece(rnd, x, edge(x) + between(rnd, 6, 44), CONFETTI[i % CONFETTI.length]);
  }
  const shapes = [...used].map((id) => `<g id="${id}">${shape(id.slice(0, -2), false, id.endsWith("o"))}</g>`).join("");
  svg(name, W, H, defs(Object.keys(FINISH), shapes) + out);
}

// ───────────── floor clusters ─────────────
for (const [name, seed, main, soft, deep] of [["cluster-l", 21, "pink", "blush", "rose"], ["cluster-r", 33, "blue", "sky", "cobalt"]]) {
  const rnd = rng(seed);
  let out = "";
  // [x, y, size, finish] painted back to front, drawn for the left corner and mirrored for the right.
  const list = [
    [30, 56, 30, soft], [74, 100, 26, "pearl"], [20, 112, 38, main], [62, 150, 33, deep], [112, 156, 28, soft],
    [16, 172, 34, soft], [98, 190, 30, main], [146, 196, 22, "pearl"], [52, 196, 36, main], [132, 176, 12, "gold"],
    [88, 128, 13, "gold"], [44, 84, 10, deep], [170, 208, 13, deep], [8, 140, 16, "gold"],
  ];
  const flip = name === "cluster-r";
  for (const [x, y, s, finish] of list) out += balloon(flip ? 200 - x : x, y, s, finish, between(rnd, -26, 26), { knot: false, round: s < 30 });
  for (let i = 0; i < 22; i++) out += piece(rnd, between(rnd, 6, 194), between(rnd, 4, 150), CONFETTI[i % CONFETTI.length]);
  svg(name, 200, 220, defs(["pearl", "gold", main, soft, deep]) + out);
}

// ───────────── the reveal balloon: pearl, washed pink and blue, a gold foil question ─────────────
{
  const rnd = rng(5);
  const extra = `<radialGradient id="wp" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FF8FBC" stop-opacity=".8"/><stop offset="1" stop-color="#FF8FBC" stop-opacity="0"/></radialGradient>`
    + `<radialGradient id="wb" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#6FB2F5" stop-opacity=".8"/><stop offset="1" stop-color="#6FB2F5" stop-opacity="0"/></radialGradient>`
    + `<linearGradient id="au" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8A6418"/><stop offset=".22" stop-color="#F3D98F"/><stop offset=".45" stop-color="#B48A34"/><stop offset=".68" stop-color="#FBE9AE"/><stop offset="1" stop-color="#8E6A22"/></linearGradient>`
    + `<clipPath id="body"><path d="${ROUND}" transform="translate(120 122) scale(104)"/></clipPath>`;
  const Q = "M88 98C88 74 102 62 121 62C141 62 155 75 155 94C155 108 147 116 138 123C129 130 124 135 124 150";
  let out = `<ellipse cx="120" cy="122" rx="116" ry="118" fill="#fff" opacity=".35"/>`
    + balloon(120, 122, 104, "pearl", 0, { knot: false, round: true })
    + `<g clip-path="url(#body)"><ellipse cx="46" cy="164" rx="112" ry="112" fill="url(#wp)"/><ellipse cx="206" cy="92" rx="112" ry="112" fill="url(#wb)"/></g>`
    + `<ellipse cx="72" cy="66" rx="19" ry="36" transform="rotate(40 72 66)" fill="url(#gl)"/><circle cx="51" cy="108" r="5" fill="#fff" opacity=".75"/>`
    + `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${Q}" stroke="#5A3A6E" stroke-opacity=".22" stroke-width="24" transform="translate(3 5)"/><circle cx="127" cy="182" r="14.5" fill="#5A3A6E" opacity=".2"/>`
    + `<path d="${Q}" stroke="url(#au)" stroke-width="23"/><circle cx="124" cy="177" r="13.5" fill="url(#au)"/>`
    + `<path d="M91 88C96 73 107 68 119 68" stroke="#FFF9E0" stroke-opacity=".85" stroke-width="4"/><circle cx="120" cy="172" r="3" fill="#FFF9E0" opacity=".85"/></g>`
    + `<path d="M112 233h16l10 18q-18 9-36 0z" fill="url(#gold)"/>`;
  out += ribbon(120, 252, 62, 13, "#B48A34") + ribbon(116, 251, 48, -11, "#F06AA0") + ribbon(124, 251, 52, 11, "#5C9BE6");
  // a few specks of foil on the skin
  for (let i = 0; i < 34; i++) {
    const a = between(rnd, 0, 6.283), d = between(rnd, 62, 96);
    out += `<circle cx="${r1(120 + Math.cos(a) * d)}" cy="${r1(122 + Math.sin(a) * d)}" r="${r1(between(rnd, .6, 1.9))}" fill="#C9A24A" opacity="${r1(between(rnd, .4, .9))}"/>`;
  }
  svg("reveal", 240, 316, defs(["pearl", "gold"], extra) + out);
}

// ───────────── confetti burst behind the reveal balloon, pink left and blue right ─────────────
{
  const rnd = rng(11);
  let out = "";
  for (let i = 0; i < 170; i++) {
    const a = (i / 170) * 6.283 + between(rnd, -.05, .05);
    const d = between(rnd, 126, 196);
    const x = 200 + Math.cos(a) * d, y = 200 + Math.sin(a) * d * .86;
    const set = x < 200 ? ["#F06AA0", "#FBA9C9", "#C9A24A"] : ["#5C9BE6", "#97C4F5", "#C9A24A"];
    out += piece(rnd, x, y, set[i % 3]);
  }
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * 6.283 + .1;
    const from = between(rnd, 134, 150), to = from + between(rnd, 14, 34);
    out += `<path d="M${r1(200 + Math.cos(a) * from)} ${r1(200 + Math.sin(a) * from * .86)}L${r1(200 + Math.cos(a) * to)} ${r1(200 + Math.sin(a) * to * .86)}" stroke="${Math.cos(a) < 0 ? "#F48DB8" : "#7DB6EF"}" stroke-width="1.4" stroke-linecap="round" opacity=".6"/>`;
  }
  svg("burst", 400, 400, out);
}

// ───────────── single balloons with strings (message, countdown, closing) ─────────────
for (const finish of ["pink", "blue", "gold", "pearl"]) {
  svg(`one-${finish}`, 100, 150, defs([finish]) + ribbon(50, 112, 38, 5, "#A99BB8") + balloon(50, 55, 44, finish));
}

// A pink and a blue balloon tied with one bow.
{
  let out = `<path d="M66 118Q92 172 100 196M134 112Q108 170 100 196" fill="none" stroke="#B48A34" stroke-width="1.2"/>`;
  out += balloon(64, 62, 46, "pink", -12) + balloon(137, 56, 46, "blue", 12);
  out += `<path d="M100 196c-24-18-32 6-3 3c-24 18 2 26 3 1c4 26 28 14 4-2c28 6 22-20-4-2Z" fill="#D9B45C"/><circle cx="100" cy="197" r="4" fill="#8E6A22"/>`;
  out += ribbon(98, 200, 30, -7, "#B48A34") + ribbon(102, 200, 32, 7, "#B48A34");
  svg("pair", 200, 236, defs(["pink", "blue"]) + out);
}

// ───────────── curling ribbon divider ─────────────
{
  const rnd = rng(17);
  let out = `<path d="M24 26c22-24 40 20 64 0s34 20 62 0c10-8 18-6 24 0" fill="none" stroke="#F06AA0" stroke-width="2.4" stroke-linecap="round"/>`
    + `<path d="M186 26c6-6 14-8 24 0c28 20 40-20 62 0s42 24 64 0" fill="none" stroke="#5C9BE6" stroke-width="2.4" stroke-linecap="round"/>`;
  for (let i = 0; i < 24; i++) out += piece(rnd, between(rnd, 20, 340), between(rnd, 4, 48), CONFETTI[i % CONFETTI.length]);
  out += `<defs><radialGradient id="g" cx=".37" cy=".3" r=".8"><stop offset="0" stop-color="#FFF3C9"/><stop offset=".5" stop-color="#D9B45C"/><stop offset="1" stop-color="#8E6A22"/></radialGradient></defs><circle cx="180" cy="26" r="9" fill="url(#g)"/><circle cx="177" cy="23" r="2.4" fill="#fff" opacity=".8"/>`;
  svg("curl", 360, 52, out);
}

// ───────────── confetti tile and paper grain ─────────────
{
  const rnd = rng(29);
  let out = "";
  for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) out += piece(rnd, x * 60 + between(rnd, 10, 50), y * 60 + between(rnd, 10, 50), CONFETTI[(x + y * 2) % CONFETTI.length]);
  svg("scatter", 300, 300, out);
}
svg("paper", 220, 220, `<filter id="n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .36 0 0 0 0 .26 0 0 0 0 .42 0 0 0 .07 0"/></filter><rect width="220" height="220" filter="url(#n)"/>`);

let total = 0;
for (const [name, content] of Object.entries(files)) {
  writeFileSync(`${OUT}${name}.svg`, content);
  total += content.length;
  console.log(name.padEnd(12), (content.length / 1024).toFixed(1), "KB");
}
console.log("total", (total / 1024).toFixed(1), "KB");
