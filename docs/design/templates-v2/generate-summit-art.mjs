// Summit v2 «Саммит»: original art generator (TASK-ASTRON-TEMPLATES-003).
//
// An invented skyline, an invented atrium seen from below and drafting ornaments, all built from
// simple geometry and a seeded random generator. No real building, logo or brand is depicted;
// nothing is traced or copied; no stock and no AI images.
// Run:  node docs/design/templates-v2/generate-summit-art.mjs
// Output: public/templates/summit/*.svg (committed; the app serves the files as static assets).

import { mkdirSync, writeFileSync, readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const OUT = fileURLToPath(new URL("../../../public/templates/summit/", import.meta.url));
mkdirSync(OUT, { recursive: true });

const C = { night: "#101216", graphite: "#1A1D23", slate: "#2A2F38", steel: "#3B424E", gold: "#D9C08C", light: "#F6E9C6", deep: "#8C7348" };

let seed = 41;
const rnd = (a = 0, b = 1) => { seed = (seed * 48271) % 2147483647; return a + (seed / 2147483647) * (b - a); };
const r = (n) => Math.round(n * 10) / 10;
const rad = (d) => (d * Math.PI) / 180;
const at = (x, y, radius, deg) => [x + radius * Math.cos(rad(deg)), y + radius * Math.sin(rad(deg))];
const p = ([x, y]) => `${r(x)} ${r(y)}`;
const poly = (pts) => `M${pts.map(p).join("L")}Z`;
const path = (d, fill, extra = "") => `<path d="${d}" fill="${fill}"${extra}/>`;
const line = (d, stroke, width, extra = "") => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}"${extra}/>`;
const seg = (x1, y1, x2, y2) => `M${r(x1)} ${r(y1)}L${r(x2)} ${r(y2)}`;
const arc = (cx, cy, radius, a, b) => `M${p(at(cx, cy, radius, a))}A${radius} ${radius} 0 ${b - a > 180 ? 1 : 0} 1 ${p(at(cx, cy, radius, b))}`;
const grad = (id, stops, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? "" : ` stop-opacity="${a}"`}/>`).join("")}</linearGradient>`;
const metal = (id, x2 = 1, y2 = 1) => grad(id, [[0, C.deep], [0.3, C.light], [0.52, C.gold], [0.74, C.light], [1, C.deep]], x2, y2);

