// Bowtie «Bow or bow tie?» — original illustration generator (spec §10.22).
//
// A satin hair bow and a woven silk bow tie, ribbon swags, swiss dots, pinstripes and gold foil
// details. Everything is drawn from scratch with bezier outlines, gradients and seeded variation;
// nothing is traced or copied.
// Run:  node docs/design/templates-v2/generate-bowtie-art.mjs
// Output: public/templates/bowtie/*.svg

import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const OUT = fileURLToPath(new URL("../../../public/templates/bowtie/", import.meta.url));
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
const pt = ([x, y]) => `${r1(x)} ${r1(y)}`;
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const bez = (p, t) => {
  const a = mix(p[0], p[1], t), b = mix(p[1], p[2], t), c = mix(p[2], p[3], t);
  return mix(mix(a, b, t), mix(b, c, t), t);
};
const curve = (p) => `M${pt(p[0])}C${pt(p[1])} ${pt(p[2])} ${pt(p[3])}`;
const mirror = (w, body) => `<g transform="matrix(-1 0 0 1 ${w} 0)">${body}</g>`;

const stops = (list) => list.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? "" : ` stop-opacity="${a}"`}/>`).join("");
const linear = (id, list, x2 = 1, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops(list)}</linearGradient>`;
const radial = (id, list, cx = 0.4, cy = 0.35, r = 0.75) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops(list)}</radialGradient>`;

const satin = linear("satin", [[0, "#FBD3DE"], [0.22, "#F2A9BD"], [0.4, "#FFE3EA"], [0.58, "#E88BA6"], [0.78, "#F6B9CA"], [1, "#C9607F"]], 0.6, 1);
const satinDeep = linear("satinDeep", [[0, "#D26A88"], [0.5, "#B14B6B"], [1, "#92355A"]], 1, 0.6);
const tail = linear("tail", [[0, "#C9607F"], [0.3, "#F6B9CA"], [0.55, "#E88BA6"], [0.75, "#FCD9E2"], [1, "#DA7794"]], 0.4, 1);
const silk = linear("silk", [[0, "#4A63A8"], [0.3, "#26356B"], [0.55, "#34498A"], [0.8, "#1C2752"], [1, "#2D4079"]], 0.5, 1);
const silkDeep = linear("silkDeep", [[0, "#141D42"], [1, "#24336A"]], 1, 0.4);
const gold = linear("gold", [[0, "#8E6A22"], [0.3, "#E8CD86"], [0.5, "#B8913F"], [0.7, "#F5E3AE"], [1, "#8E6A22"]]);

// ───────────── the satin bow ─────────────
/** The left half of a bow, knot at (120,82). `strands` is the count of silk threads per fold. */
function bowHalf(strands, seed) {
  const rnd = rng(seed);
  const top = [[112, 72], [92, 36], [42, 6], [18, 36]];
  const side = [[18, 36], [-1, 60], [4, 104], [30, 118]];
  const bottom = [[112, 94], [88, 112], [58, 134], [30, 118]];
  const loop = `${curve(top)}C${pt(side[1])} ${pt(side[2])} ${pt(side[3])}C${pt(bottom[2])} ${pt(bottom[1])} ${pt(bottom[0])}Z`;
  const tailPath = "M112 90C98 122 72 166 40 196L68 188L80 214C104 182 118 140 130 98Z";
  let threads = "";
  for (let i = 1; i < strands; i++) {
    const t = i / strands;
    const end = bez(side, t);
    const line = [mix(top[0], bottom[0], t), mix(top[1], bottom[1], t), mix(top[2], bottom[2], t), end];
    const light = Math.sin(t * Math.PI * 3.3 + 0.6) > 0;
    threads += `<path d="${curve(line)}" stroke="${light ? "#FFF2F5" : "#A83F63"}" stroke-width="${r1(0.5 + rnd())}" opacity="${r1(0.12 + rnd() * 0.32)}"/>`;
  }
  let tailThreads = "";
  for (let i = 1; i < strands / 2; i++) {
    const t = i / (strands / 2);
    const from = mix([113, 92], [129, 98], t);
    const to = t < 0.7 ? mix([40, 196], [68, 188], t / 0.7) : mix([68, 188], [80, 214], (t - 0.7) / 0.3);
    tailThreads += `<path d="${curve([from, [from[0] - 14, from[1] + 34], [to[0] + 22, to[1] - 30], to])}" stroke="${i % 3 ? "#FFF2F5" : "#A83F63"}" stroke-width=".8" opacity="${r1(0.15 + rnd() * 0.3)}"/>`;
  }
  return `<path d="${tailPath}" fill="url(#tail)"/><g fill="none" stroke-linecap="round">${tailThreads}</g>`
    + `<path d="M108 96C96 128 76 162 50 188" fill="none" stroke="#fff" stroke-width=".8" stroke-dasharray="2.4 2.4" opacity=".75"/>`
    + `<path d="${loop}" fill="url(#satin)"/>`
    // the dark inside of the loop, seen between the two layers of ribbon
    + `<path d="M112 78C92 66 62 50 36 62C54 66 62 74 64 80C50 84 40 94 34 104C62 106 90 94 112 88Z" fill="url(#satinDeep)" opacity=".92"/>`
    + `<g fill="none" stroke-linecap="round">${threads}</g>`
    + `<path d="M22 40C40 18 74 24 94 48C74 34 44 30 22 40Z" fill="#fff" opacity=".55"/>`
    + `<path d="M30 112C52 122 80 110 102 96C86 118 54 132 30 112Z" fill="#fff" opacity=".28"/>`
    + `<path d="${loop}" fill="none" stroke="#B9506F" stroke-width=".8" opacity=".6"/>`
    + `<path d="M108 72C88 40 46 15 22 40C8 58 10 98 31 112" fill="none" stroke="#fff" stroke-width=".8" stroke-dasharray="2.4 2.4" opacity=".8"/>`;
}
const bowKnot = `<path d="M104 68Q120 60 136 68Q143 84 136 100Q120 108 104 100Q97 84 104 68Z" fill="url(#satin)"/>`
  + `<path d="M108 66Q114 84 108 101M132 66Q126 84 132 101" fill="none" stroke="#A83F63" stroke-width="2" opacity=".45"/>`
  + `<path d="M113 66Q117 80 114 98" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/>`
  + `<path d="M104 68Q120 60 136 68Q143 84 136 100Q120 108 104 100Q97 84 104 68Z" fill="none" stroke="#B9506F" stroke-width=".8"/>`;
