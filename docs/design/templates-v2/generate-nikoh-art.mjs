// Nikoh «Ivory lace» — original illustration generator (TASK-ASTRON-TEMPLATE-NIKOH-001, spec §10.14).
//
// Bridal lace, pearls, champagne-gold rings, white peonies and jasmine, all drawn from scratch
// with simple geometry (bezier petals, scallops, mesh, seeded variation). Nothing is traced or
// copied from existing artwork.
// Run:  node docs/design/templates-v2/generate-nikoh-art.mjs
// Output: public/templates/nikoh/*.svg (committed; the app serves the files as static assets).

import { mkdirSync, writeFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";

const OUT = fileURLToPath(new URL("../../../public/templates/nikoh/", import.meta.url));
mkdirSync(OUT, { recursive: true });

// ───────────── helpers ─────────────
const r1 = (n) => { const v = Math.round(n * 10) / 10; return v === 0 ? 0 : v; };
const P = (x, y) => `${r1(x)} ${r1(y)}`;
const rad = (d) => (d * Math.PI) / 180;
const polar = (cx, cy, r, a) => P(cx + r * Math.cos(a), cy + r * Math.sin(a));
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
const circle = (cx, cy, r, attr = "") => `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r)}"${attr && " " + attr}/>`;

// ───────────── palette (ivory, champagne) ─────────────
const C = { thread: "#A8905F", threadSoft: "#C6B187", white: "#FFFFFF", ivory: "#FBF6EA", cream: "#F1E6CF", leaf: "#DDDBC8", leafDeep: "#8F9178" };

const GOLD = `<linearGradient id="au" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8A6C34"/><stop offset=".22" stop-color="#E9D6A6"/><stop offset=".45" stop-color="#A98A4E"/><stop offset=".68" stop-color="#F6E9C4"/><stop offset="1" stop-color="#8F713A"/></linearGradient>`;
const PEARL = `<radialGradient id="pl" cx=".36" cy=".32" r=".75"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".55" stop-color="#F6EEDC"/><stop offset="1" stop-color="#BFAA82"/></radialGradient>`;
const PETAL = `<radialGradient id="pt" cx=".5" cy="1" r="1.1"><stop offset="0" stop-color="#EEDFBF"/><stop offset=".5" stop-color="#FBF6EA"/><stop offset="1" stop-color="#FFFFFF"/></radialGradient>`;
const LEAFG = `<linearGradient id="lf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#EDEBDD"/><stop offset="1" stop-color="#C3C1A8"/></linearGradient>`;

/** Rewrites absolute path data (M C Q L A Z) as shorter relative commands. Exact: inputs are already rounded. */
function relative(d) {
  const tokens = d.match(/[MCQLAZVH]|-?\d*\.?\d+/g);
  const arity = { M: 2, V: 1, H: 1, C: 6, Q: 4, L: 2, A: 7, Z: 0 };
  const num = (n) => { const v = r1(n); return String(v === 0 ? 0 : v).replace(/^(-?)0\./, "$1."); };
  let last = "", out = "", x = 0, y = 0, sx = 0, sy = 0, i = 0;
  while (i < tokens.length) {
    // A number where a command is expected repeats the previous one (after M it is a line).
    const cmd = /[A-Z]/.test(tokens[i]) ? tokens[i++] : last === "M" ? "L" : last;
    last = cmd;
    if (cmd === "Z") { out += "z"; x = sx; y = sy; continue; }
    const n = arity[cmd];
    const v = tokens.slice(i, i + n).map(Number); i += n;
    let parts;
    if (cmd === "A") parts = [...v.slice(0, 5), v[5] - x, v[6] - y];
    else if (cmd === "V") { out += "v" + num(v[0] - y); y = v[0]; continue; }
    else if (cmd === "H") { out += "h" + num(v[0] - x); x = v[0]; continue; }
    else parts = v.map((value, k) => value - (k % 2 ? y : x));
    out += cmd.toLowerCase() + parts.map(num).join(" ").replace(/ -/g, "-");
    x = v[n - 2]; y = v[n - 1];
    if (cmd === "M") { sx = x; sy = y; }
  }
  return out;
}

const file = (name, viewBox, defs, body, extra = "") => {
  body = body.replace(/ d="([^"]+)"/g, (_, d) => ` d="${/[a-z]/.test(d) ? d : relative(d)}"`);
  writeFileSync(OUT + name, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"${extra}><defs>${defs}</defs>${body}</svg>`);
  made.push(name);
};
const made = [];

const pearl = (x, y, r) => circle(x, y, r, `fill="url(#pl)"`);

/** Pearls strung along a quadratic curve, slightly larger in the middle. */
function strand(x0, y0, cx, cy, x1, y1, n, r, swell = 0.35) {
  let s = "";
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    const x = u * u * x0 + 2 * u * t * cx + t * t * x1, y = u * u * y0 + 2 * u * t * cy + t * t * y1;
    s += pearl(x, y, r * (1 - swell + swell * 2 * Math.sin(Math.PI * t)));
  }
  return s;
}

