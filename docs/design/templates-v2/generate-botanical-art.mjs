// Botanical v2 — original illustration generator (TASK-ASTRON-TEMPLATES-001, "v2 art direction").
//
// Every shape here is drawn from scratch with simple geometry (bezier leaves, petal rings,
// seeded variation). Nothing is traced or copied from existing artwork.
// Run:  node docs/design/templates-v2/generate-botanical-art.mjs
// Output: public/templates/botanical/*.svg (committed; the app serves the files as static assets).

import { mkdirSync, writeFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";

const OUT = fileURLToPath(new URL("../../../public/templates/botanical/", import.meta.url));
mkdirSync(OUT, { recursive: true });

// ───────────── tiny helpers ─────────────
// Precision: whole units for the large clusters (shown at ≤ 1.2× their viewBox), tenths for small art.
let PREC = 10;
const r1 = (n) => Math.round(n * PREC) / PREC;
const P = (x, y) => `${r1(x)} ${r1(y)}`;
const rad = (d) => (d * Math.PI) / 180;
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
const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];

// ───────────── palette (watercolour garden) ─────────────
const C = {
  leafDeep: "#4A6649", leaf: "#6C8A66", leafLight: "#9DB394", leafPale: "#CCD8C3",
  euca: "#7C9D96", eucaLight: "#B6CCC4", eucaDeep: "#557A73",
  olive: "#8E9A6A", oliveLight: "#C3C9A0",
  gold: "#B8945A", goldLight: "#DCC08C",
};
// [deep centre, mid, light edge]
const FLOWER = {
  blush: ["#B4655F", "#E3A79C", "#F8E2DA"],
  rose: ["#94464A", "#CF8580", "#F1C9BF"],
  cream: ["#C08F5E", "#EFD8BC", "#FDF5EA"],
  peach: ["#C2765A", "#EDB79B", "#FCE8DC"],
  white: ["#C9B9A6", "#F4EEE6", "#FFFFFF"],
};

// Shared <style> and gradients for every illustration file.
const STYLE = `<style>.lf{stroke:#3C5639;stroke-opacity:.32;stroke-width:.7}.vn{fill:none;stroke:#F1F5EC;stroke-opacity:.5;stroke-width:.6;stroke-linecap:round}.vd{fill:none;stroke:#3C5639;stroke-opacity:.25;stroke-width:.5;stroke-linecap:round}.st{fill:none;stroke-linecap:round}.pe{stroke-width:.6;stroke-opacity:.45}.hl{fill:none;stroke:#fff;stroke-opacity:.55;stroke-width:.8;stroke-linecap:round}</style>`;

function leafGradients() {
  const lin = (id, a, b, angle = 35) =>
    `<linearGradient id="${id}" gradientTransform="rotate(${angle} .5 .5)"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  return [
    lin("l1", C.leafDeep, C.leaf),
    lin("l2", C.leaf, C.leafLight),
    lin("l3", C.eucaDeep, C.eucaLight),
    lin("l4", C.leafLight, C.leafPale),
    lin("l5", C.olive, C.oliveLight),
    lin("l6", C.euca, C.leafPale, 120),
    `<radialGradient id="bry"><stop offset="0" stop-color="#E9DDBF"/><stop offset=".55" stop-color="${C.gold}"/><stop offset="1" stop-color="#8C6C3B"/></radialGradient>`,
    `<radialGradient id="bre"><stop offset="0" stop-color="#D8E2D2"/><stop offset=".6" stop-color="#8FA79B"/><stop offset="1" stop-color="#5F7D72"/></radialGradient>`,
  ].join("");
}

// Watercolour edge: a light turbulence displacement softens the vector edges.
const WC = (id = "wc", scale = 2.6, seed = 4) =>
  `<filter id="${id}" x="-4%" y="-4%" width="108%" height="108%"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="${seed}"/><feDisplacementMap in="SourceGraphic" scale="${scale}"/></filter>`;
const BLUR = (id, sd) => `<filter id="${id}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${sd}"/></filter>`;

// ───────────── leaves and stems ─────────────
/** An almond leaf from (x,y) pointing at `ang`; `k` makes it asymmetric, `curl` bends the tip. */
function leaf(x, y, ang, L, W, { k = 0, grad = "l1", op = 1, veins = true, curl = 0 } = {}) {
  const dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx;
  const p = (a, b) => P(x + dx * a + nx * b, y + dy * a + ny * b);
  const d = `M${p(0, 0)}C${p(L * 0.22, W * (1 + k))} ${p(L * 0.66, W * (0.95 + k) + curl * 0.6)} ${p(L, curl)}C${p(L * 0.7, -W * (0.82 - k) + curl * 0.5)} ${p(L * 0.24, -W * (1 - k))} ${p(0, 0)}Z`;
  let s = `<path class="lf" d="${d}" fill="url(#${grad})"${op < 1 ? ` opacity="${r1(op * 10) / 10}"` : ""}/>`;
  if (veins && L > 18) {
    s += `<path class="vn" d="M${p(L * 0.04, 0)}Q${p(L * 0.5, W * 0.1 + curl * 0.3)} ${p(L * 0.9, curl * 0.9)}`;
    if (L > 34) for (const t of [0.3, 0.5, 0.68]) s += `M${p(L * t, curl * t * 0.4)}L${p(L * (t + 0.15), W * 0.58)}M${p(L * t, curl * t * 0.4)}L${p(L * (t + 0.15), -W * 0.5)}`;
    s += `"/>`;
  }
  return s;
}

