// Archa «New Year by the fir» — original illustration generator (spec §10.16).
// Fir branches, glass baubles, gold garland lights, pine cones, rowan berries and gifts,
// all drawn from scratch with simple geometry and seeded variation. Nothing is traced or copied.
// Run:  node docs/design/templates-v2/generate-archa-art.mjs
// Output: public/templates/archa/*.svg

import { mkdirSync, writeFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";

const OUT = fileURLToPath(new URL("../../../public/templates/archa/", import.meta.url));
mkdirSync(OUT, { recursive: true });

const r = (n) => { const v = Math.round(n); return v === 0 ? 0 : v; };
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
const circle = (x, y, rad, attr) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(rad)}" ${attr}/>`;

const grad = (id, stops, attrs = `cx=".36" cy=".32" r=".75"`, type = "radialGradient") =>
  `<${type} id="${id}" ${attrs}>${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? "" : ` stop-opacity="${a}"`}/>`).join("")}</${type}>`;
const DEFS = [
  grad("red", [[0, "#FF8A7A"], [0.35, "#C4272E"], [1, "#5C0A12"]]),
  grad("gold", [[0, "#FFF6D2"], [0.42, "#E2AE48"], [1, "#7A5014"]]),
  grad("jade", [[0, "#9BE0C0"], [0.4, "#1F7A5A"], [1, "#07301F"]]),
  grad("pearl", [[0, "#FFFFFF"], [0.45, "#EBDFC6"], [1, "#9C8A6C"]]),
  grad("au", [[0, "#8A5E1C"], [0.3, "#F8E2A0"], [0.55, "#B9852E"], [0.8, "#FBEDB8"], [1, "#8A5E1C"]], `x1="0" y1="0" x2="1" y2="1"`, "linearGradient"),
  grad("glow", [[0, "#FFF3C4", 0.95], [0.25, "#FFC85C", 0.5], [1, "#FF9E2C", 0]], `cx=".5" cy=".5" r=".5"`),
].join("");

const file = (name, viewBox, body) => {
  const used = DEFS.split(/(?=<radialGradient|<linearGradient)/).filter((d) => body.includes(`url(#${/id="(\w+)"/.exec(d)[1]})`)).join("");
  writeFileSync(OUT + name, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"><defs>${used}</defs>${body}</svg>`);
  made.push(name);
};
const made = [];

/**
 * A fir branch along a quadratic curve: a brown twig with needles in three greens, drawn as
 * three compact paths. Needles lean towards the tip and shorten there.
 */
function branch(rnd, [x0, y0], [cx, cy], [x1, y1], { len = 20, step = 2.4, width = 1.1, frost = 0.12 } = {}) {
  const at = (t) => { const u = 1 - t; return [u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1]; };
  const total = Math.hypot(cx - x0, cy - y0) + Math.hypot(x1 - cx, y1 - cy);
  const n = Math.max(4, Math.round(total / step));
  const layers = ["", "", "", ""];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const [x, y] = at(t);
    const [ax, ay] = at(Math.min(1, t + 0.02));
    const [bx, by] = at(Math.max(0, t - 0.02));
    const dir = Math.atan2(ay - by, ax - bx);
    const l = len * (1 - 0.45 * t * t) * (0.75 + rnd() * 0.45);
    for (const side of [-1, 1]) {
      const a = dir + side * (0.5 + rnd() * 0.55);
      const dx = Math.cos(a) * l, dy = Math.sin(a) * l + l * 0.08;
      const pick = rnd() < frost ? 3 : Math.floor(rnd() * 3);
      layers[pick] += `M${r(x)} ${r(y)}q${r(dx * 0.55)} ${r(dy * 0.45)} ${r(dx)} ${r(dy)}`;
    }
  }
  const colors = ["#0E3D27", "#1C5B38", "#2F7A4A", "#8DB89A"];
  return `<path d="M${r(x0)} ${r(y0)}Q${r(cx)} ${r(cy)} ${r(x1)} ${r(y1)}" fill="none" stroke="#4A2F1B" stroke-width="3" stroke-linecap="round"/>`
    + layers.map((d, i) => `<path d="${d}" fill="none" stroke="${colors[i]}" stroke-width="${i === 3 ? width * 0.7 : width}" stroke-linecap="round"/>`).join("");
}