// ───────────── white flowers ─────────────
/** A ruffled peony petal from the heart outwards: three soft lobes on the rim. */
function peonyPetal(cx, cy, th, r0, r, hw, rnd) {
  const p = (q, a) => polar(cx, cy, q, a);
  const j = () => between(rnd, 0.94, 1.05);
  return `M${p(r0, th - hw * 0.5)}C${p(r * 0.6, th - hw * 1.15)} ${p(r * 1.02, th - hw)} ${p(r * 0.95 * j(), th - hw * 0.55)}`
    + `Q${p(r * 1.12, th - hw * 0.3)} ${p(r * 0.95 * j(), th - hw * 0.04)}Q${p(r * 1.14, th + hw * 0.22)} ${p(r * 0.96 * j(), th + hw * 0.5)}`
    + `C${p(r * 1.04, th + hw)} ${p(r * 0.62, th + hw * 1.15)} ${p(r0, th + hw * 0.5)}Z`;
}

/** A white peony in fine linework: rings of petals, combed veins, a cup of curled edges and gold stamens. */
function peony(rnd, cx, cy, R) {
  let s = `<g>${circle(cx + R * 0.05, cy + R * 0.1, R * 0.96, `fill="#A8905F" opacity=".13"`)}`;
  const rings = [[8, 1, 0.46], [7, 0.8, 0.5], [6, 0.6, 0.56], [5, 0.42, 0.66]];
  const turn = rnd() * 6;
  rings.forEach(([n, k, hw], ri) => {
    let petals = "", veins = "";
    for (let i = 0; i < n; i++) {
      const th = turn + ri * 0.45 + (i / n) * Math.PI * 2 + between(rnd, -0.08, 0.08);
      const rr = R * k * between(rnd, 0.94, 1.04);
      petals += `<path d="${peonyPetal(cx, cy, th, R * 0.08, rr, hw, rnd)}"/>`;
      for (const o of [-0.2, 0.2]) veins += `M${polar(cx, cy, rr * 0.45, th + o * 0.5)}Q${polar(cx, cy, rr * 0.66, th + o)} ${polar(cx, cy, rr * 0.82, th + o * 1.1)}`;
    }
    s += `<g fill="url(#pt)" stroke="${C.thread}" stroke-width=".7" stroke-linejoin="round">${petals}</g><path d="${veins}" fill="none" stroke="${C.threadSoft}" stroke-width=".45" stroke-linecap="round"/>`;
  });
  let cup = "";
  for (let i = 0; i < 5; i++) {
    const a = turn + i * 1.35, q = R * (0.26 - i * 0.035);
    cup += `M${polar(cx, cy, q, a)}A${r1(q)} ${r1(q)} 0 0 1 ${polar(cx, cy, q, a + 2.2)}Q${polar(cx, cy, q * 0.55, a + 1.4)} ${polar(cx, cy, q * 0.7, a + 0.2)}Z`;
  }
  s += `<path d="${cup}" fill="${C.ivory}" stroke="${C.thread}" stroke-width=".7"/>`;
  for (let i = 0; i < 11; i++) {
    const a = rnd() * 6.3, q = R * between(rnd, 0.02, 0.13);
    s += circle(cx + q * Math.cos(a), cy + q * Math.sin(a), Math.max(R * 0.022, 0.8), `fill="#B8954F"`);
  }
  return s + `</g>`;
}

