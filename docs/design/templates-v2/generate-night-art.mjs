// Night v2 «Lantern sky»: original art generator (TASK-ASTRON-TEMPLATES-003).
//
// Everything is constructed from simple geometry (circles, arcs, polygons, bezier strokes) and a
// seeded random generator. Nothing is traced or copied; no stock and no AI images.
// Run:  node docs/design/templates-v2/generate-night-art.mjs
// Output: public/templates/night/*.svg (committed; the app serves the files as static assets).

import { mkdirSync, writeFileSync, readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const OUT = fileURLToPath(new URL("../../../public/templates/night/", import.meta.url));
mkdirSync(OUT, { recursive: true });

const C = {
  ink: "#070A1F", night: "#0B0F2A", indigo: "#232C66", violet: "#4A3F82",
  gold: "#D9AF5E", goldLight: "#F7E2A6", goldDeep: "#9C7232", goldDark: "#5E431C",
  cream: "#FFF3D6", flame: "#FFC56B", ember: "#E98A3C",
};

let seed = 41;
const rnd = (a = 0, b = 1) => { seed = (seed * 48271) % 2147483647; return a + (seed / 2147483647) * (b - a); };
const r = (n) => Math.round(n * 10) / 10;
const rad = (d) => (d * Math.PI) / 180;
const polar = (cx, cy, radius, deg) => `${r(cx + radius * Math.cos(rad(deg)))} ${r(cy + radius * Math.sin(rad(deg)))}`;
const path = (d, fill, extra = "") => `<path d="${d}" fill="${fill}"${extra}/>`;
const line = (d, stroke, width, extra = "") => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}"${extra}/>`;
const dot = (x, y, radius, fill, extra = "") => `<circle cx="${r(x)}" cy="${r(y)}" r="${r(radius)}" fill="${fill}"${extra}/>`;
const spark = (x, y, s) => `M${r(x)} ${r(y - s)}Q${r(x + s * 0.12)} ${r(y - s * 0.12)} ${r(x + s)} ${r(y)}Q${r(x + s * 0.12)} ${r(y + s * 0.12)} ${r(x)} ${r(y + s)}Q${r(x - s * 0.12)} ${r(y + s * 0.12)} ${r(x - s)} ${r(y)}Q${r(x - s * 0.12)} ${r(y - s * 0.12)} ${r(x)} ${r(y - s)}Z`;
const stops = (list) => list.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? "" : ` stop-opacity="${a}"`}/>`).join("");
const radial = (id, list, extra = "") => `<radialGradient id="${id}"${extra}>${stops(list)}</radialGradient>`;
const linear = (id, list, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x2="${x2}" y2="${y2}">${stops(list)}</linearGradient>`;