/** A rounded eucalyptus leaf attached at (x,y). */
function euca(x, y, ang, r, grad = "l3") {
  const dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx;
  const p = (a, b) => P(x + dx * a + nx * b, y + dy * a + ny * b);
  const d = `M${p(0, 0)}C${p(r * 0.1, r * 0.9)} ${p(r * 1.9, r * 0.95)} ${p(r * 2, 0)}C${p(r * 1.9, -r * 0.85)} ${p(r * 0.1, -r * 0.8)} ${p(0, 0)}Z`;
  return `<path class="lf" d="${d}" fill="url(#${grad})"/><path class="vn" d="M${p(r * 0.1, 0)}Q${p(r, r * 0.08)} ${p(r * 1.7, 0)}"/>`;
}

/** A curved stem with leaves along it. type: leaf | euca | fern | willow | olive. */
function spray(rnd, o) {
  const { x, y, ang, len, bend = 0.18, type = "leaf", n = 9, size = 34, grads = ["l1", "l2"], stem = C.leafDeep, width = 1.6, op = 1, veins = true } = o;
  const a = rad(ang);
  const dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx;
  const S = [x, y], E = [x + dx * len, y + dy * len], K = [x + dx * len * 0.5 + nx * len * bend, y + dy * len * 0.5 + ny * len * bend];
  const B = (t) => [(1 - t) ** 2 * S[0] + 2 * (1 - t) * t * K[0] + t * t * E[0], (1 - t) ** 2 * S[1] + 2 * (1 - t) * t * K[1] + t * t * E[1]];
  const T = (t) => Math.atan2(2 * (1 - t) * (K[1] - S[1]) + 2 * t * (E[1] - K[1]), 2 * (1 - t) * (K[0] - S[0]) + 2 * t * (E[0] - K[0]));
  let s = `<g${op < 1 ? ` opacity="${op}"` : ""}>`;
  s += `<path class="st" d="M${P(...S)}Q${P(...K)} ${P(...E)}" stroke="${stem}" stroke-width="${width}"/>`;
  const leaves = [];
  for (let i = 0; i < n; i++) {
    const t = 0.1 + (i / n) * 0.86;
    const [bx, by] = B(t), ta = T(t);
    const scale = (1 - t * 0.42) * between(rnd, 0.85, 1.12);
    const g = pick(rnd, grads);
    if (type === "euca") {
      const r = size * 0.42 * scale;
      leaves.push(euca(bx, by, ta + rad(between(rnd, 48, 70)), r, g), euca(bx, by, ta - rad(between(rnd, 48, 70)), r * between(rnd, 0.85, 1), g));
    } else if (type === "fern") {
      const L = size * scale;
      leaves.push(leaf(bx, by, ta + rad(62), L, L * 0.2, { grad: g, veins: false }), leaf(bx, by, ta - rad(62), L * 0.95, L * 0.2, { grad: g, veins: false }));
    } else {
      const side = i % 2 ? 1 : -1;
      const L = size * scale * (type === "willow" ? 1.5 : 1);
      const W = L * (type === "willow" ? 0.16 : type === "olive" ? 0.2 : 0.32);
      leaves.push(leaf(bx, by, ta + side * rad(between(rnd, 32, 52)), L, W, { grad: g, veins, k: between(rnd, -0.12, 0.12), curl: side * between(rnd, 0, L * 0.08) }));
    }
  }
  const [ex, ey] = E, te = T(1);
  if (type === "euca") leaves.push(euca(ex, ey, te, size * 0.3, grads[0]));
  else leaves.push(leaf(ex, ey, te, size * 0.7, size * 0.7 * (type === "willow" ? 0.16 : 0.28), { grad: grads[0] }));
  s += leaves.join("") + "</g>";
  return s;
}