/** A jasmine blossom: five slim pointed petals with a midline. */
function jasmine(cx, cy, r, rot) {
  let d = "", mids = "";
  for (let i = 0; i < 5; i++) {
    const a = rad(rot) + (i / 5) * Math.PI * 2;
    d += `M${polar(cx, cy, r * 0.12, a)}C${polar(cx, cy, r * 0.7, a - 0.66)} ${polar(cx, cy, r * 0.95, a - 0.3)} ${polar(cx, cy, r, a)}C${polar(cx, cy, r * 0.95, a + 0.3)} ${polar(cx, cy, r * 0.7, a + 0.66)} ${polar(cx, cy, r * 0.12, a)}Z`;
    mids += `M${polar(cx, cy, r * 0.25, a)}L${polar(cx, cy, r * 0.68, a)}`;
  }
  return circle(cx + 1, cy + 2, r * 0.8, `fill="#A8905F" opacity=".14"`)
    + `<path d="${d}" fill="url(#pt)" stroke="${C.thread}" stroke-width=".65"/><path d="${mids}" stroke="${C.threadSoft}" stroke-width=".45"/>`
    + circle(cx, cy, r * 0.16, `fill="#C3A25C"`) + circle(cx, cy, r * 0.07, `fill="#FFF8E6"`);
}

/** A closed jasmine bud on its stalk. */
function bud(x, y, ang, len) {
  const a = rad(ang), p = (u, v) => P(x + Math.cos(a) * u - Math.sin(a) * v, y + Math.sin(a) * u + Math.cos(a) * v);
  return `<path d="M${p(0, 0)}L${p(len * 0.45, 0)}" stroke="${C.leafDeep}" stroke-width=".9" fill="none"/>`
    + `<path d="M${p(len * 0.45, 0)}C${p(len * 0.6, len * 0.22)} ${p(len * 0.95, len * 0.2)} ${p(len * 1.1, 0)}C${p(len * 0.95, -len * 0.2)} ${p(len * 0.6, -len * 0.22)} ${p(len * 0.45, 0)}Z" fill="url(#pt)" stroke="${C.thread}" stroke-width=".65"/>`;
}

/** A leaf with a midrib and side veins, engraved rather than painted. */
function leaf(x, y, ang, L, W, k = 0.08) {
  const c = Math.cos(ang), s = Math.sin(ang);
  const p = (u, v) => P(x + c * u - s * (v + k * u * (u / L)), y + s * u + c * (v + k * u * (u / L)));
  let veins = "";
  for (let t = 0.2; t < 0.8; t += 0.17) veins += `M${p(L * t, 0)}Q${p(L * (t + 0.08), W * 0.4)} ${p(L * (t + 0.15), W * 0.62)}M${p(L * t, 0)}Q${p(L * (t + 0.08), -W * 0.4)} ${p(L * (t + 0.15), -W * 0.62)}`;
  return `<path d="M${p(0, 0)}C${p(L * 0.22, W * 1.15)} ${p(L * 0.68, W)} ${p(L, 0)}C${p(L * 0.68, -W)} ${p(L * 0.22, -W * 1.15)} ${p(0, 0)}Z" fill="url(#lf)" stroke="${C.leafDeep}" stroke-width=".6"/>`
    + `<path d="M${p(0, 0)}Q${p(L * 0.5, 0)} ${p(L * 0.94, 0)}${veins}" fill="none" stroke="${C.leafDeep}" stroke-width=".45" opacity=".8"/>`;
}