/** A glass bauble with its gold cap, ring, reflections and an engraved band. */
function bauble(x, y, R, tone, deco = 0, thread = null) {
  let s = "";
  if (thread !== null) s += `<path d="M${r(x)} ${r(thread)}V${r(y - R - 5)}" stroke="#D9B45E" stroke-width=".8" fill="none"/>`;
  s += circle(x + R * 0.12, y + R * 0.18, R, `fill="#000" opacity=".22"`);
  s += circle(x, y, R, `fill="url(#${tone})"`);
  const band = tone === "gold" ? "#8A5E1C" : "#F6DC95";
  if (deco === 1) {
    let z = `M${r1(x - R * 0.96)} ${r1(y)}`;
    for (let i = 1; i <= 8; i++) z += `L${r1(x - R * 0.96 + i * R * 0.24)} ${r1(y + (i % 2 ? -R * 0.18 : 0) + Math.sin((i / 8) * Math.PI) * R * 0.16)}`;
    s += `<path d="${z}" fill="none" stroke="${band}" stroke-width="${r1(R * 0.08)}" stroke-linejoin="round"/>`;
    for (let i = 1; i < 6; i++) s += circle(x - R + i * R * 0.33, y + R * 0.34 + Math.sin((i / 6) * Math.PI) * R * 0.16, R * 0.055, `fill="${band}"`);
  } else if (deco === 2) {
    for (const o of [-0.2, 0.28]) s += `<path d="M${r1(x - R * 0.94)} ${r1(y + R * o)}Q${r1(x)} ${r1(y + R * (o + 0.34))} ${r1(x + R * 0.94)} ${r1(y + R * o)}" fill="none" stroke="${band}" stroke-width="${r1(R * 0.07)}"/>`;
  } else if (deco === 3) {
    const star = (sx, sy, k) => `M${r1(sx)} ${r1(sy - k)}Q${r1(sx)} ${r1(sy)} ${r1(sx + k)} ${r1(sy)}Q${r1(sx)} ${r1(sy)} ${r1(sx)} ${r1(sy + k)}Q${r1(sx)} ${r1(sy)} ${r1(sx - k)} ${r1(sy)}Q${r1(sx)} ${r1(sy)} ${r1(sx)} ${r1(sy - k)}Z`;
    s += `<path d="${star(x, y + R * 0.15, R * 0.42)}${star(x - R * 0.56, y + R * 0.3, R * 0.2)}${star(x + R * 0.55, y - R * 0.12, R * 0.22)}" fill="${band}"/>`;
  }
  s += `<ellipse cx="${r1(x - R * 0.36)}" cy="${r1(y - R * 0.42)}" rx="${r1(R * 0.24)}" ry="${r1(R * 0.14)}" transform="rotate(-35 ${r1(x - R * 0.36)} ${r1(y - R * 0.42)})" fill="#fff" opacity=".75"/>`;
  s += `<path d="M${r1(x + R * 0.82)} ${r1(y + R * 0.2)}Q${r1(x + R * 0.62)} ${r1(y + R * 0.72)} ${r1(x + R * 0.08)} ${r1(y + R * 0.86)}" fill="none" stroke="#fff" stroke-width="${r1(R * 0.07)}" opacity=".32" stroke-linecap="round"/>`;
  const cw = R * 0.42;
  s += `<rect x="${r1(x - cw / 2)}" y="${r1(y - R - R * 0.2)}" width="${r1(cw)}" height="${r1(R * 0.28)}" rx="1.5" fill="url(#au)"/>`;
  s += `<circle cx="${r1(x)}" cy="${r1(y - R - R * 0.3)}" r="${r1(R * 0.14)}" fill="none" stroke="url(#au)" stroke-width="1.4"/>`;
  return s;
}

/** A pine cone: rows of rounded scales with a light edge. */
function cone(x, y, R, angle) {
  let s = `<g transform="translate(${r(x)} ${r(y)}) rotate(${r(angle)})">`;
  s += `<ellipse cx="0" cy="${r(R * 0.9)}" rx="${r(R * 0.72)}" ry="${r(R * 1.15)}" fill="#4B2A14"/>`;
  [2, 3, 4, 4, 3, 2].forEach((n, row) => {
    for (let i = 0; i < n; i++) {
      const sx = (i - (n - 1) / 2) * R * 0.36, sy = row * R * 0.36 + Math.abs(i - (n - 1) / 2) * R * 0.06;
      s += `<path d="M${r1(sx - R * 0.24)} ${r1(sy)}q${r1(R * 0.24)} ${r1(R * 0.46)} ${r1(R * 0.48)} 0q${r1(-R * 0.24)} ${r1(-R * 0.18)} ${r1(-R * 0.48)} 0z" fill="#86532A" stroke="#D2A36A" stroke-width=".6"/>`;
    }
  });
  return s + `</g>`;
}

