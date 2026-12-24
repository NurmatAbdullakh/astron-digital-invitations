// Heritage v2 «Darvoza» (the blue gate): original ornament generator (TASK-ASTRON-TEMPLATES-002).
//
// Everything is constructed from simple geometry (squares turned into eight-point stars, petal
// rings, bezier vines, stitch dashes). The palette and crafts (girih tiling, suzani embroidery,
// Rishtan glaze) are inspirations only: nothing is traced or copied from existing artwork.
// Run:  node docs/design/templates-v2/generate-heritage-art.mjs
// Output: public/templates/heritage/*.svg (committed; the app serves the files as static assets).

import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const OUT = fileURLToPath(new URL("../../../public/templates/heritage/", import.meta.url));
mkdirSync(OUT, { recursive: true });

// ───────────── palette ─────────────
const C = {
  cobaltDeep: "#0F2C5C", cobalt: "#1D4C96", cobaltLight: "#3E72BE",
  turq: "#17938C", turqDeep: "#0F6B68", turqLight: "#7CC6BC",
  saffron: "#E4A11B", saffronLight: "#F6CF77", gold: "#B98A34",
  pom: "#9E2A2B", pomLight: "#C9533F", rose: "#E08A6C",
  ivory: "#FFF8E8", cream: "#F3E3C0",
  leaf: "#3F7A55", leafDeep: "#28573E",
};

// ───────────── helpers ─────────────
const r = (n) => Math.round(n * 10) / 10;
const rad = (d) => (d * Math.PI) / 180;
const polar = (cx, cy, radius, deg) => [r(cx + radius * Math.cos(rad(deg))), r(cy + radius * Math.sin(rad(deg)))];
/** A star polygon with n points. */
function star(cx, cy, outer, inner, n = 8, turn = -90) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) pts.push(polar(cx, cy, i % 2 ? inner : outer, turn + (i * 180) / n).join(" "));
  return `M${pts.join("L")}Z`;
}
const STAR8 = 0.765; // inner/outer ratio of two overlapped squares
/** A pointed petal from the centre line, `len` long and `w` wide, starting at radius `from`. */
const petal = (from, len, w) =>
  `M0 ${r(-from)}C${r(w)} ${r(-from - len * 0.25)} ${r(w * 0.9)} ${r(-from - len * 0.75)} 0 ${r(-from - len)}C${r(-w * 0.9)} ${r(-from - len * 0.75)} ${r(-w)} ${r(-from - len * 0.25)} 0 ${r(-from)}Z`;
/** n copies of `body` turned around (cx,cy). */
const ring = (cx, cy, n, body, turn = 0) =>
  Array.from({ length: n }, (_, i) => `<g transform="translate(${cx} ${cy}) rotate(${r(turn + (i * 360) / n)})">${body}</g>`).join("");
const path = (d, fill, extra = "") => `<path d="${d}" fill="${fill}"${extra}/>`;
const line = (d, stroke, width, extra = "") => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}"${extra}/>`;
const dot = (x, y, radius, fill, extra = "") => `<circle cx="${r(x)}" cy="${r(y)}" r="${r(radius)}" fill="${fill}"${extra}/>`;

function svg(name, w, h, body, attrs = "") {
  const out = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"${attrs}>${body}</svg>\n`;
  writeFileSync(OUT + name, out);
}

// ───────────── glazed star-and-cross tile (56 × 56, seamless) ─────────────
function tileBody() {
  let s = path("M0 0H56V56H0Z", C.cobalt);
  // the eight-point star; its points meet the neighbouring tiles, leaving crosses between
  s += path(star(28, 28, 28, 28 * STAR8), C.cobaltDeep, ` stroke="${C.ivory}" stroke-width="1.2"`);
  s += path(star(28, 28, 19, 19 * STAR8, 8, -67.5), C.turq, ` stroke="${C.cream}" stroke-width=".8"`);
  s += ring(28, 28, 8, path(petal(3, 11, 3.4), C.ivory));
  s += ring(28, 28, 8, path(petal(4, 7, 2), C.cobaltLight), 22.5);
  s += dot(28, 28, 4.2, C.saffron, ` stroke="${C.cobaltDeep}" stroke-width="1"`);
  // glazed flower shared by the four corners
  for (const [x, y] of [[0, 0], [56, 0], [0, 56], [56, 56]]) {
    s += path(star(x, y, 11, 5, 4, -45), C.turqLight) + dot(x, y, 3.4, C.pom) + dot(x, y, 1.3, C.saffronLight);
  }
  return s;
}
svg("tile.svg", 56, 56, tileBody());