/** A curving stem of jasmine: paired leaflets, blossoms and buds toward the tip. */
function vine(rnd, x0, y0, cx, cy, x1, y1, { n = 7, leafL = 26, flower = 9, every = 2 } = {}) {
  let leaves = "", blooms = "";
  for (let i = 1; i <= n; i++) {
    const t = i / (n + 0.6), u = 1 - t;
    const x = u * u * x0 + 2 * u * t * cx + t * t * x1, y = u * u * y0 + 2 * u * t * cy + t * t * y1;
    const dir = Math.atan2(2 * u * (cy - y0) + 2 * t * (y1 - cy), 2 * u * (cx - x0) + 2 * t * (x1 - cx));
    const L = leafL * (1 - t * 0.35) * between(rnd, 0.85, 1.12);
    leaves += leaf(x, y, dir - 0.85, L, L * 0.27, 0.08) + leaf(x, y, dir + 0.9, L * 0.85, L * 0.24, -0.08);
    if (i % every === 0) {
      const side = i % (every * 2) ? 1 : -1;
      const bx = x + Math.cos(dir + side * 1.5) * flower * 1.3, by = y + Math.sin(dir + side * 1.5) * flower * 1.3;
      blooms += jasmine(bx, by, flower * between(rnd, 0.85, 1.15), rnd() * 70);
    } else if (i % 3 === 0) {
      blooms += bud(x, y, ((dir - 1.3) * 180) / Math.PI, flower * 1.7);
    }
  }
  const tip = (Math.atan2(y1 - cy, x1 - cx) * 180) / Math.PI;
  blooms += bud(x1, y1, tip, flower * 1.6) + bud(x1, y1, tip - 42, flower * 1.3) + bud(x1, y1, tip + 40, flower * 1.2);
  return `<path d="M${P(x0, y0)}Q${P(cx, cy)} ${P(x1, y1)}" fill="none" stroke="${C.leafDeep}" stroke-width="1.1"/>${leaves}${blooms}`;
}

/** Sprigs of tiny pearls on hair-thin stems. */
function pearlSprig(rnd, x, y, ang, len, n = 6) {
  let stems = "", heads = "";
  for (let i = 0; i < n; i++) {
    const a = rad(ang + between(rnd, -34, 34)), L = len * between(rnd, 0.55, 1);
    const ex = x + Math.cos(a) * L, ey = y + Math.sin(a) * L;
    stems += `M${P(x, y)}Q${P(x + Math.cos(a) * L * 0.5 + between(rnd, -8, 8), y + Math.sin(a) * L * 0.5 + between(rnd, -8, 8))} ${P(ex, ey)}`;
    heads += pearl(ex, ey, between(rnd, 2.2, 3.6));
  }
  return `<path d="${stems}" fill="none" stroke="${C.threadSoft}" stroke-width=".7"/>${heads}`;
}

const flowerDefs = PETAL + LEAFG + PEARL;

// The garland under the invitation: two peonies and jasmine, sweeping up into both corners.
{
  const rnd = rng(17);
  let s = "";
  s += vine(rnd, 170, 176, 70, 190, 12, 62, { n: 8, leafL: 34, flower: 11 });
  s += vine(rnd, 230, 178, 330, 190, 388, 58, { n: 8, leafL: 34, flower: 11 });
  s += vine(rnd, 190, 172, 120, 120, 52, 124, { n: 6, leafL: 30, flower: 10 });
  s += vine(rnd, 215, 172, 285, 118, 352, 126, { n: 6, leafL: 30, flower: 10 });
  s += pearlSprig(rnd, 118, 150, -108, 62) + pearlSprig(rnd, 292, 150, -68, 60) + pearlSprig(rnd, 200, 150, -90, 56, 5);
  for (const [x, y, a, L] of [[150, 170, 200, 62], [130, 166, 244, 50], [258, 170, -18, 62], [276, 162, -66, 50], [200, 178, 96, 40], [176, 176, 140, 46], [226, 176, 40, 46]]) s += leaf(x, y, rad(a), L, L * 0.3);
  s += peony(rnd, 256, 158, 40) + peony(rnd, 160, 150, 54) + peony(rnd, 93, 172, 27);
  s += jasmine(212, 188, 16, 10) + jasmine(226, 128, 13, 40) + jasmine(310, 172, 15, 5) + jasmine(122, 118, 10, 25) + jasmine(56, 176, 11, 55) + jasmine(346, 166, 10, 20);
  file("garland.svg", "0 0 400 220", flowerDefs, s);
}