function berries(rnd, x, y, n = 7) {
  let s = "";
  for (let i = 0; i < n; i++) {
    const bx = x + (rnd() - 0.5) * 22, by = y + (rnd() - 0.5) * 16;
    s += `<path d="M${r(x)} ${r(y - 6)}L${r(bx)} ${r(by)}" stroke="#5A3A1E" stroke-width=".8"/>` + circle(bx, by, 3.6 + rnd(), `fill="url(#red)"`) + circle(bx - 1.2, by - 1.3, 1, `fill="#FFD0C4"`);
  }
  return s;
}

/** A gold wire with bulbs; returns the drawing and the bulb positions for the glow layer. */
function lights(points, seed) {
  const rnd = rng(seed);
  let wire = "", bulbs = "";
  const at = [];
  points.forEach(([[x0, y0], [cx, cy], [x1, y1]], k) => {
    wire += `M${r(x0)} ${r(y0)}Q${r(cx)} ${r(cy)} ${r(x1)} ${r(y1)}`;
    const n = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / 30));
    for (let i = k ? 1 : 0; i <= n; i++) {
      const t = i / n, u = 1 - t;
      const x = u * u * x0 + 2 * u * t * cx + t * t * x1, y = u * u * y0 + 2 * u * t * cy + t * t * y1 + 3 + rnd() * 3;
      at.push([x, y]);
      bulbs += `<rect x="${r1(x - 1.8)}" y="${r1(y - 5)}" width="3.6" height="3.4" fill="#8A6A2A"/><ellipse cx="${r1(x)}" cy="${r1(y + 1.6)}" rx="2.8" ry="3.8" fill="#FFE7A3"/>` + circle(x, y + 1.6, 1.5, `fill="#FFFDF0"`);
    }
  });
  return { art: `<path d="${wire}" fill="none" stroke="#B98F3E" stroke-width="1"/>${bulbs}`, at };
}
const glows = (name, viewBox, at, odd, size = 15) => file(name, viewBox, at.filter((_, i) => i % 2 === odd).map(([x, y]) => circle(x, y + 1.6, size, `fill="url(#glow)"`)).join(""));

// ───────────── the hanging swag (400×270, tiles horizontally) ─────────────
{
  const rnd = rng(11);
  const curve = (x) => 14 + 46 * Math.cos((Math.PI * x) / 400) ** 2;
  let fir = "";
  // Each sprig is drawn again one period left and right, so the tile joins without a seam.
  const sprigs = [];
  for (let x = 6; x < 400; x += 17) {
    const y = curve(x) - 8;
    const lean = (x < 200 ? -1 : 1) * (8 + rnd() * 20);
    sprigs.push([[x, y - 6], [x + lean * 0.4, y + 24], [x + lean, y + 34 + rnd() * 24], 16]);
    sprigs.push([[x + 6, y - 2], [x - lean, y - 2], [x - lean * 2.2, y + 8 + rnd() * 12], 14]);
  }
  sprigs.forEach(([a, b, c, len], i) => {
    for (const dx of [-400, 0, 400]) {
      const xs = [a[0] + dx, b[0] + dx, c[0] + dx];
      if (Math.max(...xs) + len < 0 || Math.min(...xs) - len > 400) continue;
      fir += branch(rng(500 + i), [xs[0], a[1]], [xs[1], b[1]], [xs[2], c[1]], { len, step: 7.6, width: 1.7 });
    }
  });
  const string = lights([[[0, 70], [50, 100], [104, 62]], [[104, 62], [150, 30], [200, 46]], [[200, 46], [250, 30], [296, 62]], [[296, 62], [350, 100], [400, 70]]], 3);
  let deco = "";
  deco += bauble(40, 176, 25, "red", 1, 70) + bauble(82, 130, 15, "gold", 2, 60) + bauble(14, 122, 11, "pearl", 0, 72);
  deco += bauble(360, 160, 23, "jade", 3, 70) + bauble(320, 198, 17, "gold", 1, 66) + bauble(388, 116, 11, "red", 0, 72);
  deco += bauble(142, 80, 10, "red", 2, 36) + bauble(262, 92, 12, "pearl", 3, 36);
  deco += cone(112, 66, 10, 14) + cone(290, 64, 9, -18) + berries(rnd, 58, 82) + berries(rnd, 342, 84) + berries(rnd, 200, 52, 5);
  file("swag.svg", "0 0 400 270", fir + string.art + deco);
  glows("glow-a.svg", "0 0 400 270", string.at, 0);
  glows("glow-b.svg", "0 0 400 270", string.at, 1);
}