// ───────────── portal crown: tiled spandrels around a pointed arch (336 × 224) ─────────────
{
  const arch = "M28 224V178C28 112 100 88 168 40C236 88 308 112 308 178V224";
  let s = `<defs><pattern id="t" width="56" height="56" patternUnits="userSpaceOnUse">${tileBody()}</pattern></defs>`;
  s += path("M0 0H336V224H0Z", "url(#t)");
  // cresting frame
  s += line("M0 3H336", C.gold, 6) + line("M0 9.5H336", C.ivory, 2) + line("M0 13H336", C.turqDeep, 4);
  // medallions in the spandrels
  for (const x of [52, 284]) {
    s += dot(x, 62, 30, C.cobaltDeep, ` stroke="${C.gold}" stroke-width="2"`);
    s += ring(x, 62, 12, path(petal(10, 17, 5), C.saffron));
    s += ring(x, 62, 12, path(petal(9, 11, 3.6), C.pom), 15);
    s += path(star(x, 62, 13, 13 * STAR8), C.ivory) + dot(x, 62, 6.5, C.turq) + dot(x, 62, 2.6, C.saffronLight);
  }
  // the niche
  s += path(arch + "Z", C.ivory);
  s += line(arch, C.gold, 14) + line(arch, C.turqDeep, 11);
  s += line(arch, C.saffronLight, 3.2, ` stroke-dasharray="0 11" stroke-linecap="round"`);
  s += line("M37 224V179C37 119 104 96 168 51C232 96 299 119 299 179V224", C.gold, 1);
  s += line("M42 224V181C42 126 108 102 168 61C228 102 294 126 294 181V224", C.turq, 0.8, ` stroke-dasharray="2 4" opacity=".7"`);
  // finial above the point of the arch
  s += path(star(168, 27, 15, 15 * STAR8), C.saffron, ` stroke="${C.cobaltDeep}" stroke-width="1.5"`);
  s += dot(168, 27, 6, C.pom) + dot(168, 27, 2.4, C.ivory);
  svg("crown.svg", 336, 224, s);
}