// A corner spray: one peony, jasmine trailing two ways. For cards, the message and the intro.
{
  const rnd = rng(31);
  let s = "";
  s += vine(rnd, 92, 82, 160, 40, 236, 62, { n: 7, leafL: 28, flower: 10 });
  s += vine(rnd, 78, 96, 40, 150, 66, 224, { n: 7, leafL: 28, flower: 10 });
  s += vine(rnd, 84, 84, 40, 50, 16, 12, { n: 4, leafL: 24, flower: 8 });
  s += pearlSprig(rnd, 96, 96, 38, 68) + leaf(96, 92, rad(34), 58, 17) + leaf(70, 100, rad(128), 52, 15) + leaf(90, 66, rad(-62), 44, 13);
  s += peony(rnd, 80, 84, 46) + jasmine(132, 100, 14, 0) + jasmine(94, 140, 12, 35) + jasmine(140, 46, 9, 12);
  file("spray.svg", "-6 -6 268 268", flowerDefs, s);
}

// A slim jasmine trail climbing a side of the hero (mirrored for the other side).
{
  const rnd = rng(53);
  let s = vine(rnd, -6, 430, 66, 300, 16, 150, { n: 10, leafL: 26, flower: 9 });
  s += vine(rnd, 16, 150, -6, 92, 34, 24, { n: 5, leafL: 17, flower: 6.5 });
  s += vine(rnd, 20, 300, 66, 280, 62, 214, { n: 3, leafL: 18, flower: 7 });
  s += pearlSprig(rnd, 30, 262, -30, 40, 4);
  file("trail.svg", "-24 0 116 456", flowerDefs, s);
}

// A single jasmine with two leaves: section mark and ambient accent.
{
  const s = leaf(30, 22, rad(188), 26, 7) + leaf(34, 22, rad(-8), 26, 7) + jasmine(32, 20, 14, -18);
  file("blossom.svg", "0 0 64 40", flowerDefs, s);
}

// ───────────── lace ─────────────
/** A small lace rosette: scalloped petals of thread, eyelets and a pearl heart. */
function rosette(cx, cy, r, n = 8) {
  let outer = "", inner = "", holes = "";
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2, m = (a + b) / 2;
    outer += `${i ? "" : `M${polar(cx, cy, r * 0.74, a)}`}Q${polar(cx, cy, r * 1.22, m)} ${polar(cx, cy, r * 0.74, b)}`;
    inner += `M${polar(cx, cy, r * 0.2, m)}C${polar(cx, cy, r * 0.55, m - 0.5)} ${polar(cx, cy, r * 0.78, m - 0.14)} ${polar(cx, cy, r * 0.78, m)}C${polar(cx, cy, r * 0.78, m + 0.14)} ${polar(cx, cy, r * 0.55, m + 0.5)} ${polar(cx, cy, r * 0.2, m)}`;
    holes += circle(cx + r * 0.78 * Math.cos(a), cy + r * 0.78 * Math.sin(a), r * 0.07);
  }
  return `<path d="${outer}Z" fill="#FFFFFF" stroke="${C.thread}" stroke-width=".8"/><path d="${inner}" fill="${C.ivory}" stroke="${C.thread}" stroke-width=".6"/>`
    + `<g fill="${C.cream}" stroke="${C.thread}" stroke-width=".4">${holes}</g>` + pearl(cx, cy, r * 0.2);
}