// ───────────── flowers ─────────────
let gradSeq = 0;
function petal(cx, cy, th, r0, r, hw, ruffle = false) {
  const p = (rr, a) => P(cx + rr * Math.cos(a), cy + rr * Math.sin(a));
  if (ruffle) {
    return `M${p(r0, th - hw * 0.35)}C${p(r * 0.72, th - hw * 1.15)} ${p(r * 1.03, th - hw * 0.8)} ${p(r * 0.99, th - hw * 0.28)}Q${p(r * 0.9, th)} ${p(r * 0.99, th + hw * 0.28)}C${p(r * 1.03, th + hw * 0.8)} ${p(r * 0.72, th + hw * 1.15)} ${p(r0, th + hw * 0.35)}Z`;
  }
  return `M${p(r0, th - hw * 0.35)}C${p(r * 0.72, th - hw * 1.15)} ${p(r * 1.03, th - hw * 0.78)} ${p(r, th)}C${p(r * 1.03, th + hw * 0.78)} ${p(r * 0.72, th + hw * 1.15)} ${p(r0, th + hw * 0.35)}Z`;
}

/** A layered garden rose / peony: 4 petal rings, a cupped heart and a swirl. */
function rose(rnd, cx, cy, R, pal, { ruffle = false, rot = 0, defs }) {
  const id = `f${++gradSeq}`;
  const [deep, mid, light] = FLOWER[pal];
  defs.push(`<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(R)}"><stop offset="0" stop-color="${deep}"/><stop offset=".42" stop-color="${mid}"/><stop offset=".86" stop-color="${light}"/><stop offset="1" stop-color="${light}"/></radialGradient>`);
  let s = `<g>`;
  // a soft shadow under the bloom
  s += `<circle cx="${r1(cx + R * 0.05)}" cy="${r1(cy + R * 0.08)}" r="${r1(R * 0.9)}" fill="${deep}" opacity=".09"/>`;
  const rings = [
    { n: 7, r0: 0.3, r: 1, hw: 0.56 },
    { n: 6, r0: 0.22, r: 0.82, hw: 0.6 },
    { n: 5, r0: 0.16, r: 0.64, hw: 0.66 },
    { n: 5, r0: 0.1, r: 0.46, hw: 0.7 },
  ];
  let petals = "", rims = "";
  rings.forEach((ring, ri) => {
    const off = rad(rot) + ri * 0.55 + rnd() * 0.4;
    if (ri === 1) {
      // fill the heart so no background shows through between the inner petals
      petals += `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(R * 0.5)}"/>`;
    }
    for (let i = 0; i < ring.n; i++) {
      const th = off + (i / ring.n) * Math.PI * 2 + between(rnd, -0.08, 0.08);
      const rr = R * ring.r * between(rnd, 0.93, 1.05);
      petals += `<path d="${petal(cx, cy, th, R * ring.r0, rr, ring.hw, ruffle && ri < 2)}"/>`;
      // lifted pigment along the outer petal rim
      if (ri < 2 && rnd() > 0.35) {
        const p = (q, a) => P(cx + q * Math.cos(a), cy + q * Math.sin(a));
        rims += `M${p(rr * 0.9, th - ring.hw * 0.5)}Q${p(rr * 1.0, th)} ${p(rr * 0.9, th + ring.hw * 0.5)}`;
      }
    }
  });
  s += `<g class="pe" fill="url(#${id})" stroke="${deep}">${petals}</g>`;
  if (rims) s += `<path class="hl" d="${rims}"/>`;
  // the cupped heart: three curled petal edges wrapping a deep centre
  s += `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(R * 0.2)}" fill="${deep}" opacity=".5"/>`;
  let wraps = "";
  for (let i = 0; i < 3; i++) {
    const q = R * (0.3 - i * 0.07), a1 = rad(rot) + i * 2.1 + rnd() * 0.5, a2 = a1 + between(rnd, 2.2, 2.9);
    const p = (rr, a) => P(cx + rr * Math.cos(a), cy + rr * Math.sin(a));
    wraps += `M${p(q, a1)}A${r1(q)} ${r1(q)} 0 0 1 ${p(q, a2)}Q${p(q * 0.86, a2 + 0.1)} ${p(q * 0.76, a2 - 0.15)}A${r1(q * 0.76)} ${r1(q * 0.76)} 0 0 0 ${p(q * 0.9, a1 + 0.12)}Z`;
  }
  s += `<path d="${wraps}" fill="${mid}" stroke="${deep}" stroke-opacity=".55" stroke-width=".6"/>`;
  // a tight spiral of petal edges at the very heart
  const sp = (q, a) => P(cx + R * q * Math.cos(a + rad(rot)), cy + R * q * Math.sin(a + rad(rot)));
  s += `<path class="st" d="M${sp(0.02, 0)}Q${sp(0.08, 1.2)} ${sp(0.07, 2.6)}Q${sp(0.1, 4)} ${sp(0.13, 5.2)}Q${sp(0.16, 6.6)} ${sp(0.17, 8)}" stroke="${deep}" stroke-width="1" opacity=".75"/>`;
  return s + `</g>`;
}