const bowDefs = satin + satinDeep + tail;
const bow = (strands, seed = 3) => bowHalf(strands, seed) + mirror(240, bowHalf(strands, seed + 8)) + bowKnot;

// ───────────── the silk bow tie ─────────────
/** The left wing of a tie, knot at (120,75). `weave` is the distance between the woven stripes. */
function tieHalf(weave, seed) {
  const rnd = rng(seed);
  const wing = "M110 62C84 52 52 24 22 22C9 22 6 32 8 44C14 66 14 84 8 106C6 118 9 128 22 128C52 126 84 98 110 88Z";
  let lines = "";
  for (let x = -120; x < 120; x += weave) {
    lines += `<path d="M${r1(x)} 134L${r1(x + 112)} 16" stroke="#8FA6DC" stroke-width="${r1(weave * 0.22)}" opacity="${r1(0.28 + rnd() * 0.16)}"/>`
      + `<path d="M${r1(x + weave * 0.45)} 134L${r1(x + 112 + weave * 0.45)} 16" stroke="#C9A252" stroke-width=".6" opacity=".55"/>`;
  }
  let knit = "";
  for (let i = 0; i < Math.round(360 / weave); i++) knit += `<circle cx="${r1(10 + rnd() * 100)}" cy="${r1(24 + rnd() * 102)}" r=".8" fill="#C6D4F4" opacity="${r1(0.15 + rnd() * 0.35)}"/>`;
  return `<clipPath id="w${seed}"><path d="${wing}"/></clipPath>`
    + `<path d="${wing}" fill="url(#silk)"/><g clip-path="url(#w${seed})">${lines}${knit}`
    // gathers running into the knot, and the light on the folds
    + `<path d="M112 70C90 66 66 54 46 52C68 66 90 72 112 74Z" fill="#0E1533" opacity=".6"/>`
    + `<path d="M112 80C92 86 70 100 50 104C68 86 92 78 112 76Z" fill="#0E1533" opacity=".55"/>`
    + `<path d="M14 30C40 26 66 42 92 58C62 48 36 40 14 46Z" fill="#DCE6FF" opacity=".3"/>`
    + `<path d="M12 116C36 112 62 100 90 90C66 110 36 124 14 122Z" fill="#DCE6FF" opacity=".16"/></g>`
    + `<path d="${wing}" fill="none" stroke="#111A3D" stroke-width="1.4"/>`
    + `<path d="M104 66C82 56 52 29 24 28Q13 28 14 42C20 66 20 84 14 106Q12 122 24 122C50 120 80 96 104 85" fill="none" stroke="url(#gold)" stroke-width="1" stroke-dasharray="3 2.6"/>`;
}
const tieKnot = `<path d="M106 55Q120 50 134 55Q140 75 134 95Q120 100 106 95Q100 75 106 55Z" fill="url(#silk)" stroke="#111A3D" stroke-width="1.4"/>`
  + `<path d="M108 60Q116 75 108 90M132 60Q124 75 132 90" fill="none" stroke="#0E1533" stroke-width="2.4" opacity=".55"/>`
  + `<path d="M115 56Q119 70 116 92" fill="none" stroke="#B9C9F2" stroke-width="3" stroke-linecap="round" opacity=".45"/>`
  + `<path d="M110 58Q120 55 130 58M110 92Q120 95 130 92" fill="none" stroke="url(#gold)" stroke-width="1" stroke-dasharray="3 2.4"/>`;