/** Net: a diamond mesh, for lace grounds and tulle. */
const mesh = (id, step, color, width) => `<pattern id="${id}" width="${step}" height="${step}" patternUnits="userSpaceOnUse"><path d="M0 0L${step} ${step}M${step} 0L0 ${step}" stroke="${color}" stroke-width="${width}" fill="none"/></pattern>`;

// The lace edging: two scallops in a horizontally repeating tile (240 × 100), hanging downwards.
{
  const W = 120;
  const band = (x) => {
    const c = x + W / 2;
    const edge = `M${P(x, 34)}C${P(x + 4, 66)} ${P(x + 30, 82)} ${P(c, 82)}C${P(x + W - 30, 82)} ${P(x + W - 4, 66)} ${P(x + W, 34)}`;
    let s = `<path d="M${P(x, 0)}V34${edge.replace(/^M[^C]+/, "")}V0Z" fill="#FFFDF7"/><path d="M${P(x, 0)}V34${edge.replace(/^M[^C]+/, "")}V0Z" fill="url(#net)"/>`;
    // the scalloped border: a double thread with small picot loops and eyelets along it
    s += `<path d="${edge}" fill="none" stroke="${C.thread}" stroke-width="1.3"/><path d="M${P(x + 5, 34)}C${P(x + 9, 62)} ${P(x + 32, 75)} ${P(c, 75)}C${P(x + W - 32, 75)} ${P(x + W - 9, 62)} ${P(x + W - 5, 34)}" fill="none" stroke="${C.threadSoft}" stroke-width=".8"/>`;
    const bez = (t, p0, p1, p2, p3) => (1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t * t * p2 + t ** 3 * p3;
    let picots = "", eyes = "";
    for (const [xs, ys] of [[[x, x + 4, x + 30, c], [34, 66, 82, 82]], [[c, x + W - 30, x + W - 4, x + W], [82, 82, 66, 34]]]) {
      for (let i = 0; i < 8; i++) {
        const a = i / 8, b = (i + 1) / 8, m = (a + b) / 2;
        const x0 = bez(a, ...xs), y0 = bez(a, ...ys), x1 = bez(b, ...xs), y1 = bez(b, ...ys);
        const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1;
        picots += `M${P(x0, y0)}Q${P(bez(m, ...xs) - (dy / len) * 7.5, bez(m, ...ys) + (dx / len) * 7.5)} ${P(x1, y1)}`;
        eyes += circle(bez(m, ...xs) + (dy / len) * 3.5, bez(m, ...ys) - (dx / len) * 3.5, 1.5);
      }
    }
    s += `<path d="${picots}" fill="#FFFDF7" stroke="${C.thread}" stroke-width=".8"/><g fill="${C.cream}" stroke="${C.thread}" stroke-width=".55">${eyes}</g>`;
    // inside the scallop: a rosette between two leaves of thread
    for (const side of [-1, 1]) {
      const lx = c + side * 17;
      s += `<path d="M${P(lx, 47)}C${P(lx + side * 8, 34)} ${P(lx + side * 22, 33)} ${P(lx + side * 30, 37)}C${P(lx + side * 23, 50)} ${P(lx + side * 9, 54)} ${P(lx, 47)}ZM${P(lx, 47)}L${P(lx + side * 24, 40)}" fill="#FFFFFF" stroke="${C.thread}" stroke-width=".7"/>`;
      s += circle(c + side * 14, 64, 2.2, `fill="#FFFFFF" stroke="${C.thread}" stroke-width=".6"`) + circle(c + side * 24, 59, 1.6, `fill="#FFFFFF" stroke="${C.thread}" stroke-width=".55"`);
    }
    s += rosette(c, 48, 16) + rosette(x, 24, 9, 6) + rosette(x + W, 24, 9, 6);
    // a pearl drop under the tip
    s += `<path d="M${P(c, 85)}V89" stroke="${C.thread}" stroke-width=".7"/>` + pearl(c, 92.5, 4);
    return s;
  };
  // header: two threads with a row of eyelets
  let head = `<path d="M0 6H240M0 15H240" stroke="${C.thread}" stroke-width=".8" fill="none"/>`;
  for (let x = 6; x < 240; x += 12) head += circle(x, 10.5, 2.6, `fill="${C.cream}" stroke="${C.thread}" stroke-width=".55"`);
  file("lace.svg", "0 0 240 100", PEARL + mesh("net", 6, "#CDBA93", 0.45), band(0) + band(W) + head, ` width="240" height="100" preserveAspectRatio="xMidYMin meet"`);
}

// The closing medallion: a round lace collar with a pearl ring around the monogram.
{
  const cx = 160, cy = 160;
  let s = "";
  const N = 24;
  let edge = "", eyes = "", spokes = "";
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2, b = ((i + 1) / N) * Math.PI * 2, m = (a + b) / 2;
    edge += `${i ? "" : `M${polar(cx, cy, 142, a)}`}Q${polar(cx, cy, 166, m)} ${polar(cx, cy, 142, b)}`;
    eyes += circle(cx + 145 * Math.cos(m), cy + 145 * Math.sin(m), 3) + circle(cx + 140 * Math.cos(a), cy + 140 * Math.sin(a), 1.6);
    spokes += `M${polar(cx, cy, 118, a)}Q${polar(cx, cy, 142, a + 0.02)} ${polar(cx, cy, 134, m)}Q${polar(cx, cy, 142, b - 0.02)} ${polar(cx, cy, 118, b)}`;
  }
  s += `<path d="${edge}ZM${polar(cx, cy, 112, 0)}A112 112 0 1 0 ${polar(cx, cy, 112, Math.PI)}A112 112 0 1 0 ${polar(cx, cy, 112, 0)}Z" fill="#FFFDF7" stroke="${C.thread}" stroke-width="1.1" fill-rule="evenodd"/>`;
  s += `<path d="${edge}ZM${polar(cx, cy, 112, 0)}A112 112 0 1 0 ${polar(cx, cy, 112, Math.PI)}A112 112 0 1 0 ${polar(cx, cy, 112, 0)}Z" fill="url(#net)" fill-rule="evenodd"/>`;
  s += `<path d="${spokes}" fill="#FFFFFF" stroke="${C.thread}" stroke-width=".7"/><g fill="${C.cream}" stroke="${C.thread}" stroke-width=".55">${eyes}</g>`;
  s += circle(cx, cy, 117, `fill="none" stroke="${C.threadSoft}" stroke-width=".8"`);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    s += rosette(cx + 128 * Math.cos(a), cy + 128 * Math.sin(a), 8.5, 6);
  }
  for (let i = 0; i < 72; i++) s += pearl(cx + 107 * Math.cos((i / 72) * Math.PI * 2), cy + 107 * Math.sin((i / 72) * Math.PI * 2), i % 2 ? 2.4 : 3.6);
  s += circle(cx, cy, 99, `fill="none" stroke="url(#au)" stroke-width="1.6"`);
  file("medallion.svg", "0 0 320 320", PEARL + GOLD + mesh("net", 7, "#CDBA93", 0.45), s);
}