// ───────────── suzani flora ─────────────
/** An embroidered leaf from (x,y) towards `deg`, with a stitched midrib. */
function leaf(x, y, deg, len, fill = C.leaf) {
  const w = len * 0.26;
  return `<g transform="translate(${r(x)} ${r(y)}) rotate(${r(deg + 90)})">${path(petal(0, len, w), fill)}${line(`M0 ${r(-len * 0.1)}V${r(-len * 0.82)}`, C.cream, 0.9, ` stroke-dasharray="3 2.4"`)}</g>`;
}
function pomegranate(x, y, s, deg = 0) {
  let g = `<g transform="translate(${x} ${y}) rotate(${deg}) scale(${s})">`;
  g += path("M0 -22C16 -24 26 -12 25 3C24 18 12 27 0 27C-12 27 -24 18 -25 3C-26 -12 -16 -24 0 -22Z", C.pom);
  g += path("M-8 -21L-11 -34L-4 -29L0 -37L4 -29L11 -34L8 -21Z", C.pom);
  // open side showing the seeds
  g += path("M0 -13C11 -12 16 -2 14 8C12 17 5 21 -1 20C-10 18 -15 9 -13 0C-11 -9 -6 -13 0 -13Z", C.cream);
  for (const [sx, sy] of [[-5, -6], [3, -7], [-8, 2], [0, 1], [8, 0], [-4, 9], [5, 9], [1, 15]]) g += dot(sx, sy, 2.9, C.pomLight) + dot(sx - 0.8, sy - 0.9, 0.8, C.ivory);
  g += line("M0 -18C13 -18 21 -8 20 4C19 15 10 23 0 23C-10 23 -20 14 -20 3C-20 -8 -13 -18 0 -18Z", C.saffron, 1.2, ` stroke-dasharray="2.6 3"`);
  return g + "</g>";
}
/** A round suzani blossom. */
function bloom(x, y, radius, main = C.pom, mid = C.saffron, core = C.cobalt) {
  const k = radius / 30;
  let g = `<g transform="translate(${x} ${y}) scale(${r(k * 100) / 100})">`;
  g += ring(0, 0, 14, path(petal(14, 17, 6.6), main));
  g += dot(0, 0, 21, C.ivory) + line("M-18 0a18 18 0 1 0 36 0a18 18 0 1 0 -36 0", main, 1.4, ` stroke-dasharray="3 2.6"`);
  g += ring(0, 0, 10, path(petal(4, 12, 4), mid));
  g += dot(0, 0, 8, core) + path(star(0, 0, 5.5, 2.4), C.ivory) + dot(0, 0, 1.6, C.saffron);
  return g + "</g>";
}
function tulip(x, y, deg, s, fill = C.saffron) {
  return `<g transform="translate(${x} ${y}) rotate(${deg}) scale(${s})">${path("M0 0C-13 -2 -15 -18 -10 -30C-7 -22 -4 -20 -3 -22C-4 -30 0 -36 0 -38C0 -36 4 -30 3 -22C4 -20 7 -22 10 -30C15 -18 13 -2 0 0Z", fill)}${line("M0 -4V-28", C.pom, 1.4, ` stroke-dasharray="3 2"`)}</g>`;
}
const stem = (d, w = 2.4) => line(d, C.leafDeep, w, ` stroke-linecap="round"`);

// corner spray growing from the bottom-left (300 × 260)
{
  let s = "";
  s += stem("M6 254C40 210 62 168 62 112", 3) + stem("M6 254C70 236 130 232 196 240", 3) + stem("M10 250C56 222 104 190 148 160", 2.6);
  s += stem("M62 150C40 128 30 104 34 74") + stem("M108 190C130 196 160 200 190 188") + stem("M62 118C78 96 100 90 116 94");
  const leaves = [[24, 226, -160, 40], [44, 204, -10, 46], [58, 176, -168, 42], [62, 140, -22, 36], [40, 122, -175, 30], [32, 92, -40, 30],
    [56, 242, -28, 44], [92, 236, 40, 34], [122, 234, -62, 36], [160, 236, 26, 34], [184, 238, -40, 30], [84, 206, -92, 36],
    [118, 182, -110, 30], [130, 172, 22, 34], [150, 196, 68, 28], [84, 100, -118, 28], [70, 122, 8, 30]];
  leaves.forEach(([x, y, a, l], i) => { s += leaf(x, y, a, l, i % 3 === 0 ? C.turqDeep : i % 3 === 1 ? C.leaf : C.leafDeep); });
  s += bloom(62, 110, 34) + bloom(150, 156, 27, C.cobalt, C.turq, C.pom) + bloom(214, 240, 19, C.saffron, C.pom, C.cobalt);
  s += pomegranate(196, 185, 0.92, 24) + pomegranate(34, 66, 0.62, -16);
  s += tulip(116, 96, 58, 0.8) + tulip(100, 232, 120, 0.6, C.pomLight) + tulip(36, 190, -46, 0.66, C.cobaltLight);
  for (const [x, y, k] of [[94, 140, 3.4], [106, 128, 2.6], [116, 138, 2], [236, 212, 3], [250, 222, 2.2], [14, 150, 2.6], [20, 134, 2], [176, 222, 2.4], [128, 116, 2]]) {
    s += stem(`M${x} ${y}L${x - 9} ${y + 11}`, 0.9) + dot(x, y, k + 1.2, C.saffron) + dot(x, y, k * 0.5, C.pom);
  }
  svg("spray.svg", 300, 260, s);
}

