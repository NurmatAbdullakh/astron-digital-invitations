// Atlas «Margilan silk» — original ikat art generator (TASK-ASTRON-TEMPLATE-ATLAS-001).
//
// Khan-atlas and adras are warp-dyed: the pattern is tied and dyed on the threads before weaving,
// so every warp thread slips a little along its length and each edge turns into a soft comb.
// This script reproduces that technique, not any existing cloth: simple shapes (lozenges, horn
// curls, combs) are sampled thread by thread and every thread is shifted by its own offset.
// Nothing is traced or copied from existing artwork.
// Run:  node docs/design/templates-v2/generate-atlas-art.mjs
// Output: public/templates/atlas/*.svg (committed; the app serves the files as static assets).

import { mkdirSync, writeFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";

const OUT = fileURLToPath(new URL("../../../public/templates/atlas/", import.meta.url));
mkdirSync(OUT, { recursive: true });

const C = {
  pom: "#8E1830", pomDeep: "#5A0F20", night: "#330813", rose: "#C2405A",
  saffron: "#E8A21E", saffronLight: "#F6C85A", emerald: "#0F6B4F", emeraldDeep: "#0A4636",
  ivory: "#F6EBD3", paper: "#FFFAF0",
  gold: "#C29A4B", goldLight: "#E8CD8A", goldDeep: "#8A6A2A",
};

const r = (n) => Math.round(n);
const r1 = (n) => Math.round(n * 10) / 10;
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function save(name, w, h, body, attrs = "") {
  writeFileSync(OUT + name, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"${attrs}>${body}</svg>\n`);
}

// ───────────── shapes (polygons) ─────────────
const lozenge = (cx, cy, w, h, round = 1) => {
  // round < 1 pinches the sides (a pointed ikat leaf), > 1 swells them into an almond.
  const pts = [];
  for (let i = 0; i < 48; i++) {
    const t = (i / 48) * Math.PI * 2;
    const c = Math.cos(t), s = Math.sin(t);
    const e = 2 / round;
    pts.push([cx + Math.sign(c) * Math.abs(c) ** e * (w / 2), cy + Math.sign(s) * Math.abs(s) ** e * (h / 2)]);
  }
  return pts;
};
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
/** A thick tapering curl (qoʻchqor shoxi, the ram's horn) as a polygon. */
function horn(cx, cy, radius, width, from, sweep, shrink = 0.62) {
  const outer = [], inner = [];
  for (let i = 0; i <= 40; i++) {
    const k = i / 40;
    const a = ((from + sweep * k) * Math.PI) / 180;
    const rr = radius * (1 - shrink * k);
    const half = (width / 2) * (1 - 0.65 * k);
    outer.push([cx + Math.cos(a) * (rr + half), cy + Math.sin(a) * (rr + half)]);
    inner.push([cx + Math.cos(a) * (rr - half), cy + Math.sin(a) * (rr - half)]);
  }
  return outer.concat(inner.reverse());
}
/** Vertical intervals of a polygon at x. */
function scan(poly, x) {
  const ys = [];
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i];
    const [x2, y2] = poly[(i + 1) % poly.length];
    if ((x1 <= x && x2 > x) || (x2 <= x && x1 > x)) ys.push(y1 + ((x - x1) / (x2 - x1)) * (y2 - y1));
  }
  ys.sort((a, b) => a - b);
  const out = [];
  for (let i = 0; i + 1 < ys.length; i += 2) out.push([ys[i], ys[i + 1]]);
  return out;
}

/**
 * A warp: thread width, the tile size and one slip per thread. The same slip is shared by every
 * colour on that thread, as on a real loom; wrapX / wrapY keep the tile seamless.
 */