// Tulle: the net of the veil, a seamless tile with a few stitched dots.
{
  let s = "";
  for (let i = 0; i <= 40; i += 10) s += `M${i} 0L${i - 40} 40M${i} 0L${i + 40} 40M${i + 40} 0L${i} 40M${i - 40} 0L${i} 40`;
  const body = `<path d="${s}" stroke="#BFA878" stroke-width=".3" opacity=".55" fill="none"/>` + [[10, 10], [30, 30]].map(([x, y]) => circle(x, y, 1.3, `fill="#FFFFFF" stroke="#BFA878" stroke-width=".4"`)).join("");
  file("tulle.svg", "0 0 40 40", "", body, ` width="40" height="40"`);
}

// ───────────── pearls and gold ─────────────
// Three swags of pearls with a rosette at each gathering: divider and frame ornament.
{
  let s = strand(12, 10, 66, 52, 120, 12, 18, 3.4) + strand(120, 12, 180, 66, 240, 12, 22, 3.6) + strand(240, 12, 294, 52, 348, 10, 18, 3.4);
  s += strand(120, 12, 180, 42, 240, 12, 20, 2.2);
  s += rosette(12, 11, 9, 6) + rosette(120, 13, 11) + rosette(240, 13, 11) + rosette(348, 11, 9, 6);
  s += pearl(180, 45, 5.2) + pearl(180, 55, 3);
  file("pearls.svg", "0 0 360 62", PEARL, s);
}