/** An open anemone-like bloom: wide pale petals and a dark stamen heart. */
function anemone(rnd, cx, cy, R, pal = "white", defs) {
  const id = `f${++gradSeq}`;
  const [deep, mid, light] = FLOWER[pal];
  defs.push(`<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(R)}"><stop offset=".2" stop-color="${mid}"/><stop offset=".75" stop-color="${light}"/><stop offset="1" stop-color="${light}"/></radialGradient>`);
  let s = `<g><circle cx="${r1(cx + 2)}" cy="${r1(cy + 3)}" r="${r1(R * 0.95)}" fill="${deep}" opacity=".12"/>`;
  const off = rnd() * 6;
  for (let i = 0; i < 6; i++) {
    const th = off + (i / 6) * Math.PI * 2;
    s += `<path class="pe" d="${petal(cx, cy, th, R * 0.12, R * between(rnd, 0.92, 1.04), 0.62, true)}" fill="url(#${id})" stroke="${deep}"/>`;
    const p = (q, a) => P(cx + q * Math.cos(a), cy + q * Math.sin(a));
    s += `<path class="vd" d="M${p(R * 0.25, th)}L${p(R * 0.7, th + between(rnd, -0.08, 0.08))}"/>`;
  }
  s += `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(R * 0.24)}" fill="#3B4A43"/>`;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + rnd() * 0.2, q = R * between(rnd, 0.26, 0.36);
    s += `<circle cx="${r1(cx + q * Math.cos(a))}" cy="${r1(cy + q * Math.sin(a))}" r="${r1(R * 0.035 + 0.6)}" fill="#2E3A34"/>`;
  }
  s += `<circle cx="${r1(cx - R * 0.06)}" cy="${r1(cy - R * 0.06)}" r="${r1(R * 0.08)}" fill="#6E7F72"/>`;
  return s + `</g>`;
}

/** A tiny five-petal waxflower (one path). */
function wax(cx, cy, r, color = "#FBF3EC", heart = C.gold, rot = 0) {
  let d = "";
  const o = rad(rot);
  for (let i = 0; i < 5; i++) {
    const a = o + (i / 5) * Math.PI * 2, w = 0.62;
    const p = (q, t) => P(cx + q * Math.cos(t), cy + q * Math.sin(t));
    d += `M${p(r * 0.15, a)}C${p(r * 1.1, a - w)} ${p(r * 1.25, a + w)} ${p(r * 0.15, a)}`;
  }
  return `<path d="${d}" fill="${color}" stroke="#C9A99A" stroke-opacity=".6" stroke-width=".5"/><circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(Math.max(r * 0.24, 1))}" fill="${heart}"/>`;
}

/** A closed rose bud on a short stem with sepals. */
function bud(cx, cy, ang, r, pal = "blush") {
  const [deep, mid, light] = FLOWER[pal];
  const a = rad(ang), dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx;
  const p = (u, v) => P(cx + dx * u + nx * v, cy + dy * u + ny * v);
  let s = `<path class="st" d="M${p(-r * 2.6, r * 0.3)}Q${p(-r * 1.2, -r * 0.2)} ${p(0, 0)}" stroke="${C.leafDeep}" stroke-width="1.3"/>`;
  s += `<path d="M${p(0, 0)}C${p(r * 0.3, r * 1.1)} ${p(r * 1.6, r * 0.8)} ${p(r * 2.1, 0)}C${p(r * 1.6, -r * 0.8)} ${p(r * 0.3, -r * 1.1)} ${p(0, 0)}Z" fill="${mid}" stroke="${deep}" stroke-opacity=".5" stroke-width=".6"/>`;
  s += `<path d="M${p(r * 0.5, -r * 0.2)}C${p(r * 1.1, r * 0.4)} ${p(r * 1.7, r * 0.3)} ${p(r * 2, -r * 0.1)}" fill="none" stroke="${light}" stroke-width="1" opacity=".8"/>`;
  s += leaf(cx, cy, a + 0.5, r * 1.3, r * 0.3, { grad: "l1", veins: false }) + leaf(cx, cy, a - 0.5, r * 1.2, r * 0.3, { grad: "l2", veins: false });
  return s;
}

/** Leaves tucked under a bloom so the bouquet reads as dense, not spoked. */
function collar(rnd, cx, cy, R, n = 6) {
  let s = "";
  const off = rnd() * 6;
  for (let i = 0; i < n; i++) {
    const a = off + (i / n) * Math.PI * 2 + between(rnd, -0.2, 0.2);
    const L = R * between(rnd, 0.75, 1.05);
    s += leaf(cx + R * 0.55 * Math.cos(a), cy + R * 0.55 * Math.sin(a), a + between(rnd, -0.3, 0.3), L, L * 0.3, { grad: pick(rnd, ["l1", "l2", "l3", "l5"]), k: between(rnd, -0.1, 0.1) });
  }
  return s;
}