function warp({ W, H, thread, slip, seed, wrapY = true }) {
  const rnd = rng(seed);
  const count = Math.ceil(W / thread);
  const offsets = Array.from({ length: count }, (_, i) => Math.sin((i / count) * Math.PI * 2 * 7) * slip * 0.35 + (rnd() - 0.5) * slip * 1.6);
  /** Paints shapes of one colour: the solid run of each thread plus a faint bleeding tip at both ends. */
  return function paint(color, shapes, { tip = slip * 1.3, opacity = 1 } = {}) {
    let solid = "", bleed = "";
    for (let i = 0; i < count; i++) {
      const x = i * thread;
      const w = Math.min(thread, W - x);
      const add = (target, y, h) => {
        let d = "";
        for (const shift of wrapY ? [-H, 0, H] : [0]) {
          const a = Math.max(0, y + shift), b = Math.min(H, y + h + shift);
          if (b - a >= 0.5) d += `M${r1(x)} ${r(a)}h${r1(w)}v${Math.max(1, r(b) - r(a))}h-${r1(w)}z`;
        }
        if (target === "solid") solid += d; else bleed += d;
      };
      for (const shape of shapes) {
        for (const wrap of [-W, 0, W]) {
          for (const [y1, y2] of scan(shape, x + w / 2 - wrap)) {
            const a = y1 + offsets[i], b = y2 + offsets[i];
            add("solid", a, b - a);
            if (tip) {
              const up = tip * (0.3 + rnd()), down = tip * (0.3 + rnd());
              add("bleed", a - up, up);
              add("bleed", b, down);
            }
          }
        }
      }
    }
    const o = opacity < 1 ? ` fill-opacity="${opacity}"` : "";
    return (solid ? `<path fill="${color}"${o} d="${solid}"/>` : "") + (bleed ? `<path fill="${color}" fill-opacity="${r1(opacity * 0.45 * 10) / 10}" d="${bleed}"/>` : "");
  };
}

/** Faint darker and lighter threads over the whole cloth: the grain of the silk. */
function grain(W, H, thread, seed) {
  const rnd = rng(seed);
  let dark = "", light = "";
  for (let x = 0; x < W; x += thread) {
    const v = rnd();
    const d = `M${r1(x)} 0h1v${H}h-1z`;
    if (v < 0.3) dark += d; else if (v > 0.78) light += d;
  }
  return `<path fill="#1C0309" fill-opacity=".2" d="${dark}"/><path fill="#FFE7C2" fill-opacity=".13" d="${light}"/>`;
}

// ───────────── silk.svg — the khan-atlas length (seamless both ways) ─────────────
{
  const W = 200, H = 520;
  const paint = warp({ W, H, thread: 2.5, slip: 9, seed: 7 });
  let s = `<path fill="${C.pom}" d="M0 0H${W}V${H}H0z"/>`;

  // Side stripes (they meet across the tile edge): emerald with saffron selvedges and ivory seeds.
  s += paint(C.night, [rect(-27, 0, 54, H)], { tip: 0 });
  s += paint(C.emerald, [rect(-19, 0, 38, H)], { tip: 0 });
  s += paint(C.saffron, [rect(-24, 0, 4, H), rect(20, 0, 4, H)], { tip: 0 });
  const seeds = [], cores = [];
  for (let y = 33; y < H; y += 65) {
    seeds.push(lozenge(0, y, 30, 40));
    cores.push(lozenge(0, y, 12, 18));
  }
  s += paint(C.ivory, seeds) + paint(C.pom, cores, { tip: 4 });

  // The great medallion: nested lozenges, saffron to the pomegranate heart.
  const m = (w, h, round) => lozenge(100, 142, w, h, round);
  s += paint(C.night, [m(140, 262, 1.05)]);
  s += paint(C.saffron, [m(126, 238, 1.05)]);
  s += paint(C.ivory, [m(100, 190, 1.05)]);
  s += paint(C.emerald, [m(76, 148, 1.1)]);
  s += paint(C.saffronLight, [m(52, 104, 0.9)]);
  s += paint(C.pom, [m(36, 76, 1)]);
  s += paint(C.ivory, [m(14, 34, 1)], { tip: 6 });

  // Ram's horns around an ivory comb (taroq): the second motif.
  const curls = (dy, flip) => [
    horn(70, 392 + dy, 28, 17, flip ? 20 : -20, flip ? 290 : -290),
    horn(130, 392 + dy, 28, 17, flip ? 160 : 200, flip ? -290 : 290),
  ];
  s += paint(C.night, [lozenge(100, 392, 132, 190, 1.5)], { opacity: 0.55 });
  s += paint(C.ivory, [...curls(-38, false), ...curls(38, true)], { tip: 6 });
  s += paint(C.saffron, [lozenge(100, 392, 40, 156, 0.8)]);
  s += paint(C.emeraldDeep, [lozenge(100, 392, 20, 112, 1)], { tip: 6 });
  s += paint(C.ivory, [rect(98, 350, 4, 84)], { tip: 3 });
  // Small buds between the two motifs.
  s += paint(C.saffron, [lozenge(48, 270, 22, 46), lozenge(152, 270, 22, 46), lozenge(48, 6, 22, 46), lozenge(152, 6, 22, 46)]);
  s += paint(C.rose, [lozenge(48, 270, 8, 22), lozenge(152, 270, 8, 22), lozenge(48, 6, 8, 22), lozenge(152, 6, 8, 22)], { tip: 3 });
  s += grain(W, H, 2.5, 11);
  save("silk.svg", W, H, s);
}