function svg(name, w, h, body, attrs = "") {
  writeFileSync(OUT + name, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"${attrs}>${body}</svg>\n`);
}

/* ───────────── skyline: orbit rings, two depths of towers, a plaza with reflections ───────────── */
const GROUND = 372;

/** Warm lit windows in a grid; most are dark. */
function windows(x, y, w, h, cols, rows, chance = 0.2, slope = 0) {
  let lit = "", dim = "";
  const cw = w / cols, rh = h / rows;
  for (let c = 0; c < cols; c++) for (let k = 0; k < rows; k++) {
    const d = `M${r(x + c * cw + cw * 0.24)} ${r(y + k * rh + rh * 0.28 + slope * (c / cols))}h${r(cw * 0.52)}v${r(rh * 0.42)}h${r(-cw * 0.52)}z`;
    const n = rnd();
    if (n < chance) lit += d; else if (n < chance + 0.3) dim += d;
  }
  return path(dim, C.gold, ' opacity=".13"') + path(lit, C.light, ' opacity=".85"');
}

/** Far towers: thin outlines only, pale. */
function farTowers() {
  let out = "";
  const list = [[6, 250, 26], [34, 286, 20], [58, 214, 22], [112, 262, 24], [266, 236, 20], [318, 204, 22], [344, 276, 28], [374, 238, 22]];
  for (const [x, top, w] of list) {
    out += path(`M${x} ${GROUND}V${top + 8}L${x + w / 2} ${top}L${x + w} ${top + 8}V${GROUND}Z`, "url(#far)");
    let fins = "";
    for (let i = 1; i < 4; i++) fins += seg(x + (w * i) / 4, top + 8, x + (w * i) / 4, GROUND);
    for (let y = top + 16; y < GROUND; y += 9) fins += seg(x, y, x + w, y);
    out += line(fins, C.gold, 0.35, ' opacity=".2"');
    out += line(seg(x + w / 2, top, x + w / 2, top - rnd(8, 22)), C.gold, 0.6, ' opacity=".5"');
  }
  return out;
}

/** 1 · stepped tower: setbacks, floor lines, champagne ledges. */
function stepped(cx) {
  let out = "";
  const tiers = [[74, 292], [60, 232], [46, 184], [30, 148], [16, 126]];
  let bottom = GROUND;
  for (const [w, top] of tiers) {
    const x = cx - w / 2;
    out += path(`M${x} ${bottom}V${top}h${w}V${bottom}Z`, "url(#body)");
    out += path(`M${cx} ${bottom}V${top}h${w / 2}V${bottom}Z`, C.night, ' opacity=".42"');
    let fins = "";
    for (let i = 1; i < w / 6; i++) fins += seg(x + i * 6, top + 3, x + i * 6, bottom);
    out += line(fins, C.gold, 0.45, ' opacity=".42"');
    out += windows(x + 2, top + 5, w - 4, bottom - top - 8, Math.max(2, Math.round(w / 9)), Math.max(2, Math.round((bottom - top) / 9)), 0.14);
    out += path(`M${x - 2} ${top}h${w + 4}v2.4h${-(w + 4)}z`, "url(#metal)");
    bottom = top;
  }
  out += line(seg(cx, 126, cx, 78), "url(#metal-v)", 1.6) + line(seg(cx - 5, 108, cx + 5, 108) + seg(cx - 3, 96, cx + 3, 96), C.gold, 0.8);
  return out;
}

/** 2 · the tall blade: two faces, a sail-like curved edge and dense champagne fins. */
function blade() {
  const lit = "M168 372L174 96Q196 62 214 52L214 372Z";
  const shade = "M214 372L214 52Q250 118 256 372Z";
  let out = path(lit, "url(#glass)") + path(shade, "url(#body)");
  let fins = "", floors = "", ribs = "";
  for (let i = 1; i < 9; i++) {
    const x = 174 + i * 4.6, top = 96 - (x - 174) * 1.12 + Math.sin((i / 9) * Math.PI) * -5;
    fins += seg(x, top, x - 6 + i * 0.66, GROUND);
  }
  for (let y = 100; y < GROUND; y += 8.5) floors += seg(171, y, 214, y - 7);
  for (let i = 1; i < 6; i++) ribs += `M214 ${52 + i * 9}Q${214 + i * 6.6} ${130 + i * 8} ${214 + i * 7} ${GROUND}`;
  out += line(floors, C.light, 0.45, ' opacity=".3"') + line(fins, "url(#metal-v)", 0.8, ' opacity=".75"') + line(ribs, C.gold, 0.55, ' opacity=".55"');
  out += windows(216, 150, 30, 214, 3, 24, 0.12);
  out += line("M168 372L174 96Q196 62 214 52Q250 118 256 372", "url(#metal)", 1.5) + line(seg(214, 52, 214, GROUND), C.light, 1);
  out += line(seg(214, 52, 214, 22), C.gold, 0.9) + `<circle cx="214" cy="20" r="2.2" fill="${C.light}"/>`;
  return out;
}

/** 3 · braced prism with a slanted crown. */
function braced() {
  let out = path("M256 372V176L298 148V372Z", "url(#glass)") + path("M298 372V148L316 170V372Z", "url(#body)");
  let brace = "", floors = "";
  for (let y = 180; y < 360; y += 32) brace += seg(256, y, 298, y + 32) + seg(298, y, 256, y + 32) + seg(298, y, 316, y + 26);
  for (let y = 186; y < GROUND; y += 8) floors += seg(256, y, 298, y) + seg(298, y, 316, y + 7);
  out += line(floors, C.gold, 0.35, ' opacity=".3"') + windows(258, 190, 38, 176, 5, 20, 0.16);
  out += line(brace, C.gold, 0.7, ' opacity=".65"');
  out += line("M256 372V176L298 148L316 170V372M298 148V372", "url(#metal)", 1.2);
  return out;
}

/** 4 · a slim drum of stacked rings. */
function drum(x, top, w) {
  let out = path(`M${x} ${GROUND}V${top}q${w / 2} ${-w / 3} ${w} 0V${GROUND}Z`, "url(#drum)");
  let rings = "";
  for (let y = top + 4; y < GROUND; y += 7) rings += `M${x} ${r(y)}q${w / 2} ${r(w / 6)} ${w} 0`;
  return out + line(rings, C.gold, 0.6, ' opacity=".55"') + line(`M${x} ${GROUND}V${top}q${w / 2} ${-w / 3} ${w} 0V${GROUND}M${x} ${top}q${w / 2} ${w / 3} ${w} 0`, "url(#metal)", 1);
}

function orbits() {
  const cx = 214, cy = 188;
  let out = `<circle cx="${cx}" cy="${cy}" r="150" fill="url(#glow)"/>`;
  out += `<circle cx="${cx}" cy="${cy}" r="128" fill="none" stroke="url(#metal)" stroke-width="1.1"/>`;
  out += `<circle cx="${cx}" cy="${cy}" r="121" fill="none" stroke="${C.gold}" stroke-width=".4" opacity=".55"/>`;
  out += line(arc(cx, cy, 154, 140, 330), C.gold, 0.6, ' opacity=".7"') + line(arc(cx, cy, 178, 186, 262), C.gold, 0.45, ' opacity=".5"');
  out += line(arc(cx, cy, 178, 300, 372), C.gold, 0.45, ' opacity=".5" stroke-dasharray="1 4"');
  let ticks = "";
  for (let a = 150; a <= 390; a += 4) ticks += `M${p(at(cx, cy, 141, a))}L${p(at(cx, cy, a % 20 === 10 ? 149 : 144, a))}`;
  out += line(ticks, C.gold, 0.55, ' opacity=".6"');
  for (const [a, radius] of [[196, 154], [316, 154], [232, 178], [340, 128]]) {
    const [x, y] = at(cx, cy, radius, a);
    out += `<circle cx="${r(x)}" cy="${r(y)}" r="3" fill="url(#metal)"/><circle cx="${r(x)}" cy="${r(y)}" r="6.5" fill="none" stroke="${C.gold}" stroke-width=".5"/>`;
  }
  // Drafting guides and registration crosses.
  let guides = "";
  for (const x of [20, 100, 214, 300, 380]) guides += seg(x, 6, x, GROUND);
  guides += seg(0, cy, 400, cy) + seg(0, 60, 400, 60);
  out += line(guides, C.gold, 0.35, ' opacity=".2" stroke-dasharray="2 5"');
  let crosses = "";
  for (const [x, y] of [[20, 60], [380, 60], [100, cy], [380, cy], [20, cy], [300, 60]]) crosses += seg(x - 4, y, x + 4, y) + seg(x, y - 4, x, y + 4);
  out += line(crosses, C.light, 0.7, ' opacity=".65"');
  for (let i = 0; i < 46; i++) out += `<circle cx="${r(rnd(8, 392))}" cy="${r(rnd(8, 170))}" r="${r(rnd(0.4, 1.1))}" fill="${C.light}" opacity="${r(rnd(0.2, 0.7))}"/>`;
  return out;
}

/** Plaza: a terrace edge, paving that converges under the blade and broken reflections. */
function plaza() {
  let out = path(`M0 ${GROUND}h400v68H0z`, "url(#floor)");
  let rays = "";
  for (let x = -260; x <= 690; x += 38) rays += seg(214 + (x - 214) * 0.12, GROUND + 2, x, 440);
  let bands = "", y = GROUND + 3;
  for (let gap = 3; y < 440; gap *= 1.45) { bands += seg(0, y, 400, y); y += gap; }
  out += line(rays + bands, C.gold, 0.45, ' opacity=".28"');
  let shine = "";
  for (let i = 0; i < 150; i++) {
    const x = rnd(30, 370), yy = rnd(GROUND + 4, 430);
    shine += seg(x, yy, x + rnd(3, 16) * (1 - (yy - GROUND) / 90), yy);
  }
  out += line(shine, C.light, 0.8, ' opacity=".3"');
  out += path(`M0 ${GROUND - 1}h400v2.2H0z`, "url(#metal-h)");
  // Tiny figures give the towers scale.
  let people = "";
  for (const x of [46, 52, 134, 342, 349, 356]) {
    const h = rnd(7, 10);
    people += `M${x} ${GROUND}l1.4 ${r(-h)}h1.6l1.4 ${r(h)}z`;
    out += `<circle cx="${x + 2.2}" cy="${r(GROUND - h - 2)}" r="1.6" fill="${C.light}"/>`;
  }
  return out + path(people, C.light);
}

const skyDefs = `<defs>${metal("metal")}${metal("metal-v", 0, 1)}${metal("metal-h", 1, 0)}
${grad("body", [[0, C.steel], [1, C.graphite]])}${grad("glass", [[0, "#5A5446"], [0.45, C.slate], [1, "#171A20"]], 1, 1)}
${grad("far", [[0, C.slate, 0.8], [1, C.graphite, 0.2]])}${grad("drum", [[0, "#161920"], [0.35, C.steel], [1, "#14161B"]], 1, 0)}
${grad("floor", [[0, C.slate, 0.9], [1, C.night, 0]])}
<radialGradient id="glow"><stop offset="0" stop-color="${C.gold}" stop-opacity=".34"/><stop offset=".55" stop-color="${C.gold}" stop-opacity=".12"/><stop offset="1" stop-color="${C.gold}" stop-opacity="0"/></radialGradient></defs>`;
svg("skyline.svg", 400, 440, skyDefs + orbits() + farTowers() + stepped(122) + drum(68, 268, 34) + blade() + braced() + drum(322, 296, 30) + plaza());

/* ───────────── atrium: looking up through nine galleries into a skylight ───────────── */
function atrium() {
  const cx = 200, cy = 200;
  const square = (size, deg) => [0, 90, 180, 270].map((a) => at(cx, cy, size, a + 45 + deg));
  let out = `<defs>${metal("metal")}<radialGradient id="sky"><stop offset="0" stop-color="#FFF6DA"/><stop offset=".5" stop-color="${C.gold}"/><stop offset="1" stop-color="${C.deep}"/></radialGradient></defs>`;
  const floors = 10;
  for (let i = 0; i < floors; i++) {
    const size = 292 * 0.82 ** i, turn = i * 7.5;
    const outer = square(size, turn), inner = square(size * 0.82, turn + 7.5);
    out += path(poly(outer), i % 2 ? "#20242C" : "#191C22");
    let posts = "";
    for (let s = 0; s < 4; s++) {
      const a = outer[s], b = outer[(s + 1) % 4], c = inner[s], d = inner[(s + 1) % 4];
      for (let k = 0; k <= 9; k++) {
        const t = k / 9;
        posts += seg(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t);
      }
    }
    out += line(posts, C.gold, r(0.3 + (floors - i) * 0.03), ` opacity="${r(0.16 + i * 0.045)}"`);
    out += line(poly(outer), "url(#metal)", r(Math.max(0.7, 2.6 - i * 0.2)));
  }
  const last = square(292 * 0.82 ** floors, floors * 7.5);
  out += path(poly(last), "url(#sky)");
  out += line(seg(...last[0], ...last[2]) + seg(...last[1], ...last[3]), "#4A4030", 1);
  let beams = "";
  for (let a = 0; a < 360; a += 15) beams += `M${p(at(cx, cy, 30, a))}L${p(at(cx, cy, rnd(140, 260), a + rnd(-3, 3)))}`;
  return out + line(beams, C.light, 0.6, ' opacity=".2"');
}
svg("atrium.svg", 400, 400, atrium(), ' preserveAspectRatio="xMidYMid slice"');

/* ───────────── emblem: a drafting rosette behind the initials ───────────── */
function emblem() {
  let out = `<defs>${metal("metal")}</defs>`;
  for (const [radius, w] of [[96, 1.6], [90, 0.5], [62, 0.8], [56, 0.4]]) out += `<circle cx="100" cy="100" r="${radius}" fill="none" stroke="url(#metal)" stroke-width="${w}"/>`;
  let ticks = "", petals = "";
  for (let a = 0; a < 360; a += 5) ticks += `M${p(at(100, 100, a % 45 === 0 ? 66 : a % 15 === 0 ? 74 : 80, a))}L${p(at(100, 100, 87, a))}`;
  for (let a = 0; a < 360; a += 45) petals += `M${p(at(100, 100, 96, a - 4))}L${p(at(100, 100, 108, a))}L${p(at(100, 100, 96, a + 4))}Z`;
  return out + line(ticks, C.gold, 0.7) + path(petals, "url(#metal)");
}
svg("emblem.svg", 220, 220, `<g transform="translate(10 10)">${emblem()}</g>`);

/* ───────────── facade: a tile of champagne fins (footer, lanyard) ───────────── */
let fins = "";
for (let i = 0; i < 6; i++) {
  const x = i * 20 + 10;
  fins += path(`M${x - 5} 80L${x} ${r(14 + (i % 3) * 12)}L${x + 5} 80Z`, C.gold, ' opacity=".1"');
  fins += line(seg(x, 14 + (i % 3) * 12, x, 80), C.gold, 0.6, ' opacity=".55"');
}
svg("facade.svg", 120, 80, fins + line("M0 79.5H120", C.gold, 1));

/* ───────────── grain: brushed card stock ───────────── */
let brush = "", sheen = "";
for (let i = 0; i < 260; i++) {
  const x = rnd(0, 200), y = rnd(0, 200), len = rnd(6, 30);
  if (i % 2) brush += seg(x, y, x + len, y - len); else sheen += seg(x, y, x + len, y - len);
}
svg("grain.svg", 200, 200, line(brush, "#000", 0.5, ' opacity=".16"') + line(sheen, "#fff", 0.5, ' opacity=".05"'));

let raw = 0, gz = 0;
for (const file of readdirSync(OUT)) {
  const data = readFileSync(OUT + file);
  raw += data.length; gz += gzipSync(data).length;
  console.log(file.padEnd(16), (data.length / 1024).toFixed(1), "KB");
}
console.log("total", (raw / 1024).toFixed(1), "KB raw,", (gz / 1024).toFixed(1), "KB gzip");