// ───────────── suzani medallion (400 × 400) ─────────────
{
  const c = 200;
  let s = line(`M${c - 184} ${c}a184 184 0 1 0 368 0a184 184 0 1 0 -368 0`, C.saffron, 2, ` stroke-dasharray="6 6"`);
  // outer vine: alternating pomegranates and tulips between leaves
  for (let i = 0; i < 12; i++) {
    const a = i * 30 - 90;
    const [x, y] = polar(c, c, 156, a);
    const [lx, ly] = polar(c, c, 146, a + 15);
    s += leaf(lx, ly, a + 15 + 62, 34, C.leaf) + leaf(lx, ly, a + 15 - 62, 34, C.leafDeep);
    const [bx, by] = polar(c, c, 165, a + 15);
    s += dot(bx, by, 6, C.pom) + dot(bx, by, 2.4, C.saffronLight);
    s += i % 2 ? pomegranate(x, y, 0.78, a + 90) : bloom(x, y, 24, C.cobalt, C.turq, C.pom);
  }
  s += line(`M${c - 128} ${c}a128 128 0 1 0 256 0a128 128 0 1 0 -256 0`, C.leafDeep, 3);
  s += ring(c, c, 24, path(petal(108, 26, 9), C.turq) + dot(0, -133, 3, C.saffron));
  s += dot(c, c, 112, C.ivory, ` stroke="${C.pom}" stroke-width="5"`);
  s += ring(c, c, 16, path(petal(54, 52, 16), C.pom) + line("M0 -62V-92", C.saffronLight, 1.6, ` stroke-dasharray="4 3"`));
  s += ring(c, c, 16, path(petal(70, 34, 7), C.saffron), 11.25);
  s += dot(c, c, 66, C.cobalt, ` stroke="${C.saffronLight}" stroke-width="3"`);
  s += path(star(c, c, 58, 58 * STAR8), C.cobaltDeep, ` stroke="${C.ivory}" stroke-width="1.5"`);
  s += ring(c, c, 8, path(petal(12, 36, 11), C.turqLight)) + ring(c, c, 8, path(petal(10, 24, 7), C.ivory), 22.5);
  s += dot(c, c, 16, C.saffron) + path(star(c, c, 10, 4.5), C.pom);
  svg("rosette.svg", 400, 400, s);
}

// ───────────── medallion frame with a clear ivory heart (seal and monogram) ─────────────
{
  const c = 120;
  let s = ring(c, c, 16, path(petal(82, 34, 13), C.cobalt) + path(petal(88, 20, 6), C.turqLight));
  s += ring(c, c, 16, path(petal(78, 28, 8), C.pom) + dot(0, -110, 2.4, C.saffron), 11.25);
  s += dot(c, c, 88, C.saffron) + dot(c, c, 82, C.ivory) + line(`M${c - 74} ${c}a74 74 0 1 0 148 0a74 74 0 1 0 -148 0`, C.turqDeep, 2, ` stroke-dasharray="1 6" stroke-linecap="round"`);
  svg("frame.svg", 240, 240, s);
}