function berries(rnd, x, y, ang, len, kind = "bry", n = 6) {
  const a = rad(ang);
  let s = `<path class="st" d="M${P(x, y)}Q${P(x + Math.cos(a) * len * 0.5 - Math.sin(a) * 8, y + Math.sin(a) * len * 0.5 + Math.cos(a) * 8)} ${P(x + Math.cos(a) * len, y + Math.sin(a) * len)}" stroke="#7A6A4A" stroke-width=".8"/>`;
  for (let i = 0; i < n; i++) {
    const t = 0.35 + (i / n) * 0.7, side = i % 2 ? 1 : -1;
    const bx = x + Math.cos(a) * len * t - Math.sin(a) * side * between(rnd, 5, 10);
    const by = y + Math.sin(a) * len * t + Math.cos(a) * side * between(rnd, 5, 10);
    s += `<path class="st" d="M${P(x + Math.cos(a) * len * t, y + Math.sin(a) * len * t)}L${P(bx, by)}" stroke="#7A6A4A" stroke-width=".5"/><circle cx="${r1(bx)}" cy="${r1(by)}" r="${r1(between(rnd, 2.6, 4))}" fill="url(#${kind})"/>`;
  }
  return s;
}

function breath(rnd, x, y, n = 9, spread = 18) {
  let s = "";
  for (let i = 0; i < n; i++) {
    const bx = x + between(rnd, -spread, spread), by = y + between(rnd, -spread, spread);
    s += `<path class="st" d="M${P(x, y + spread)}L${P(bx, by)}" stroke="#8A9A7C" stroke-width=".4"/><circle cx="${r1(bx)}" cy="${r1(by)}" r="${r1(between(rnd, 1.4, 2.4))}" fill="#FFFDF8" stroke="#BDB2A2" stroke-width=".4"/>`;
  }
  return s;
}

/** A soft watercolour wash: an irregular blob with a radial fade. */
function wash(rnd, cx, cy, rx, ry, color, op, defs) {
  const id = `w${++gradSeq}`;
  defs.push(`<radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity="${op}"/><stop offset=".7" stop-color="${color}" stop-opacity="${r1(op * 4) / 10}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`);
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2, k = between(rnd, 0.8, 1.12);
    pts.push([cx + rx * k * Math.cos(a), cy + ry * k * Math.sin(a)]);
  }
  // closed Catmull-Rom → cubic bezier
  let d = `M${P(...pts[0])}`;
  for (let i = 0; i < pts.length; i++) {
    const p0 = pts[(i - 1 + pts.length) % pts.length], p1 = pts[i], p2 = pts[(i + 1) % pts.length], p3 = pts[(i + 2) % pts.length];
    d += `C${P(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)} ${P(p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)} ${P(...p2)}`;
  }
  return `<path d="${d}Z" fill="url(#${id})"/>`;
}

/** Rewrites absolute path data (M C Q L A Z) as shorter relative commands. Exact: inputs are already rounded. */
function relative(d) {
  const tokens = d.match(/[MCQLAZ]|-?\d*\.?\d+/g);
  const arity = { M: 2, C: 6, Q: 4, L: 2, A: 7, Z: 0 };
  const num = (n) => { const v = r1(n); return String(v === 0 ? 0 : v).replace(/^(-?)0\./, "$1."); };
  let out = "", x = 0, y = 0, sx = 0, sy = 0, i = 0;
  while (i < tokens.length) {
    const cmd = tokens[i++];
    if (cmd === "Z") { out += "z"; x = sx; y = sy; continue; }
    const n = arity[cmd];
    const v = tokens.slice(i, i + n).map(Number); i += n;
    let parts;
    if (cmd === "A") parts = [...v.slice(0, 5), v[5] - x, v[6] - y];
    else parts = v.map((value, k) => value - (k % 2 ? y : x));
    out += cmd.toLowerCase() + parts.map(num).join(" ").replace(/ -/g, "-");
    x = v[n - 2]; y = v[n - 1];
    if (cmd === "M") { sx = x; sy = y; }
  }
  return out;
}