// ───────────── band.svg — a narrow ribbon of the same silk (seamless along x) ─────────────
{
  const W = 160, H = 36;
  const paint = warp({ W, H, thread: 2.5, slip: 2.4, seed: 23, wrapY: false });
  let s = `<path fill="${C.pom}" d="M0 0H${W}V${H}H0z"/>`;
  s += paint(C.saffron, [lozenge(40, 18, 62, 30)], { tip: 2 });
  s += paint(C.ivory, [lozenge(40, 18, 40, 20)], { tip: 1.6 });
  s += paint(C.pomDeep, [lozenge(40, 18, 18, 11)], { tip: 1 });
  s += paint(C.emerald, [lozenge(120, 18, 52, 28, 0.85)], { tip: 2 });
  s += paint(C.ivory, [lozenge(120, 18, 20, 14)], { tip: 1.4 });
  s += paint(C.saffron, [lozenge(0, 18, 14, 22), lozenge(80, 18, 14, 22)], { tip: 1.4 });
  s += grain(W, H, 2.5, 5);
  s += `<path fill="${C.night}" d="M0 0H${W}V3H0zM0 33H${W}V36H0z"/><path fill="${C.gold}" d="M0 3H${W}V4H0zM0 32H${W}V33H0z"/>`;
  save("band.svg", W, H, s);
}

// ───────────── fray.svg — the card's edge: ivory threads running into the silk (seamless x) ─────────────
{
  const W = 160, H = 26;
  const rnd = rng(41);
  let full = "", soft = "";
  for (let x = 0; x < W; x += 2) {
    const len = 3 + rnd() * rnd() * 14 + (Math.sin((x / W) * Math.PI * 8) + 1) * 2;
    full += `M${x} 2h1.7v${r1(len * 0.62)}h-1.7z`;
    soft += `M${x} 2h1.3v${r1(Math.min(H - 4, len * 1.1))}h-1.3z`;
  }
  save("fray.svg", W, H, `<path fill="${C.paper}" fill-opacity=".55" d="${soft}"/><path fill="${C.paper}" d="${full}"/>`);
}