// ───────────── door leaf carving (200 × 640), gilded lines on transparent ─────────────
{
  const G = C.saffronLight, g = C.gold;
  let s = line("M8 8H192V632H8Z", g, 5) + line("M17 17H183V623H17Z", G, 1.2);
  // arched upper panel
  s += path("M34 228V118C34 82 72 66 100 40C128 66 166 82 166 118V228Z", C.cobaltDeep, ` stroke="${G}" stroke-width="2.4"`);
  s += line("M42 220V120C42 90 76 76 100 53C124 76 158 90 158 120V220Z", C.turq, 1.6, ` stroke-dasharray="3 4"`);
  s += stem("M100 214V120") + [0, 1, 2].map((i) => leaf(100, 208 - i * 28, -148, 40 - i * 5, C.turqDeep) + leaf(100, 208 - i * 28, -32, 40 - i * 5, C.turqDeep)).join("");
  s += bloom(100, 110, 30) + pomegranate(70, 190, 0.5, -24) + pomegranate(130, 190, 0.5, 24);
  // middle medallion
  s += line("M34 248H166V392H34Z", G, 2);
  s += path(star(100, 320, 66, 66 * STAR8), C.cobaltDeep, ` stroke="${G}" stroke-width="2.4"`);
  s += path(star(100, 320, 52, 52 * STAR8, 8, -67.5), "none", ` stroke="${C.turq}" stroke-width="2"`);
  s += ring(100, 320, 8, path(petal(12, 34, 11), C.turq)) + ring(100, 320, 8, path(petal(14, 22, 6), G), 22.5);
  s += dot(100, 320, 14, C.pom, ` stroke="${G}" stroke-width="3"`);
  // lower girih panel
  s += line("M34 412H166V606H34Z", G, 2);
  for (let row = 0; row < 4; row++) for (let col = 0; col < 3; col++) {
    const x = 56 + col * 44, y = 436 + row * 49;
    s += path(star(x, y, 22, 22 * STAR8), C.cobaltDeep, ` stroke="${g}" stroke-width="1.6"`);
    s += path(star(x, y, 10, 4.6, 8), (row + col) % 2 ? C.turq : G) + dot(x, y, 2.6, C.pom);
  }
  // nails
  for (let y = 38; y <= 602; y += 47) for (const x of [25, 175]) s += dot(x, y, 4, g) + dot(x - 1, y - 1.2, 1.5, G);
  svg("door.svg", 200, 640, s);
}

// ───────────── small pieces ─────────────
// eight-point plate behind a countdown number
svg("star.svg", 100, 100,
  path(star(50, 50, 50, 50 * STAR8), C.cobalt) + path(star(50, 50, 45, 45 * STAR8), "none", ` stroke="${C.saffronLight}" stroke-width="1.2"`) +
  dot(50, 50, 32, C.ivory, ` stroke="${C.turq}" stroke-width="2"`));
{
  let s = line("M8 14H82M158 14H232", C.gold, 1.2) + line("M26 19H82M158 19H214", C.turq, 0.8, ` stroke-dasharray="1 5" stroke-linecap="round"`);
  s += leaf(106, 14, 180, 26, C.turqDeep) + leaf(134, 14, 0, 26, C.turqDeep) + dot(88, 14, 3.4, C.pom) + dot(152, 14, 3.4, C.pom);
  s += path(star(120, 14, 13, 13 * STAR8), C.cobalt) + dot(120, 14, 6, C.ivory) + dot(120, 14, 3, C.saffron);
  svg("divider.svg", 240, 28, s);
}
svg("blossom.svg", 24, 24, ring(12, 12, 5, path(petal(1, 10, 5), C.rose)) + dot(12, 12, 2.4, C.saffron));
svg("paper.svg", 160, 160,
  `<filter id="n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="11" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .45 0 0 0 0 .32 0 0 0 0 .14 0 0 0 .11 0"/></filter><rect width="160" height="160" filter="url(#n)"/>`);

// ───────────── size report ─────────────
const files = ["tile", "crown", "spray", "rosette", "frame", "door", "star", "divider", "blossom", "paper"].map((n) => `${n}.svg`);
let raw = 0, gz = 0;
for (const file of files) {
  const data = readFileSync(OUT + file);
  const z = gzipSync(data).length;
  raw += data.length;
  gz += z;
  console.log(`${file.padEnd(12)} ${(data.length / 1024).toFixed(1)} KB  gzip ${(z / 1024).toFixed(1)} KB`);
}
console.log(`total        ${(raw / 1024).toFixed(1)} KB  gzip ${(gz / 1024).toFixed(1)} KB`);