// ───────────── the arrangement below (400×210): boughs, gifts, cones ─────────────
{
  const rnd = rng(23);
  let back = "", front = "";
  for (let i = 0; i < 13; i++) {
    const x = 16 + i * 31 + rnd() * 8, lift = 40 + 62 * Math.abs(i - 6) / 6 + rnd() * 22;
    back += branch(rnd, [200 + (x - 200) * 0.35, 224], [x, 180], [x + (x - 200) * 0.18, 210 - lift], { len: 19, step: 8.4, width: 1.6 });
  }
  for (const [a, b, c] of [
    [[190, 204], [112, 150], [-12, 126]], [[190, 208], [100, 190], [-10, 184]], [[210, 204], [290, 148], [412, 122]], [[210, 208], [300, 192], [410, 182]],
    [[200, 214], [150, 176], [86, 172]], [[200, 214], [256, 176], [318, 170]], [[60, 224], [70, 196], [110, 184]], [[340, 224], [330, 196], [288, 186]],
  ]) front += branch(rnd, a, b, c, { len: 21, step: 5.6, width: 1.5, frost: 0.16 });

  const gift = (x, y, w, h, body, shade) => `<g><rect x="${x + 3}" y="${y + 4}" width="${w}" height="${h}" rx="3" fill="#000" opacity=".28"/>`
    + `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${body}"/><rect x="${x - 3}" y="${y - 3}" width="${w + 6}" height="12" rx="2.5" fill="${shade}"/>`
    + Array.from({ length: 12 }, (_, i) => circle(x + 6 + (i % 4) * (w - 12) / 3 + (Math.floor(i / 4) % 2) * 4, y + 17 + Math.floor(i / 4) * (h - 22) / 3, 1.3, `fill="#F6DC95" opacity=".7"`)).join("")
    + `<rect x="${x + w / 2 - 4}" y="${y - 3}" width="8" height="${h + 3}" fill="url(#au)"/>`
    + `<path d="M${x + w / 2} ${y - 3}c-10 -18 -28 -10 -16 -2 6 3 12 3 16 2c4 1 10 1 16 -2 12 -8 -6 -16 -16 2z" fill="url(#au)" stroke="#8A5E1C" stroke-width=".8"/>`
    + `<path d="M${x + w / 2} ${y - 2}l-9 16 6 -2 2 5z M${x + w / 2} ${y - 2}l10 15 -6 -1 -2 5z" fill="#C79536"/></g>`;

  const string = lights([[[0, 140], [50, 180], [118, 170]], [[118, 170], [160, 200], [200, 196]], [[200, 196], [250, 200], [282, 168]], [[282, 168], [350, 182], [400, 136]]], 8);
  let deco = gift(150, 156, 62, 50, "#A51E28", "#BE2B34") + gift(218, 172, 46, 36, "#E9DCBE", "#F6EDD8");
  deco += bauble(98, 164, 24, "gold", 3) + bauble(132, 190, 15, "red", 2) + bauble(304, 166, 23, "red", 1) + bauble(278, 196, 14, "jade", 0);
  deco += bauble(44, 186, 14, "pearl", 2) + bauble(360, 186, 16, "gold", 2);
  deco += cone(68, 148, 13, -28) + cone(336, 140, 13, 30) + cone(196, 118, 9, 8) + berries(rnd, 118, 144, 8) + berries(rnd, 286, 138, 8) + berries(rnd, 20, 164, 6) + berries(rnd, 384, 158, 6);
  // A soft snow drift closes the arrangement.
  const drift = `<path d="M0 210V204Q50 192 100 203Q150 212 205 202Q262 192 310 204Q356 213 400 199V210Z" fill="#F4ECDA" opacity=".93"/>`;
  file("hearth.svg", "0 0 400 210", back + front + string.art + deco + drift);
  glows("hearth-glow.svg", "0 0 400 210", string.at, 0, 14);
}