// Two wedding rings in champagne gold, interlocked, one with a stone.
{
  const ring = (cx, cy, r, w) => circle(cx, cy, r, `fill="none" stroke="url(#au)" stroke-width="${w}"`)
    + circle(cx, cy, r + w / 2, `fill="none" stroke="#7E622F" stroke-width=".6"`) + circle(cx, cy, r - w / 2, `fill="none" stroke="#7E622F" stroke-width=".6"`)
    + `<path d="M${polar(cx, cy, r + 0.6, rad(196))}A${r1(r + 0.6)} ${r1(r + 0.6)} 0 0 1 ${polar(cx, cy, r + 0.6, rad(262))}" fill="none" stroke="#FFF8DF" stroke-width="1.6" stroke-linecap="round"/>`;
  let s = `<ellipse cx="100" cy="112" rx="66" ry="7" fill="#A8905F" opacity=".14"/>`;
  s += ring(78, 70, 36, 6.5) + ring(122, 70, 36, 5);
  // the first ring passes over the second once more: that is what interlocks them
  s += `<path d="M${polar(78, 70, 36, rad(18))}A36 36 0 0 1 ${polar(78, 70, 36, rad(68))}" fill="none" stroke="url(#au)" stroke-width="6.5"/>`;
  // the stone in its setting, and two four-point glints
  s += `<path d="M114 35L122 40 130 35" fill="none" stroke="#8A6C34" stroke-width="2"/><path d="M113 27L117 21H127L131 27 122 38Z" fill="#FFFFFF" stroke="#8A6C34" stroke-width=".9"/><path d="M113 27H131M117 21L120 27 122 38 124 27 127 21" fill="none" stroke="#B49C66" stroke-width=".55"/>`;
  const glint = (x, y, r) => `<path d="M${x} ${y - r}Q${x + r * 0.14} ${y - r * 0.14} ${x + r} ${y}Q${x + r * 0.14} ${y + r * 0.14} ${x} ${y + r}Q${x - r * 0.14} ${y + r * 0.14} ${x - r} ${y}Q${x - r * 0.14} ${y - r * 0.14} ${x} ${y - r}Z" fill="#C2A15C"/>`;
  s += glint(140, 18, 8) + glint(34, 40, 5) + glint(150, 34, 3.5);
  file("rings.svg", "0 0 200 124", GOLD, s);
}

// Cotton-ivory grain (tiled), very light.
writeFileSync(OUT + "paper.svg", `<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="3" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .5 0 0 0 0 .43 0 0 0 0 .3 0 0 0 .07 0"/></filter><rect width="220" height="220" filter="url(#n)"/></svg>`);
made.push("paper.svg");

let total = 0;
for (const name of made) {
  const size = statSync(OUT + name).size;
  total += size;
  console.log(`${name.padEnd(16)} ${(size / 1024).toFixed(1)} KB`);
}
console.log(`total            ${(total / 1024).toFixed(1)} KB`);