function file(name, viewBox, defs, body) {
  body = body.replace(/ d="([^"]+)"/g, (_, d) => ` d="${/[a-z]/.test(d) ? d : relative(d)}"`);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"><defs>${STYLE}${leafGradients()}${defs.join("")}</defs>${body}</svg>`;
  writeFileSync(OUT + name, svg);
  return name;
}

// ───────────── compositions ─────────────

/** The large corner cluster. `flip` turns it into the bottom-right variant (different seed and palette). */
function cluster(seed, { flip = false, palettes }) {
  const rnd = rng(seed);
  const defs = [WC("wc", 2.4, seed)];
  const [big, second, third, small, accent] = palettes;
  let back = "", mid = "", flowers = "", front = "";
  back += wash(rnd, 230, 190, 230, 170, C.leafLight, 0.22, defs);
  back += wash(rnd, 330, 120, 140, 110, FLOWER[big][1], 0.24, defs);
  back += wash(rnd, 120, 300, 120, 90, FLOWER[third][1], 0.16, defs);
  // background sprays, pale and slightly transparent
  back += spray(rnd, { x: 220, y: 170, ang: -8, len: 400, n: 11, size: 44, grads: ["l4", "l6"], stem: C.leafLight, op: 0.85, veins: false });
  back += spray(rnd, { x: 200, y: 190, ang: 98, len: 340, n: 10, size: 42, grads: ["l4", "l6"], stem: C.leafLight, op: 0.85, bend: -0.12, veins: false });
  back += spray(rnd, { x: 230, y: 200, ang: 42, len: 300, type: "fern", n: 16, size: 20, grads: ["l4"], stem: C.leafLight, op: 0.8, veins: false });
  back += spray(rnd, { x: 200, y: 160, ang: -62, len: 220, n: 7, size: 40, grads: ["l4"], stem: C.leafLight, op: 0.8, veins: false });
  back += spray(rnd, { x: 190, y: 180, ang: 188, len: 220, n: 7, size: 40, grads: ["l4"], stem: C.leafLight, op: 0.8, veins: false });
  // midground: eucalyptus, olive, willow and fern
  mid += spray(rnd, { x: 240, y: 160, ang: 6, len: 370, type: "euca", n: 8, size: 44, grads: ["l3", "l6"], stem: C.eucaDeep, bend: 0.1 });
  mid += spray(rnd, { x: 190, y: 210, ang: 84, len: 330, type: "euca", n: 8, size: 42, grads: ["l3", "l6"], stem: C.eucaDeep, bend: -0.1 });
  mid += spray(rnd, { x: 250, y: 200, ang: 30, len: 270, n: 9, size: 42, grads: ["l1", "l2"] });
  mid += spray(rnd, { x: 220, y: 220, ang: 60, len: 250, type: "willow", n: 8, size: 34, grads: ["l5", "l2"], stem: "#7B845A" });
  mid += spray(rnd, { x: 230, y: 150, ang: -26, len: 200, type: "olive", n: 8, size: 36, grads: ["l5", "l1"], stem: "#7B845A" });
  mid += spray(rnd, { x: 180, y: 230, ang: 122, len: 210, type: "fern", n: 14, size: 18, grads: ["l1", "l2"] });
  mid += spray(rnd, { x: 170, y: 170, ang: 152, len: 170, n: 6, size: 40, grads: ["l1"] });
  mid += berries(rnd, 300, 230, 50, 90, "bry", 7) + berries(rnd, 160, 120, -120, 80, "bre", 6) + berries(rnd, 380, 150, 10, 80, "bre", 6);
  mid += bud(440, 70, -20, 13, accent) + bud(280, 310, 70, 12, second) + bud(70, 380, 100, 12, big) + bud(470, 150, 10, 10, third);
  mid += collar(rnd, 220, 172, 84, 8) + collar(rnd, 338, 104, 62, 6) + collar(rnd, 118, 268, 60, 6) + collar(rnd, 350, 240, 44, 5) + collar(rnd, 96, 96, 46, 5);
  // flowers
  flowers += rose(rnd, 220, 172, 84, big, { defs, rot: 10 });
  flowers += rose(rnd, 338, 104, 62, second, { defs, ruffle: true, rot: 40 });
  flowers += rose(rnd, 118, 268, 60, third, { defs, rot: 70 });
  flowers += anemone(rnd, 350, 240, 44, "white", defs);
  flowers += rose(rnd, 96, 96, 46, small, { defs, ruffle: true, rot: 120 });
  flowers += anemone(rnd, 236, 300, 30, "cream", defs);
  // foreground leaves and fillers that overlap the blooms
  front += leaf(300, 228, rad(46), 74, 20, { grad: "l1" }) + leaf(150, 324, rad(112), 64, 18, { grad: "l2" });
  front += leaf(290, 60, rad(-42), 60, 16, { grad: "l1" }) + leaf(420, 160, rad(14), 70, 19, { grad: "l2" });
  front += leaf(54, 196, rad(200), 58, 16, { grad: "l1" }) + leaf(170, 236, rad(140), 52, 15, { grad: "l2" });
  front += leaf(395, 205, rad(30), 48, 13, { grad: "l3" });
  const waxes = [[300, 170], [170, 110], [395, 98], [60, 300], [275, 255], [150, 200], [420, 260], [330, 300], [40, 150], [250, 70]];
  for (const [x, y] of waxes) front += wax(x, y, between(rnd, 6, 9), pick(rnd, ["#FFF8F2", "#F8E3DA", "#FDF0E2"]), pick(rnd, [C.gold, "#C98E7E"]), rnd() * 70);
  front += breath(rnd, 400, 300, 10, 20) + breath(rnd, 40, 240, 8, 16) + breath(rnd, 300, 20, 8, 16);
  // gold specks, like a gilded print
  for (let i = 0; i < 14; i++) front += `<circle cx="${r1(between(rnd, 20, 520))}" cy="${r1(between(rnd, 20, 420))}" r="${r1(between(rnd, 0.8, 2))}" fill="${C.gold}" opacity="${r1(between(rnd, 0.35, 0.8) * 10) / 10}"/>`;
  const art = `<g filter="url(#wc)">${back}${mid}${flowers}${front}</g>`;
  return { defs, body: flip ? `<g transform="rotate(180 300 260)">${art}</g>` : art };
}

const made = [];
PREC = 1;
{
  gradSeq = 0;
  const a = cluster(11, { palettes: ["blush", "rose", "cream", "peach", "peach"] });
  made.push(file("cluster-a.svg", "0 0 600 520", a.defs, a.body));
}
{
  gradSeq = 100;
  const b = cluster(29, { flip: true, palettes: ["cream", "blush", "peach", "rose", "blush"] });
  made.push(file("cluster-b.svg", "0 0 600 520", b.defs, b.body));
}

// A small accent cluster for the arch's other shoulder, cards and the intro.
{
  gradSeq = 200;
  const rnd = rng(47);
  const defs = [WC("wc", 2, 47)];
  let s = wash(rnd, 150, 120, 140, 100, C.leafLight, 0.22, defs);
  s += spray(rnd, { x: 140, y: 120, ang: 200, len: 170, n: 7, size: 34, grads: ["l4", "l6"], stem: C.leafLight, op: 0.85, veins: false });
  s += spray(rnd, { x: 150, y: 120, ang: 10, len: 170, type: "euca", n: 6, size: 34, grads: ["l3", "l6"], stem: C.eucaDeep });
  s += spray(rnd, { x: 140, y: 130, ang: 110, len: 130, type: "fern", n: 12, size: 15, grads: ["l1", "l2"] });
  s += spray(rnd, { x: 150, y: 110, ang: -60, len: 120, type: "olive", n: 6, size: 28, grads: ["l5", "l1"], stem: "#7B845A" });
  s += spray(rnd, { x: 160, y: 130, ang: 50, len: 140, n: 6, size: 32, grads: ["l1", "l2"] });
  s += berries(rnd, 200, 160, 40, 70, "bry", 6) + bud(260, 70, -30, 10, "blush");
  s += rose(rnd, 140, 118, 52, "blush", { defs, rot: 30 });
  s += anemone(rnd, 210, 90, 30, "white", defs);
  s += rose(rnd, 90, 175, 30, "cream", { defs, ruffle: true });
  s += leaf(190, 150, rad(40), 46, 13, { grad: "l1" }) + leaf(80, 110, rad(200), 44, 12, { grad: "l2" });
  for (const [x, y] of [[190, 40], [60, 140], [240, 140], [120, 200]]) s += wax(x, y, 7, "#FFF8F2", C.gold, rnd() * 60);
  s += breath(rnd, 250, 200, 8, 14);
  made.push(file("cluster-c.svg", "0 0 320 260", defs, `<g filter="url(#wc)">${s}</g>`));
}

// Out-of-focus foliage for the deepest parallax layer (blurred: depth of field). One wide
// image, not a tile: the leaves stay inside the blur margin and gather at the sides.
{
  gradSeq = 300;
  const rnd = rng(5);
  const defs = [BLUR("bl", 4)];
  let s = "";
  for (let i = 0; i < 34; i++) {
    const left = i % 2 === 0;
    const x = left ? between(rnd, 70, 420) : between(rnd, 780, 1130);
    const y = between(rnd, 70, 730), L = between(rnd, 80, 160);
    s += leaf(x, y, rnd() * Math.PI * 2, L, L * 0.3, { grad: pick(rnd, ["l4", "l6", "l2"]), veins: false });
  }
  for (let i = 0; i < 8; i++) s += leaf(between(rnd, 460, 740), pick(rnd, [between(rnd, 60, 160), between(rnd, 640, 740)]), rnd() * 6.3, 90, 26, { grad: "l4", veins: false });
  made.push(file("foliage-back.svg", "0 0 1200 800", defs, `<g filter="url(#bl)" opacity=".6">${s}</g>`));
}

PREC = 1;
// The monogram wreath for the closing block.
{
  gradSeq = 400;
  const rnd = rng(71);
  const defs = [WC("wc", 1.6, 71)];
  const cx = 160, cy = 160, Rr = 118;
  let s = `<circle cx="${cx}" cy="${cy}" r="${Rr}" fill="none" stroke="${C.leafDeep}" stroke-width="1.2" stroke-dasharray="${r1(Rr * 2.6)} 400" transform="rotate(115 ${cx} ${cy})"/>`;
  s += `<circle cx="${cx}" cy="${cy}" r="${Rr}" fill="none" stroke="${C.leafDeep}" stroke-width="1.2" stroke-dasharray="${r1(Rr * 2.6)} 400" transform="rotate(65 ${cx} ${cy}) scale(-1 1) translate(${-2 * cx} 0)"/>`;
  for (const side of [1, -1]) {
    for (let i = 0; i < 24; i++) {
      const deg = 100 + i * 6.6;
      const a = rad(90 + side * (deg - 90));
      const x = cx + Rr * Math.cos(a), y = cy + Rr * Math.sin(a);
      const tangent = a - side * Math.PI / 2;
      const L = 30 * (1 - i * 0.018) * between(rnd, 0.85, 1.1);
      const out = i % 2 ? 1 : -1;
      if (i % 4 === 3) s += euca(x, y, tangent + out * 0.9, L * 0.4, "l3");
      else s += leaf(x, y, tangent + out * rad(38), L, L * 0.3, { grad: pick(rnd, ["l1", "l2", "l5"]), k: 0.08 * out });
    }
  }
  s += berries(rnd, 120, 262, 200, 40, "bry", 5) + berries(rnd, 200, 262, -20, 40, "bry", 5);
  s += rose(rnd, 160, 276, 26, "blush", { defs, rot: 10 });
  s += rose(rnd, 128, 270, 15, "cream", { defs, ruffle: true }) + rose(rnd, 193, 270, 16, "peach", { defs, ruffle: true });
  s += wax(108, 252, 6, "#FFF8F2") + wax(214, 252, 6, "#FFF8F2") + wax(160, 246, 5, "#F8E3DA");
  made.push(file("wreath.svg", "0 0 320 320", defs, `<g filter="url(#wc)">${s}</g>`));
}

PREC = 10;
// A delicate leaf ring for the countdown digits.
{
  gradSeq = 500;
  const rnd = rng(91);
  const cx = 60, cy = 60, Rr = 52;
  let s = `<circle cx="${cx}" cy="${cy}" r="${Rr}" fill="none" stroke="${C.leafLight}" stroke-width=".8"/>`;
  for (let i = 0; i < 22; i++) {
    if (i > 7 && i < 12) continue; // an opening at the top right
    const a = rad(i * (360 / 22) - 90);
    const x = cx + Rr * Math.cos(a), y = cy + Rr * Math.sin(a);
    const L = between(rnd, 9, 13);
    s += leaf(x, y, a + Math.PI / 2 + (i % 2 ? 0.6 : -0.6), L, L * 0.32, { grad: pick(rnd, ["l1", "l2", "l3"]), veins: false });
  }
  s += wax(cx + Rr * Math.cos(rad(-20)), cy + Rr * Math.sin(rad(-20)), 5, "#F8E3DA", C.gold) + wax(cx + Rr * Math.cos(rad(-55)), cy + Rr * Math.sin(rad(-55)), 4, "#FFF8F2", C.gold);
  made.push(file("ring.svg", "0 0 120 120", [], s));
}

// The horizontal divider sprig: two sprays from a tiny bloom.
{
  gradSeq = 600;
  const rnd = rng(13);
  let s = spray(rnd, { x: 150, y: 22, ang: 180, len: 130, n: 9, size: 16, grads: ["l1", "l2"], bend: 0.06, width: 1 });
  s += spray(rnd, { x: 150, y: 22, ang: 0, len: 130, n: 9, size: 16, grads: ["l2", "l3"], bend: -0.06, width: 1 });
  s += berries(rnd, 150, 22, -150, 34, "bry", 4) + berries(rnd, 150, 22, -30, 34, "bry", 4);
  s += wax(150, 22, 9, "#F8E3DA", C.gold) + wax(134, 28, 5, "#FFF8F2") + wax(166, 28, 5, "#FFF8F2");
  made.push(file("sprig.svg", "0 0 300 44", [], s));
}

// A single drifting petal.
{
  const defs = [`<linearGradient id="pt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F9E4DD"/><stop offset=".6" stop-color="#EDB9AE"/><stop offset="1" stop-color="#D99488"/></linearGradient>`];
  made.push(file("petal.svg", "0 0 40 40", defs, `<path d="M6 34C2 20 10 6 24 4c8-1 12 4 11 10-2 12-15 20-29 20Z" fill="url(#pt)"/><path d="M8 32C14 22 20 14 30 8" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1"/>`));
}

// Paper grain (tiled), warm and very light.
writeFileSync(OUT + "paper.svg", `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .42 0 0 0 0 .36 0 0 0 0 .28 0 0 0 .09 0"/></filter><rect width="240" height="240" filter="url(#n)"/></svg>`);
made.push("paper.svg");

let total = 0;
for (const name of made) {
  const size = statSync(OUT + name).size;
  total += size;
  console.log(`${name.padEnd(20)} ${(size / 1024).toFixed(1)} KB`);
}
console.log(`total               ${(total / 1024).toFixed(1)} KB`);