const tieDefs = silk + silkDeep + gold;
const tie = (weave, seed = 5) => tieHalf(weave, seed) + mirror(240, tieHalf(weave, seed + 6)) + tieKnot;

// ───────────── files ─────────────
const files = {};
const svg = (name, w, h, body, extra = "") => {
  files[name] = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"${extra}>${body}</svg>`;
};

svg("bow", 240, 220, `<defs>${bowDefs}</defs>${bow(44)}`);
svg("tie", 240, 150, `<defs>${tieDefs}</defs>${tie(9)}`);
svg("bow-mini", 240, 220, `<defs>${bowDefs}</defs>${bow(12, 21)}`);
svg("tie-mini", 240, 150, `<defs>${tieDefs}</defs>${tie(22, 31)}`);
svg("duet", 320, 170, `<defs>${bowDefs}${tieDefs}</defs>`
  + `<g transform="translate(0 8) rotate(-8 90 70) scale(.68)">${bow(14, 41)}</g>`
  + `<g transform="translate(160 34) rotate(8 80 50) scale(.68)">${tie(18, 51)}</g>`
  + `<circle cx="160" cy="84" r="5" fill="url(#gold)"/><circle cx="160" cy="62" r="2.4" fill="url(#gold)"/><circle cx="160" cy="106" r="2.4" fill="url(#gold)"/>`);