function svg(name, w, h, body, attrs = "") {
  writeFileSync(OUT + name, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"${attrs}>${body}</svg>\n`);
}

/** Stars as a few grouped paths (small and cheap): zero-length round-capped segments are dots. */
function starfield(n, w, h, pick = () => [rnd(0, w), rnd(0, h)]) {
  const groups = [[0.8, C.cream, 0.45], [1.2, C.cream, 0.7], [1.6, C.goldLight, 0.85], [2.4, C.cream, 0.95]].map((g) => ({ g, d: "" }));
  for (let i = 0; i < n; i++) {
    const [x, y] = pick();
    const k = rnd();
    groups[k < 0.55 ? 0 : k < 0.83 ? 1 : k < 0.96 ? 2 : 3].d += `M${r(x)} ${r(y)}h0`;
  }
  return groups.map(({ g: [w_, c, o], d }) => line(d, c, w_, ` stroke-linecap="round" opacity="${o}"`)).join("");
}

// ───────────── sky: nebula washes, a milky way, stars and an engraved celestial chart (1200 × 860; a phone shows the middle) ─────────────
{
  const W = 1200, H = 860, O = 405; // O: left edge of the phone crop
  let s = `<defs>${radial("v", [[0, C.violet, 0.55], [1, C.violet, 0]])}${radial("i", [[0, "#2D4C9A", 0.5], [1, "#2D4C9A", 0]])}${radial("w", [[0, "#8E5A6E", 0.28], [1, "#8E5A6E", 0]])}</defs>`;
  const cloud = (x, y, rx, ry, id, turn = 0) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#${id})" transform="rotate(${turn} ${x} ${y})"/>`;
  s += `<g transform="translate(${O} 0)">`;
  s += cloud(60, 170, 210, 120, "v", -34) + cloud(330, 330, 190, 110, "i", -34) + cloud(200, 260, 300, 70, "v", -34) + cloud(70, 560, 190, 200, "i") + cloud(340, 690, 220, 130, "w");
  s += cloud(-250, 330, 260, 170, "i", -20) + cloud(640, 170, 250, 160, "v", -30) + cloud(690, 560, 200, 220, "i") + cloud(-270, 700, 260, 160, "v") + "</g>";
  // the milky way: dense dust along a slanted band
  s += starfield(820, W, H, () => { const x = rnd(-220, 620); return [O + x, 420 - x * 0.66 + (rnd() + rnd() + rnd() - 1.5) * 90]; });
  s += starfield(520, W, H);
  // engraved chart behind the moon: fine circles, a tick ring and an ecliptic
  const cx = O + 195, cy = 150;
  let chart = "";
  for (const [radius, dash] of [[112, ""], [118, ""], [160, "1 5"], [206, ""]]) chart += `<circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="${C.gold}" stroke-width=".7"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
  let ticks = "";
  for (let a = 0; a < 360; a += 4) ticks += `M${polar(cx, cy, 112, a)}L${polar(cx, cy, a % 20 ? 115 : 118, a)}`;
  chart += line(ticks, C.gold, 0.7);
  chart += `<ellipse cx="${cx}" cy="${cy}" rx="206" ry="74" fill="none" stroke="${C.gold}" stroke-width=".7" transform="rotate(-24 ${cx} ${cy})"/>`;
  for (const a of [28, 154, 212, 322]) chart += dot(cx + 160 * Math.cos(rad(a)), cy + 160 * Math.sin(rad(a)), 2.4, C.goldLight);
  s += `<g opacity=".3">${chart}</g>`;
  let sparks = "";
  for (const [x, y, z] of [[36, 262, 6], [356, 236, 8], [24, 430, 4], [368, 486, 5], [44, 652, 7], [346, 610, 4], [322, 40, 4], [120, 24, 3], [300, 770, 5]]) sparks += spark(O + x, y, z);
  for (let i = 0; i < 22; i++) sparks += spark(i % 2 ? rnd(20, O - 20) : rnd(O + 420, W - 20), rnd(20, 640), rnd(3, 7));
  s += path(sparks, C.goldLight, ` opacity=".9"`);
  svg("sky.svg", W, H, s, ` preserveAspectRatio="xMidYMin slice"`);
}

// ───────────── a quiet repeating star tile for the page body (320 × 480) ─────────────
{
  const inner = (n) => () => [rnd(3, n - 3), rnd(3, 477)];
  let s = starfield(130, 320, 480, inner(320));
  let sparks = "";
  for (let i = 0; i < 5; i++) sparks += spark(rnd(12, 308), rnd(12, 468), rnd(2.5, 4.5));
  s += path(sparks, C.gold, ` opacity=".8"`);
  svg("stars.svg", 320, 480, s);
}

// ───────────── the gold-leaf crescent (240 × 240) ─────────────
{
  // outer circle (116,120 r96) bitten by (160,94 r84)
  const meet = (() => {
    const [x0, y0, a, x1, y1, b] = [116, 120, 96, 160, 94, 84];
    const d = Math.hypot(x1 - x0, y1 - y0), l = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(a * a - l * l);
    const px = x0 + (l * (x1 - x0)) / d, py = y0 + (l * (y1 - y0)) / d;
    return [[r(px + (h * (y1 - y0)) / d), r(py - (h * (x1 - x0)) / d)], [r(px - (h * (y1 - y0)) / d), r(py + (h * (x1 - x0)) / d)]];
  })();
  const [p, q] = meet[0][1] < meet[1][1] ? meet : [meet[1], meet[0]];
  const moon = `M${p}A96 96 0 1 0 ${q}A84 84 0 0 1 ${p}Z`;
  let s = `<defs><clipPath id="m"><path d="${moon}"/></clipPath>${linear("g", [[0, C.goldLight], [0.4, C.gold], [0.75, C.goldDeep], [1, "#C99A4E"]], 1, 1)}${radial("h", [[0.55, C.flame, 0.3], [1, C.flame, 0]])}</defs>`;
  s += `<circle cx="112" cy="122" r="118" fill="url(#h)"/>`;
  s += path(moon, "url(#g)");
  // gold leaf: overlapping irregular squares, each catching the light differently
  const leaf = { "#FFF0BD": "", "#F1CE7C": "", "#B68A3F": "", "#8C6428": "" };
  const tones = Object.keys(leaf);
  for (let gy = 14; gy < 228; gy += 17) {
    for (let gx = 6; gx < 222; gx += 17) {
      const x = gx + rnd(-7, 7), y = gy + rnd(-7, 7), w = rnd(11, 17), turn = rnd(0, 90), sides = rnd() < 0.5 ? 5 : 6;
      const pts = Array.from({ length: sides }, (_, i) => polar(x, y, w * rnd(0.65, 1.2), turn + (i * 360) / sides));
      leaf[tones[Math.floor(rnd(0, 4))]] += `M${pts.join("L")}Z`;
    }
  }
  let inside = tones.map((tone) => path(leaf[tone], tone, ` opacity=".27"`)).join("");
  // cracks between the leaves and bright crumbs of gilding
  let cracks = "", crumbs = "";
  for (let i = 0; i < 90; i++) cracks += `M${r(rnd(20, 210))} ${r(rnd(24, 216))}l${r(rnd(-7, 7))} ${r(rnd(-7, 7))}l${r(rnd(-5, 5))} ${r(rnd(-5, 5))}`;
  for (let i = 0; i < 260; i++) crumbs += `M${r(rnd(20, 214))} ${r(rnd(24, 216))}h0`;
  inside += line(cracks, C.goldDark, 0.6, ` opacity=".7"`) + line(crumbs, C.cream, 1.3, ` stroke-linecap="round" opacity=".75"`);
  // shade toward the inner edge
  inside += `<circle cx="160" cy="94" r="90" fill="none" stroke="${C.goldDark}" stroke-width="14" opacity=".35"/>`;
  s += `<g clip-path="url(#m)">${inside}</g>`;
  s += line(`M${q}A96 96 0 1 1 ${p}`, C.cream, 1.4, ` opacity=".8"`);
  // fine engraved hatching along the belly
  let hatch = "";
  for (let a = 96; a <= 204; a += 4.5) hatch += `M${polar(116, 120, 90, a)}L${polar(116, 120, 80 + Math.abs(150 - a) / 9, a)}`;
  s += line(hatch, C.goldDark, 0.8, ` opacity=".6" stroke-linecap="round"`);
  // two little stars on threads from the upper horn
  const [hx, hy] = p;
  s += line(`M${hx - 1} ${hy + 1}V${hy + 66}M${r(hx - 22)} ${r(hy - 6)}V${hy + 34}`, C.gold, 0.8);
  s += path(spark(hx - 1, hy + 76, 11) + spark(hx - 22, hy + 41, 7), C.goldLight);
  svg("moon.svg", 240, 240, s);
}

// ───────────── hanging lanterns (100 × 180); the top ring sits at y = 0 ─────────────
const metal = linear("m", [[0, C.goldDark], [0.3, C.goldLight], [0.55, C.gold], [1, C.goldDark]], 1, 0);
const glass = radial("g", [[0, C.cream], [0.35, C.flame], [0.75, C.ember, 0.9], [1, "#8A3D2A", 0.85]], ` cx=".5" cy=".58" r=".62"`);
const hang = () => `<circle cx="50" cy="9" r="7" fill="none" stroke="url(#m)" stroke-width="3"/>` + line("M50 16V26", C.gold, 2.5);
const flame = (y) => path(`M50 ${y - 17}C58 ${y - 5} 59 ${y + 6} 50 ${y + 9}C41 ${y + 6} 42 ${y - 5} 50 ${y - 17}Z`, C.cream) + dot(50, y + 14, 3, C.goldDark);
/** Punched tracery: small diamonds along a horizontal line. */
const punched = (x0, x1, y, step, s) => { let d = ""; for (let x = x0; x <= x1; x += step) d += `M${r(x)} ${y - s}l${s * 0.7} ${s}l${r(-s * 0.7)} ${s}l${r(-s * 0.7)} ${-s}z`; return path(d, C.night, ` opacity=".75"`); };

// a: the tall pointed lantern
{
  let s = `<defs>${metal}${glass}</defs>` + hang();
  s += path("M50 24C54 34 66 40 82 56H18C34 40 46 34 50 24Z", "url(#m)") + punched(34, 66, 49, 8, 3.5);
  s += path("M14 56H86V64H14Z", "url(#m)");
  s += path("M20 64H80L74 134H26Z", "url(#g)") + flame(108);
  // lattice in front of the glass
  s += line("M20 64L26 134M80 64L74 134M37 64L40 134M63 64L60 134", "url(#m)", 2.6);
  s += line("M20 84C28 68 33 68 37 84C43 68 57 68 63 84C67 68 72 68 80 84M23 116C30 130 34 130 39 116C45 130 55 130 61 116C66 130 70 130 77 116", C.goldDeep, 1.6);
  s += path("M22 134H78V142H22Z", "url(#m)") + path("M28 142H72L60 158H40Z", "url(#m)") + punched(40, 60, 149, 7, 3);
  s += path("M45 158H55L50 170Z", "url(#m)") + dot(50, 173, 3.5, C.gold);
  svg("lantern-a.svg", 100, 180, s);
}
// b: the round one, ribbed like a pomegranate of light
{
  let s = `<defs>${metal}${glass}</defs>` + hang();
  s += path("M34 40Q50 22 66 40V46H34Z", "url(#m)");
  s += path("M50 44C86 46 92 74 90 90C88 122 66 138 50 138C34 138 12 122 10 90C8 74 14 46 50 44Z", "url(#g)") + flame(96);
  s += line("M50 44C26 62 24 118 50 138M50 44C74 62 76 118 50 138M50 44C4 56 2 118 50 138M50 44C96 56 98 118 50 138M50 44V72M50 118V138", "url(#m)", 2.4);
  s += line("M12 90Q50 106 88 90", "url(#m)", 4) + punched(22, 78, 96, 11, 3);
  s += path("M36 136H64V144H36Z", "url(#m)") + path("M42 144H58L50 156Z", "url(#m)");
  s += line("M44 156L40 176M50 156V178M56 156L60 176", C.gold, 1.6);
  svg("lantern-b.svg", 100, 180, s);
}
// c: the star lantern
{
  let s = `<defs>${metal}${glass}</defs>` + hang() + line("M50 24V36", C.gold, 2);
  const pts = Array.from({ length: 16 }, (_, i) => polar(50, 92, i % 2 ? 27 : 56 - (i % 4 ? 12 : 0), -90 + i * 22.5));
  s += path(`M${pts.join("L")}Z`, "url(#g)", ` stroke="url(#m)" stroke-width="3" stroke-linejoin="round"`);
  s += line(pts.filter((_, i) => i % 2 === 0).map((pt) => `M50 92L${pt}`).join(""), C.goldDeep, 1.4);
  s += dot(50, 92, 15, C.cream, ` opacity=".9" stroke="${C.goldDeep}" stroke-width="2.5"`) + path(spark(50, 92, 10), C.ember);
  s += line("M50 148V166", C.gold, 1.6) + dot(50, 170, 4, C.gold);
  svg("lantern-c.svg", 100, 180, s);
}

// ───────────── horizon: hills, poplars, a garden with lamps (1200 × 220) ─────────────
{
  const W = 1200, H = 220;
  let s = `<defs>${linear("f", [[0, "#2A2F66"], [1, "#171C47"]])}${radial("l", [[0, C.flame, 0.75], [1, C.flame, 0]])}</defs>`;
  const hills = (base, amp, step) => { let d = `M0 ${H}V${base}`; for (let x = 0; x < W; x += step) d += `q${step / 2} ${r(rnd(-amp, amp * 0.3))} ${step} 0`; return `${d}V${H}Z`; };
  s += path(hills(128, 62, 150), "url(#f)");
  const poplar = (x, base, h, w) => `M${r(x)} ${r(base - h)}C${r(x + w * 0.5)} ${r(base - h * 0.78)} ${r(x + w)} ${r(base - h * 0.42)} ${r(x + w * 0.45)} ${r(base - h * 0.08)}L${r(x + 2)} ${base - 4}V${base + 8}H${r(x - 2)}V${base - 4}L${r(x - w * 0.45)} ${r(base - h * 0.08)}C${r(x - w)} ${r(base - h * 0.42)} ${r(x - w * 0.5)} ${r(base - h * 0.78)} ${r(x)} ${r(base - h)}Z`;
  let trees = "", leaves = "";
  // taller groups toward the sides of a phone crop, low in the middle
  for (const [x, h] of [[30, 84], [62, 112], [150, 70], [238, 120], [270, 92], [348, 68], [424, 128], [452, 150], [482, 100], [520, 52], [690, 56], [724, 104], [752, 146], [786, 120], [868, 72], [950, 126], [980, 88], [1068, 72], [1140, 116], [1170, 80]]) {
    trees += poplar(x, 184, h, h * 0.13);
    for (let i = 0; i < 9; i++) { const t = rnd(0.12, 0.85); leaves += `M${r(x + rnd(-h * 0.06, h * 0.06) * t)} ${r(184 - h * (1 - t * 0.9))}l${r(rnd(-2, 2))} ${r(rnd(4, 8))}`; }
  }
  s += path(trees, "#0C1030") + line(leaves, "#3A4180", 1, ` stroke-linecap="round" opacity=".7"`);
  // the near garden
  let bushes = "";
  for (let x = -10; x < W + 20; x += rnd(16, 30)) bushes += `M${r(x - 22)} 220V${r(rnd(180, 196))}a${r(rnd(16, 24))} ${r(rnd(11, 17))} 0 0 1 44 0V220Z`;
  s += path(bushes, "#070A1F");
  let lamps = "", glows = "";
  for (let x = 40; x < W; x += rnd(52, 96)) { const y = rnd(182, 204); glows += dot(x, y, rnd(9, 15), "url(#l)"); lamps += `M${r(x)} ${r(y)}h0`; }
  s += glows + line(lamps, C.cream, 3.2, ` stroke-linecap="round"`);
  svg("horizon.svg", W, H, s);
}

// ───────────── astrolabe ring for the date and the closing monogram (240 × 240) ─────────────
{
  let s = "";
  for (const [radius, w, o] of [[117, 1.4, 0.9], [108, 0.7, 0.8], [90, 0.7, 0.55]]) s += `<circle cx="120" cy="120" r="${radius}" fill="none" stroke="${C.gold}" stroke-width="${w}" opacity="${o}"/>`;
  let ticks = "";
  for (let a = 0; a < 360; a += 5) ticks += `M${polar(120, 120, 108, a)}L${polar(120, 120, a % 30 ? 112 : 117, a)}`;
  s += line(ticks, C.gold, 0.8);
  s += `<circle cx="120" cy="120" r="99" fill="none" stroke="${C.gold}" stroke-width="1.6" stroke-dasharray="0 8" stroke-linecap="round" opacity=".7"/>`;
  s += path([0, 90, 180, 270].map((a) => spark(...polar(120, 120, 112.5, a - 90).split(" ").map(Number), 8)).join(""), C.goldLight);
  svg("astrolabe.svg", 240, 240, s);
}

// ───────────── divider: moon phases on a thread (240 × 24) ─────────────
{
  let s = line("M0 12H62M178 12H240", C.gold, 0.8);
  s += path(spark(68, 12, 5) + spark(172, 12, 5), C.goldLight);
  s += line("M96 5.5A6.5 6.5 0 1 0 96 18.500A9 9 0 0 1 96 5.5Z", C.gold, 1) + path("M96 5.5A6.5 6.5 0 1 0 96 18.500A9 9 0 0 1 96 5.5Z", C.gold);
  s += dot(120, 12, 8, C.goldLight) + dot(117, 10, 1.6, C.goldDeep) + dot(123, 14, 1.1, C.goldDeep);
  s += path("M144 5.500A6.5 6.500 0 1 1 144 18.500A9 9 0 0 0 144 5.500Z", C.gold);
  svg("divider.svg", 240, 24, s);
}

let raw = 0, gz = 0;
for (const file of readdirSync(OUT)) { const data = readFileSync(OUT + file); raw += data.length; gz += gzipSync(data).length; console.log(file, data.length, gzipSync(data).length); }
console.log("total", raw, gz);