// ───────────── corner bough (240×240, grows from the top left) ─────────────
{
  const rnd = rng(31);
  let s = "";
  for (const [a, b, c] of [
    [[-8, 10], [90, 24], [214, 60]], [[-8, 0], [44, 80], [76, 208]], [[-6, 6], [80, 80], [150, 140]],
    [[30, 14], [100, 4], [160, 14]], [[10, 40], [18, 100], [14, 152]], [[60, 36], [110, 62], [134, 100]],
  ]) s += branch(rnd, a, b, c, { len: 24, step: 4.8, width: 1.4 });
  s += cone(62, 40, 12, -48) + cone(98, 62, 10, -26) + berries(rnd, 46, 60, 8) + berries(rnd, 112, 34, 6) + berries(rnd, 58, 118, 5);
  file("corner.svg", "0 0 240 240", s);
}

// ───────────── wreath (240×240) for the monogram ─────────────
{
  const rnd = rng(41);
  let s = "";
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    const p = (q, d) => [120 + q * Math.cos(a + d), 120 + q * Math.sin(a + d)];
    s += branch(rnd, p(86, 0), p(96 + rnd() * 6, 0.3), p(84 + rnd() * 18, 0.62), { len: 17, step: 6.6, width: 1.5 });
  }
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 - 1.2, x = 120 + 90 * Math.cos(a), y = 120 + 90 * Math.sin(a);
    s += i % 3 === 0 ? bauble(x, y, 10, ["red", "gold", "pearl"][(i / 3) % 3], 2) : berries(rnd, x, y, 4);
  }
  // Red bow at the foot.
  s += `<path d="M120 208C92 184 70 198 82 214C92 224 108 216 120 208C132 216 148 224 158 214C170 198 148 184 120 208Z" fill="url(#red)" stroke="#F6DC95" stroke-width="1"/>`
    + `<path d="M116 210L96 238L108 234L112 240L122 212ZM124 210L144 238L132 234L128 240L118 212Z" fill="#A51E28"/>` + circle(120, 209, 6, `fill="url(#au)"`);
  file("wreath.svg", "0 0 240 240", s);
}

// ───────────── sprig divider (300×70) ─────────────
{
  const rnd = rng(51);
  let s = branch(rnd, [150, 34], [96, 20], [28, 40], { len: 15, step: 3.4 }) + branch(rnd, [150, 34], [204, 20], [272, 40], { len: 15, step: 3.4 });
  s += bauble(150, 42, 13, "red", 3, 22) + cone(130, 30, 7, 60) + cone(170, 30, 7, -60) + berries(rnd, 150, 24, 4);
  file("sprig.svg", "0 0 300 70", s);
}

// ───────────── single bauble (100×112) for the intro button and marks ─────────────
file("bauble.svg", "0 0 100 112", bauble(50, 62, 44, "red", 0)
  + `<path d="M12 40Q50 56 88 40M12 84Q50 100 88 84" fill="none" stroke="#F6DC95" stroke-width="2"/>`
  + Array.from({ length: 9 }, (_, i) => circle(16 + i * 8.5, 90 + Math.sin((i / 8) * Math.PI) * 7, 1.4, `fill="#F6DC95"`)).join(""));

// ───────────── falling snow and gold flecks (tile 240×240) ─────────────
{
  const rnd = rng(61);
  let s = "";
  for (let i = 0; i < 46; i++) s += circle(6 + rnd() * 228, 6 + rnd() * 228, 0.5 + rnd() * rnd() * 2, `fill="${i % 3 ? "#FFF8E6" : "#F0C46A"}" opacity="${r1(0.18 + rnd() * 0.4)}"`);
  file("snow.svg", "0 0 240 240", s);
}

let total = 0;
for (const name of made) { const size = statSync(OUT + name).size; total += size; console.log(name, (size / 1024).toFixed(1)); }
console.log("total KB", (total / 1024).toFixed(1));