// Ribbon swag along the top edge: pink satin draped from the left, navy silk from the right,
// with little bows, ties, pearls and buttons hanging on gold threads.
for (const [name, W, H, drops] of [["swag", 390, 112, 3], ["swag-wide", 1280, 118, 7]]) {
  const half = W / 2;
  const rnd = rng(17);
  const drape = (mirrored) => {
    const id = mirrored ? "silk" : "satin";
    const sag = 58;
    const top = [[0, 6], [half * 0.3, sag], [half * 0.7, sag * 0.9], [half, 12]];
    const low = [[0, 26], [half * 0.3, sag + 24], [half * 0.7, sag + 12], [half, 22]];
    let out = `<path d="${curve(top)}L${pt(low[3])}C${pt(low[2])} ${pt(low[1])} ${pt(low[0])}Z" fill="url(#${id})"/>`;
    for (let i = 1; i < 9; i++) {
      const t = i / 9;
      out += `<path d="${curve(top.map((p, k) => mix(p, low[k], t)))}" fill="none" stroke="${i % 2 ? "#fff" : mirrored ? "#0E1533" : "#A83F63"}" stroke-width=".8" opacity="${mirrored ? ".26" : ".4"}"/>`;
    }
    // thin second ribbon under the first
    out += `<path d="M0 34C${r1(half * .3)} ${sag + 40} ${r1(half * .72)} ${sag + 26} ${half} 20" fill="none" stroke="url(#gold)" stroke-width="1.4"/>`;
    for (let i = 0; i < drops; i++) {
      const t = (i + 0.6) / (drops + 0.5);
      const [x, y] = bez(low, t);
      const len = 8 + rnd() * 20;
      out += `<path d="M${r1(x)} ${r1(y - 2)}v${r1(len)}" stroke="#B8913F" stroke-width=".8"/>`;
      if (i % 2 === 0) {
        const s = 0.13;
        out += mirrored
          ? `<use href="#t" transform="translate(${r1(x - 120 * s)} ${r1(y + len - 75 * s + 4)}) scale(${s})"/>`
          : `<use href="#b" transform="translate(${r1(x - 120 * s)} ${r1(y + len - 82 * s + 4)}) scale(${s})"/>`;
      } else {
        out += mirrored
          ? `<g transform="translate(${r1(x)} ${r1(y + len + 4)})"><circle r="5.4" fill="#26356B" stroke="url(#gold)" stroke-width="1.2"/><path d="M-1.6-1.6h.1M1.6-1.6h.1M-1.6 1.6h.1M1.6 1.6h.1" stroke="#F5E3AE" stroke-width="1.3" stroke-linecap="round"/></g>`
          : `<circle cx="${r1(x)}" cy="${r1(y + len + 4)}" r="4.6" fill="url(#pearl)"/>`;
      }
    }
    return out;
  };
  svg(name, W, H, `<defs>${bowDefs}${tieDefs}${radial("pearl", [[0, "#FFFFFF"], [0.6, "#F7E3E6"], [1, "#C99BA6"]])}<g id="b">${bow(5, 61)}</g><g id="t">${tie(36, 63)}</g></defs>`
    + drape(false) + mirror(W, drape(true))
    + `<circle cx="${half}" cy="17" r="11" fill="url(#gold)"/><circle cx="${half}" cy="17" r="7.5" fill="none" stroke="#FFF6D8" stroke-width=".8"/>`);
}

// Divider: a gold rule with a little bow and a little tie.
svg("divider", 320, 48, `<defs>${bowDefs}${tieDefs}</defs>`
  + `<path d="M0 24H112M208 24H320" stroke="#B8913F" stroke-width="1"/><path d="M24 28H112M208 28H296" stroke="#B8913F" stroke-width=".5"/>`
  + `<g transform="translate(120 7) scale(.15)">${bow(6, 71)}</g><g transform="translate(166 12.8) scale(.15)">${tie(36, 73)}</g>`
  + `<path d="M160 18l3 6-3 6-3-6z" fill="url(#gold)"/>`);

// Tiles: swiss dots (blush side) and pinstripes (blue side).
svg("dots", 36, 36, `<g fill="#D9839C" opacity=".3"><circle cx="9" cy="9" r="1.8"/><circle cx="27" cy="27" r="1.8"/></g>`);
svg("stripes", 18, 18, `<path d="M4.5 0V18" stroke="#5E82B8" stroke-width=".9" opacity=".22"/><path d="M13.5 0V18" stroke="#5E82B8" stroke-width=".4" opacity=".2"/>`);
svg("paper", 120, 120, `<filter id="n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .35 0 0 0 0 .25 0 0 0 0 .3 0 0 0 .07 0"/></filter><rect width="120" height="120" filter="url(#n)"/>`);

// Footer scatter: tiny gold diamonds, pink and blue dots on navy.
{
  const rnd = rng(91);
  let out = "";
  for (let i = 0; i < 46; i++) {
    const x = r1(rnd() * 260), y = r1(rnd() * 260), c = ["#F2B3C4", "#9DBDE6", "#D8B566"][i % 3];
    out += i % 3 === 2 ? `<path d="M${x} ${y}l2.4 4-2.4 4-2.4-4z" fill="${c}" opacity=".6"/>` : `<circle cx="${x}" cy="${y}" r="${r1(1 + rnd() * 1.8)}" fill="${c}" opacity=".45"/>`;
  }
  svg("scatter", 260, 260, out);
}

let total = 0;
for (const [name, body] of Object.entries(files)) {
  writeFileSync(`${OUT}${name}.svg`, body);
  total += body.length;
  console.log(`${name}.svg ${(body.length / 1024).toFixed(1)} KB`);
}
console.log(`total ${(total / 1024).toFixed(1)} KB`);