// ───────────── medallion.svg — ikat rosette inside gold hairlines (crest and monogram frame) ─────────────
{
  const W = 160, H = 160;
  const paint = warp({ W, H, thread: 2.5, slip: 2.6, seed: 61, wrapY: false });
  const diamond = (s) => lozenge(80, 80, s, s, 1.12);
  let s = `<path fill="${C.paper}" d="M80 1L159 80 80 159 1 80z"/>`;
  s += paint(C.pom, [diamond(132)]);
  s += paint(C.saffron, [diamond(108)], { tip: 2.4 });
  s += paint(C.emerald, [diamond(88)], { tip: 2.4 });
  s += paint(C.paper, [diamond(66)], { tip: 2 });
  // Points of the compass: four small buds.
  s += paint(C.pom, [lozenge(80, 20, 9, 16), lozenge(80, 140, 9, 16), lozenge(20, 80, 16, 9), lozenge(140, 80, 16, 9)], { tip: 1.5 });
  s += `<g fill="none" stroke="${C.gold}"><path stroke-width="1.6" d="M80 2L158 80 80 158 2 80z"/><path stroke-width=".8" d="M80 9L151 80 80 151 9 80z"/><circle cx="80" cy="80" r="27" stroke-width=".8"/></g>`;
  save("medallion.svg", W, H, s);
}

// ───────────── rule.svg — gold hairline with a small woven diamond ─────────────
{
  const s = `<g fill="none" stroke="${C.gold}"><path stroke-width="1" d="M2 12H88M132 12H218"/><path stroke-width=".7" d="M26 16H88M132 16H194"/><path stroke-width="1.2" d="M110 1L123 12 110 23 97 12z"/></g>`
    + `<path fill="${C.pom}" d="M110 5L118 12 110 19 102 12z"/><path fill="${C.saffron}" d="M110 9L113.5 12 110 15 106.5 12z"/>`
    + `<path fill="${C.emerald}" d="M92 9l3 3-3 3-3-3zM128 9l3 3-3 3-3-3z"/><path fill="${C.gold}" d="M2 10l2 2-2 2-2-2zM218 10l2 2-2 2-2-2z"/>`;
  save("rule.svg", 220, 24, s);
}

// ───────────── tassel.svg — a silk popuk on a twisted cord ─────────────
{
  const rnd = rng(83);
  let s = `<path fill="none" stroke="${C.gold}" stroke-width="2" d="M30 0V54"/><path fill="none" stroke="${C.goldDeep}" stroke-width="2" stroke-dasharray="3 4" d="M30 0V54"/>`;
  s += `<path fill="${C.saffron}" d="M30 34l7 9-7 9-7-9z"/><path fill="${C.goldLight}" d="M30 38l3 5-3 5-3-5z"/>`;
  const strands = [["#5A0F20", ""], ["#B8243F", ""], ["#E8A21E", ""]].map(([color]) => ({ color, d: "" }));
  for (let i = 0; i < 46; i++) {
    const k = i / 45 - 0.5;
    const end = 130 + rnd() * 18 - Math.abs(k) * 16;
    const strand = strands[rnd() < 0.2 ? 2 : rnd() < 0.55 ? 0 : 1];
    strand.d += `M${r1(30 + k * 10)} 66Q${r1(30 + k * 26)} 92 ${r1(30 + k * 36 + (rnd() - 0.5) * 4)} ${r(end)}`;
  }
  s += strands.map((strand) => `<path fill="none" stroke="${strand.color}" stroke-width="1.5" stroke-linecap="round" d="${strand.d}"/>`).join("");
  s += `<ellipse cx="30" cy="61" rx="9" ry="10" fill="${C.pom}"/><path fill="none" stroke="${C.goldLight}" stroke-width="1.6" d="M22 58q8 4 16 0M21 63q9 5 18 0M24 69q6 3 12 0"/>`;
  save("tassel.svg", 60, 150, s);
}

// ───────────── paper.svg — silk-paper grain for the ivory card ─────────────
save("paper.svg", 180, 180, `<filter id="g" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9 .25" numOctaves="3" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .45 0 0 0 0 .3 0 0 0 0 .14 0 0 0 .1 0"/></filter><rect width="180" height="180" filter="url(#g)"/>`);

let total = 0;
for (const name of ["silk", "band", "fray", "medallion", "rule", "tassel", "paper"]) {
  const size = statSync(`${OUT}${name}.svg`).size;
  total += size;
  console.log(`${name}.svg ${(size / 1024).toFixed(1)} KB`);
}
console.log(`total ${(total / 1024).toFixed(1)} KB`);
