// Campus v2 «Кампус»: original art generator (TASK-ASTRON-TEMPLATES-003).
//
// An invented academic crest, mortarboards, a rolled diploma, a ribbon bow, a medal, chalk doodles
// and an invented college hall, all built from simple geometry and a seeded random generator.
// No real institution, crest, logo or brand is depicted; nothing is traced or copied; no stock and
// no AI images.
// Run:  node docs/design/templates-v2/generate-campus-art.mjs
// Output: public/templates/campus/*.svg (committed; the app serves the files as static assets).

import { mkdirSync, writeFileSync, readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const OUT = fileURLToPath(new URL("../../../public/templates/campus/", import.meta.url));
mkdirSync(OUT, { recursive: true });

const C = { navy: "#102A43", deep: "#081A2E", ink: "#1B3A5C", gold: "#C9A24A", light: "#F6E3A6", bronze: "#8A6A24", wine: "#8A2A2B", wineDeep: "#5E1A1D", wineLight: "#B4474A", paper: "#F7EFDA", shade: "#D9C79A", chalk: "#F3EFE2" };

let seed = 73;
const rnd = (a = 0, b = 1) => { seed = (seed * 48271) % 2147483647; return a + (seed / 2147483647) * (b - a); };
const r = (n) => Math.round(n * 10) / 10;
const rad = (d) => (d * Math.PI) / 180;
const at = (x, y, radius, deg) => [x + radius * Math.cos(rad(deg)), y + radius * Math.sin(rad(deg))];
const p = ([x, y]) => `${r(x)} ${r(y)}`;
const poly = (pts) => `M${pts.map(p).join("L")}Z`;
const open = (pts) => `M${pts.map(p).join("L")}`;
const path = (d, fill, extra = "") => `<path d="${d}" fill="${fill}"${extra}/>`;
const line = (d, stroke, width, extra = "") => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
const circle = (x, y, radius, fill, extra = "") => `<circle cx="${r(x)}" cy="${r(y)}" r="${r(radius)}" fill="${fill}"${extra}/>`;
const grad = (id, stops, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? "" : ` stop-opacity="${a}"`}/>`).join("")}</linearGradient>`;
const metal = (id, x2 = 1, y2 = 1) => grad(id, [[0, C.bronze], [0.28, C.light], [0.5, C.gold], [0.72, C.light], [1, C.bronze]], x2, y2);

function svg(name, w, h, body, attrs = "") {
  writeFileSync(OUT + name, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"${attrs}>${body}</svg>\n`);
}

const star = (x, y, outer, inner = outer * 0.42, points = 5, turn = -90) =>
  poly(Array.from({ length: points * 2 }, (_, i) => at(x, y, i % 2 ? inner : outer, turn + (i * 180) / points)));

/** A pointed leaf from (x,y) towards `deg`, two halves for a little volume. */
function leaf(x, y, len, wide, deg, a, b) {
  const tip = at(x, y, len, deg), l = at(x, y, len * 0.5, deg - wide), rr = at(x, y, len * 0.5, deg + wide);
  return path(`M${p([x, y])}Q${p(l)} ${p(tip)}Z`, a) + path(`M${p([x, y])}Q${p(rr)} ${p(tip)}Z`, b);
}

/** A laurel branch along an arc of a circle. */
function laurel(cx, cy, radius, from, to, count, size, a, b) {
  let out = line(open(Array.from({ length: 24 }, (_, i) => at(cx, cy, radius, from + ((to - from) * i) / 23))), b, r(size * 0.1));
  const dir = Math.sign(to - from);
  for (let i = 0; i < count; i++) {
    const deg = from + ((to - from) * (i + 0.5)) / count;
    const [x, y] = at(cx, cy, radius, deg);
    const tangent = deg + 90 * dir;
    const s = size * (1 - (i / count) * 0.35);
    out += leaf(x, y, s, 24, tangent - 36, a, b) + leaf(x, y, s * 0.92, 24, tangent + 36, a, b);
    if (i % 3 === 1) out += circle(...at(x, y, s * 0.55, tangent), size * 0.1, a);
  }
  const end = at(cx, cy, radius, to);
  return out + leaf(end[0], end[1], size * 0.8, 24, to + 90 * dir, a, b);
}

/* ───────────── crest: invented shield (open book, quill, rising sun, compass star) in a laurel ───────────── */
{
  const shield = (i) => `M${60 + i} ${44 + i}Q120 ${30 + i} ${180 - i} ${44 + i}V${126}Q${180 - i} ${178 - i} 120 ${206 - i * 1.4}Q${60 + i} ${178 - i} ${60 + i} 126Z`;
  let body = `<defs>${metal("g")}${grad("n", [[0, "#1D4068"], [1, C.deep]])}${grad("w", [[0, C.wineLight], [1, C.wineDeep]])}</defs>`;
  body += laurel(120, 118, 98, 104, 242, 12, 21, "url(#g)", C.bronze);
  body += laurel(120, 118, 98, 76, -62, 12, 21, "url(#g)", C.bronze);
  body += path(shield(0), "url(#g)") + path(shield(5), "url(#n)") + line(shield(10), C.light, 1.2, ' opacity=".8"');
  // Chief: rising sun with alternating rays.
  for (let i = 0; i <= 12; i++) {
    const deg = 180 + i * 15;
    body += path(poly([at(120, 96, 15, deg - 4), at(120, 96, i % 2 ? 34 : 44, deg), at(120, 96, 15, deg + 4)]), "url(#g)", i % 2 ? ' opacity=".75"' : "");
  }
  body += path("M106 96a14 14 0 0 1 28 0z", "url(#g)") + line("M72 99H168", C.gold, 2);
  // Field: an open book with written lines.
  body += path("M72 112Q96 103 120 116Q144 103 168 112V158Q144 150 120 164Q96 150 72 158Z", "url(#w)", ` stroke="url(#g)" stroke-width="2"`);
  body += path("M77 111Q98 104 118 117V158Q98 147 77 153ZM163 111Q142 104 122 117V158Q142 147 163 153Z", C.paper);
  for (let k = 0; k < 5; k++) {
    const y = 121 + k * 6.4;
    body += line(`M83 ${r(y - 4)}Q98 ${r(y - 7)} ${r(112 - rnd(0, 8))} ${r(y + 1)}M128 ${r(y + 1)}Q142 ${r(y - 7)} ${r(157 - rnd(0, 8))} ${r(y - 4)}`, C.bronze, 1.3, ' opacity=".65"');
  }
  body += line("M120 117V162", C.bronze, 1.6);
  // Quill across the foot, and two small stars.
  body += path("M96 190C104 170 126 164 152 164C140 172 137 176 141 177C130 180 128 184 132 185C118 187 106 184 100 191Z", C.paper) + line("M90 194Q112 176 148 166", "url(#g)", 2);
  body += path(star(74, 134, 0.1) + star(78, 172, 6) + star(162, 172, 6), "url(#g)");
  // Crown of the crest: an eight-point compass star.
  body += path(star(120, 18, 17, 5, 4), "url(#g)") + path(star(120, 18, 10, 4, 4, -45), C.light) + circle(120, 18, 2.6, C.navy);
  // Knot of the two branches.
  body += path("M120 210l-20 20 3-12-12-2 20-12ZM120 210l20 20-3-12 12-2-20-12Z", "url(#w)") + circle(120, 210, 7, "url(#g)");
  svg("crest.svg", 240, 236, body);
}

/* ───────────── mortarboards: a square board projected in 3D, skull cap, cord and tassel ───────────── */
function cap(name, yaw, pitch, swing) {
  const project = ([x, y, z]) => {
    const a = rad(yaw), b = rad(pitch);
    const x1 = x * Math.cos(a) - z * Math.sin(a), z1 = x * Math.sin(a) + z * Math.cos(a);
    return [80 + x1, 56 + y * Math.cos(b) + z1 * Math.sin(b)];
  };
  const top = [[-58, 0, -58], [58, 0, -58], [58, 0, 58], [-58, 0, 58]].map(project);
  const under = [[-58, 6, -58], [58, 6, -58], [58, 6, 58], [-58, 6, 58]].map(project);
  const ring = (radius, y, from = 0, to = 360) => Array.from({ length: 19 }, (_, i) => {
    const d = rad(from + ((to - from) * i) / 18);
    return project([Math.cos(d) * radius, y, Math.sin(d) * radius]);
  });
  const rim = ring(33, 8, -yaw, 180 - yaw), hem = ring(30, 36, -yaw, 180 - yaw).reverse();
  let body = `<defs>${metal("g")}${grad("t", [[0, "#2A5080"], [0.55, C.navy], [1, C.deep]], 1, 1)}${grad("s", [[0, "#173557"], [1, "#050F1C"]])}</defs>`;
  body += path(poly([...rim, ...hem]), "url(#s)", ` stroke="${C.gold}" stroke-width="1"`);
  body += line(open(ring(30.6, 31, -yaw, 180 - yaw)), "url(#g)", 3);
  for (let i = 0; i < 4; i++) body += path(poly([top[i], top[(i + 1) % 4], under[(i + 1) % 4], under[i]]), C.deep);
  body += path(poly(top), "url(#t)", ` stroke="${C.gold}" stroke-width="1.4"`);
  // Stitching.
  body += line(poly([[-50, 0, -50], [50, 0, -50], [50, 0, 50], [-50, 0, 50]].map(project)), C.gold, 0.7, ' stroke-dasharray="2 3" opacity=".7"');
  const button = project([0, -3, 0]);
  const edge = project([swing * 56, 0, 46]);
  const end = [edge[0] + swing * 9, edge[1] + 30];
  body += line(`M${p(button)}Q${p([(button[0] + edge[0]) / 2, button[1] - 2])} ${p(edge)}Q${p([edge[0] + swing * 6, edge[1] + 10])} ${p(end)}`, "url(#g)", 2.2);
  for (let i = -5; i <= 5; i++) body += line(`M${p([end[0] + i * 0.4, end[1] + 3])}Q${p([end[0] + i * 1.2, end[1] + 14])} ${p([end[0] + i * 1.7 + swing * rnd(0, 3), end[1] + 25 + rnd(0, 4)])}`, i % 2 ? C.gold : C.light, 1.3);
  body += `<ellipse cx="${r(end[0])}" cy="${r(end[1] + 2)}" rx="4.5" ry="5" fill="url(#g)"/>`;
  body += `<ellipse cx="${r(button[0])}" cy="${r(button[1])}" rx="7" ry="4.5" fill="url(#g)"/>`;
  svg(name, 180, 130, body, ' overflow="visible"');
}
cap("cap-a.svg", 34, 27, 0.95);
cap("cap-b.svg", -24, 44, -0.9);
cap("cap-c.svg", 52, 16, 0.6);

/* ───────────── year banner: folded old-gold ribbon ───────────── */
{
  let body = `<defs>${grad("f", [[0, C.light], [0.45, "#DDBB66"], [1, "#B08A34"]])}${grad("t", [[0, "#A9842F"], [1, "#73561B"]])}</defs>`;
  body += path("M4 30H74V82H4L24 56ZM336 30H266V82H336L316 56Z", "url(#t)");
  body += path("M46 68L74 82V68ZM294 68L266 82V68Z", "#4A360E");
  body += path("M46 10Q170 -4 294 10V68Q170 54 46 68Z", "url(#f)");
  body += line("M54 17Q170 4 286 17M54 60Q170 47 286 60", C.bronze, 1.2, ' stroke-dasharray="6 3"');
  body += path(star(68, 38, 8) + star(272, 38, 8), C.navy);
  svg("banner.svg", 340, 86, body);
}

/* ───────────── rolled parchment: a cylinder with curled ends ───────────── */
{
  let body = `<defs>${grad("c", [[0, "#B39C68"], [0.22, "#FFF9E9"], [0.5, "#EFE2BF"], [0.82, "#BFA873"], [1, "#8F7946"]])}${metal("g", 0, 1)}</defs>`;
  body += path("M16 5H384V47H16Z", "url(#c)");
  for (let i = 0; i < 60; i++) body += line(`M${r(rnd(30, 360))} ${r(rnd(9, 43))}h${r(rnd(3, 16))}`, C.bronze, 0.6, ' opacity=".25"');
  for (const [x, s] of [[16, 1], [384, -1]]) {
    body += `<ellipse cx="${x}" cy="26" rx="11" ry="21" fill="#E4D3A6" stroke="${C.bronze}" stroke-width="1"/>`;
    let spiral = "";
    for (let i = 0; i <= 60; i++) {
      const d = i * 17 * s, k = 1 - i / 68;
      spiral += `${i ? "L" : "M"}${r(x + Math.cos(rad(d)) * 8.5 * k)} ${r(26 + Math.sin(rad(d)) * 17 * k)}`;
    }
    body += line(spiral, C.bronze, 1.1);
    body += path(`M${x + s * 14} 5h${s * 7}v42h${-s * 7}z`, "url(#g)");
  }
  svg("roll.svg", 400, 52, body, ' preserveAspectRatio="none"');
}

/* ───────────── ribbon bow of the intro: two loops and two tails, wine with gold edges ───────────── */
{
  const defs = `<defs>${grad("w", [[0, C.wineLight], [0.45, C.wine], [1, C.wineDeep]])}${grad("v", [[0, C.wineDeep], [1, "#3A0F12"]])}</defs>`;
  const edge = (d) => line(d, C.gold, 1.6, ' opacity=".9"');
  const loop = defs
    + path("M118 56C92 6 24 -2 10 34C-4 70 46 98 118 68Z", "url(#w)")
    + path("M118 58C94 34 48 24 38 44C30 62 70 74 118 66Z", "url(#v)")
    + edge("M115 52C90 10 30 4 16 36C4 68 46 92 115 68")
    + line("M108 52C88 30 64 20 38 24M108 72C88 80 62 84 38 74", C.wineLight, 1, ' opacity=".6"');
  svg("bow-l.svg", 120, 100, loop);
  const tail = defs
    + path("M66 0C52 46 34 92 6 138L30 132L40 158C64 108 86 56 96 8Z", "url(#w)")
    + edge("M70 4C57 48 40 92 14 135M92 10C82 58 62 106 41 150")
    + line("M82 14C70 60 52 104 32 136", C.wineDeep, 5, ' opacity=".5"');
  svg("tail.svg", 100, 160, tail);
}

/* ───────────── medal: a gold rosette with two short ribbons ───────────── */
{
  let body = `<defs>${metal("g")}${grad("w", [[0, C.wine], [1, C.wineDeep]])}</defs>`;
  body += path("M30 52L10 112L27 104L37 120L52 64ZM70 52L90 112L73 104L63 120L48 64Z", "url(#w)");
  body += line("M31 62L19 101M69 62L81 101", C.gold, 1.4);
  body += path(poly(Array.from({ length: 56 }, (_, i) => at(50, 48, i % 2 ? 41 : 47, i * (360 / 56)))), "url(#g)");
  body += circle(50, 48, 35, C.navy) + circle(50, 48, 31, "none", ` stroke="${C.gold}" stroke-width="1.2" stroke-dasharray="1.5 3"`);
  body += laurel(50, 48, 22, 105, 245, 6, 8, "url(#g)", C.bronze) + laurel(50, 48, 22, 75, -65, 6, 8, "url(#g)", C.bronze);
  body += path(star(50, 46, 13), "url(#g)");
  svg("medal.svg", 100, 122, body);
}

/* ───────────── chalkboard: hand-drawn doodles, a tile ───────────── */
{
  const jitter = (pts, j = 1.1) => pts.map(([x, y]) => [x + rnd(-j, j), y + rnd(-j, j)]);
  const seg = (a, b, n = 6) => Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
  const chalk = (pts, w = 1.6) => line(open(jitter(pts)), C.chalk, w) + line(open(jitter(pts, 1.6)), C.chalk, 0.6, ' opacity=".55"');
  const shape = (pts, w) => pts.slice(1).map((b, i) => chalk(seg(pts[i], b), w)).join("");
  const oval = (cx, cy, rx, ry, turn = 0, from = 0, to = 372) => Array.from({ length: 30 }, (_, i) => {
    const d = rad(from + ((to - from) * i) / 29), x = Math.cos(d) * rx, y = Math.sin(d) * ry, t = rad(turn);
    return [cx + x * Math.cos(t) - y * Math.sin(t), cy + x * Math.sin(t) + y * Math.cos(t)];
  });
  let body = "";
  // Atom.
  body += chalk(oval(62, 70, 40, 14, 0)) + chalk(oval(62, 70, 40, 14, 60)) + chalk(oval(62, 70, 40, 14, -60)) + circle(62, 70, 5, C.chalk);
  // Right triangle with its square-angle mark and a circle.
  body += shape([[300, 40], [300, 118], [384, 118], [300, 40]]) + shape([[300, 106], [312, 106], [312, 118]], 1) + chalk(oval(330, 92, 16, 16));
  // Paper plane with a looping trail.
  body += shape([[152, 196], [216, 170], [190, 222], [178, 202], [152, 196]]) + shape([[178, 202], [216, 170]]);
  body += line("M172 214C150 240 118 236 124 216C131 196 158 226 120 250C100 262 74 258 62 244", C.chalk, 1.3, ' stroke-dasharray="4 6"');
  // Open book.
  body += chalk(oval(330, 296, 30, 12, 0, 180, 360)) + chalk(oval(390, 296, 30, 12, 0, 180, 360)) + shape([[300, 296], [300, 342]]) + shape([[360, 296], [360, 342]]) + shape([[420, 296], [420, 342]]);
  body += chalk(oval(330, 342, 30, 12, 0, 180, 360)) + chalk(oval(390, 342, 30, 12, 0, 180, 360));
  // Light bulb.
  body += chalk(oval(48, 384, 24, 24, 0, 130, 410)) + shape([[34, 403], [38, 420], [58, 420], [62, 403]]) + shape([[39, 427], [57, 427]]) + shape([[42, 434], [54, 434]]);
  for (const d of [-160, -120, -90, -60, -20]) body += chalk(seg(at(48, 384, 32, d), at(48, 384, 42, d), 2), 1.2);
  // Ruler, pencil.
  body += shape([[254, 452], [368, 424], [374, 448], [260, 476], [254, 452]]);
  for (let i = 1; i < 12; i++) body += chalk(seg([254 + i * 9.5, 452 - i * 2.33], [256 + i * 9.5, 459 - i * 2.33 + (i % 3 ? 0 : 4)], 2), 0.9);
  body += shape([[40, 520], [118, 562], [110, 576], [32, 534], [40, 520]]) + shape([[118, 562], [132, 578], [110, 576]]);
  // Function graph.
  body += shape([[288, 556], [288, 634], [392, 634]]) + chalk(Array.from({ length: 30 }, (_, i) => [292 + i * 3.2, 596 - Math.sin(i / 4.2) * 26]));
  // Flask.
  body += shape([[168, 640], [168, 668], [146, 710], [214, 710], [192, 668], [192, 640]]) + shape([[162, 640], [198, 640]]) + chalk(oval(178, 696, 3, 3)) + chalk(oval(190, 686, 2, 2));
  // Globe.
  body += chalk(oval(56, 724, 34, 34)) + chalk(oval(56, 724, 14, 34)) + chalk(oval(56, 724, 34, 12)) + shape([[40, 766], [72, 766]]) + shape([[56, 758], [56, 766]]);
  // Stars and arrows scattered.
  for (const [x, y, s] of [[206, 40, 9], [130, 128, 5], [262, 190, 7], [28, 210, 6], [360, 208, 5], [210, 386, 6], [146, 470, 5], [206, 560, 8], [360, 700, 7], [268, 760, 5], [128, 790, 6]]) {
    const pts = Array.from({ length: 11 }, (_, i) => at(x, y, i % 2 ? s * 0.45 : s, -90 + i * 36));
    body += chalk(pts, 1.1);
  }
  body += line("M246 270q20-26 44-14m-12-9l13 9-14 8M94 648q-6 24 16 34m-3-13l4 13-15 3", C.chalk, 1.4);
  // Chalk dust.
  for (let i = 0; i < 260; i++) body += circle(rnd(0, 420), rnd(0, 800), rnd(0.3, 1), C.chalk, ` opacity="${r(rnd(0.3, 0.8))}"`);
  svg("chalk.svg", 420, 800, `<g opacity=".17">${body}</g>`);
}

/* ───────────── paper grain with a few ink freckles ───────────── */
{
  let dots = "";
  for (let i = 0; i < 46; i++) dots += circle(rnd(3, 197), rnd(3, 197), rnd(0.3, 1.1), C.bronze, ` opacity="${r(rnd(0.15, 0.4))}"`);
  svg("paper.svg", 200, 200, `<filter id="n" x="0" y="0"><feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="3" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .45 0 0 0 0 .34 0 0 0 0 .12 0 0 0 .22 0"/></filter><rect width="200" height="200" filter="url(#n)"/>${dots}`);
}

/* ───────────── ink flourish (divider) and card corner ───────────── */
{
  let half = "M118 16C96 16 86 4 68 6C52 8 54 28 68 24C78 20 72 10 66 15M118 16C92 18 70 30 40 22C28 19 18 14 6 16";
  const sprig = [[44, 22, -140], [54, 24, 40], [32, 19, -130], [92, 16, -135], [86, 18, 45]];
  const side = line(half, C.bronze, 1.5) + sprig.map(([x, y, d]) => leaf(x, y, 11, 26, d, C.gold, C.bronze)).join("");
  svg("flourish.svg", 260, 32, `${side}<g transform="matrix(-1 0 0 1 260 0)">${side}</g>${path(star(130, 16, 11, 4, 4), C.bronze)}${circle(130, 16, 2.4, C.light)}`);
  svg("corner.svg", 64, 64, line("M4 60V4H60M10 46V10H46", C.bronze, 1.3) + line("M10 30C28 30 32 18 24 16C16 16 20 28 30 24C40 20 30 10 30 10", C.bronze, 1.1) + path(star(10, 10, 7, 2.6, 4, 0), C.gold));
}

/* ───────────── an invented college hall, engraved in gold on navy ───────────── */
{
  let body = `<defs>${grad("sky", [[0, C.deep], [1, "#1B3D63"]])}${metal("g", 1, 0)}</defs><rect width="600" height="300" fill="url(#sky)"/>`;
  for (let i = 0; i < 70; i++) body += circle(rnd(0, 600), rnd(0, 140), rnd(0.4, 1.4), C.light, ` opacity="${r(rnd(0.3, 0.9))}"`);
  const g = (d, w = 1.4, extra = "") => line(d, C.gold, w, extra);
  const block = (x, y, w, h, fill = "#12304F") => path(`M${x} ${y}h${w}v${h}h${-w}z`, fill, ` stroke="${C.gold}" stroke-width="1.2"`);
  // Wings with arched windows.
  for (const x of [44, 396]) {
    body += block(x, 148, 160, 106) + block(x - 8, 138, 176, 10);
    for (let c = 0; c < 5; c++) for (let k = 0; k < 2; k++) {
      const wx = x + 14 + c * 29, wy = 162 + k * 44;
      body += path(`M${wx} ${wy + 30}v-20a8 8 0 0 1 16 0v20z`, rnd() < 0.4 ? C.light : C.navy, ` stroke="${C.gold}" stroke-width="1"`) + g(`M${wx + 8} ${wy + 3}v27M${wx} ${wy + 16}h16`, 0.7);
    }
  }
  // Clock tower and dome.
  body += block(268, 64, 64, 60) + block(262, 56, 76, 8) + path("M272 56Q272 22 300 18Q328 22 328 56Z", "url(#g)") + g("M300 18V2M286 52Q288 28 300 20Q312 28 314 52", 1.2) + path(star(300, 6, 6), C.light);
  body += circle(300, 92, 17, C.paper, ` stroke="${C.gold}" stroke-width="3"`) + line("M300 92V80M300 92l9 5", C.navy, 2);
  // Portico: pediment and six fluted columns.
  body += path("M188 152L300 108L412 152Z", "#163A60", ` stroke="${C.gold}" stroke-width="1.6"`) + g("M212 147L300 114L388 147") + path(star(300, 136, 11), "url(#g)");
  body += laurel(300, 136, 19, 100, 230, 5, 8, C.gold, C.bronze) + laurel(300, 136, 19, 80, -50, 5, 8, C.gold, C.bronze);
  body += block(188, 152, 224, 14) + block(196, 166, 208, 88, C.deep);
  for (let i = 0; i < 6; i++) {
    const x = 202 + i * 37.6;
    body += path(`M${r(x)} 172h9v76h-9z`, "#E8D9AE") + path(`M${r(x - 3)} 166h15v6h-15zM${r(x - 3)} 248h15v6h-15z`, "url(#g)") + line(`M${r(x + 3)} 174v72M${r(x + 6)} 174v72`, C.bronze, 0.7);
  }
  body += path("M283 254v-44a17 17 0 0 1 34 0v44z", C.light, ' opacity=".85"') + g("M300 194v60");
  // Steps and lawn.
  for (let k = 0; k < 4; k++) body += block(180 - k * 14, 254 + k * 9, 240 + k * 28, 9, "#163A60");
  // Trees.
  for (const [x, s] of [[24, 1], [576, 1], [176, 0.7], [424, 0.7]]) {
    body += g(`M${x} 290v${r(-40 * s)}`, 2);
    for (let i = 0; i < 26; i++) body += leaf(x + rnd(-16, 16) * s, 250 - 16 * s + rnd(-30, 24) * s + (1 - s) * 30, 12 * s, 30, rnd(-150, -30), C.bronze, "#5E4A1C");
  }
  for (let i = 0; i < 4; i++) body += g(`M0 ${290 + i * 3}H600`, 0.5, ` opacity="${r(0.6 - i * 0.13)}"`);
  svg("hall.svg", 600, 300, body);
}

/* ───────────── laurel wreath of the closing, and a stack of books for the footer ───────────── */
{
  const defs = `<defs>${metal("g")}${grad("w", [[0, C.wine], [1, C.wineDeep]])}</defs>`;
  let body = defs + laurel(110, 104, 84, 100, 252, 14, 22, "url(#g)", C.bronze) + laurel(110, 104, 84, 80, -72, 14, 22, "url(#g)", C.bronze);
  body += path("M110 190l-24 18 4-12-12-4 24-10ZM110 190l24 18-4-12 12-4-24-10Z", "url(#w)") + circle(110, 188, 7, "url(#g)") + path(star(110, 16, 10), "url(#g)");
  svg("wreath.svg", 220, 214, body);

  let books = defs;
  const book = (x, y, w, h, cover) => {
    books += path(`M${x} ${y}h${w}v${h}h${-w}q-8 ${-h / 2} 0 ${-h}z`, cover);
    books += path(`M${x + w - 12} ${y + 3}h12v${h - 6}h-12q-4 ${-(h - 6) / 2} 0 ${-(h - 6)}z`, C.paper);
    for (let i = 1; i < 4; i++) books += line(`M${x + w - 13} ${r(y + 3 + (i * (h - 6)) / 4)}h12`, C.shade, 0.8);
    books += line(`M${x + 14} ${y + 1}v${h - 2}M${x + 20} ${y + 1}v${h - 2}M${x + w - 34} ${y + 1}v${h - 2}`, C.gold, 1.6);
    books += path(star(x + w / 2, y + h / 2, h * 0.22), C.gold);
  };
  book(26, 96, 190, 24, "#1D4068"); book(40, 73, 160, 23, "url(#w)"); book(32, 53, 172, 20, "#2F4A38");
  // A diploma roll leaning on the books.
  books += `<g transform="rotate(-22 196 44)">${path("M150 34h92v20h-92z", C.paper, ` stroke="${C.shade}"`)}<ellipse cx="150" cy="44" rx="5" ry="10" fill="${C.shade}"/><ellipse cx="242" cy="44" rx="5" ry="10" fill="#FFF9E9" stroke="${C.shade}"/>${path("M190 33h12v22h-12z", "url(#w)")}${path("M192 55l-8 20 8-4 5 8 3-24Z", "url(#w)")}</g>`;
  svg("books.svg", 260, 122, books);
}

let raw = 0, packed = 0;
for (const file of readdirSync(OUT).filter((name) => name.endsWith(".svg"))) {
  const data = readFileSync(OUT + file);
  raw += data.length;
  packed += gzipSync(data).length;
  console.log(file.padEnd(14), (data.length / 1024).toFixed(1).padStart(6), "KB");
}
console.log(`total ${(raw / 1024).toFixed(1)} KB raw, ${(packed / 1024).toFixed(1)} KB gzip`);
