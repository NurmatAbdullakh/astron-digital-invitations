// Carnival «The big top» — original illustration generator (TASK-ASTRON-TEMPLATE-CARNIVAL-001, spec §10.22).
//
// A vintage circus poster: striped big-top canopy and curtains, scalloped valance with bulbs, bunting,
// a carousel horse on a twisted brass pole, balloons on strings and a popcorn box. Everything is drawn
// from scratch with simple geometry and seeded variation; nothing is traced or copied.
// Run:  node docs/design/templates-v2/generate-carnival-art.mjs
// Output: public/templates/carnival/*.svg (committed; the app serves the files as static assets).

import { mkdirSync, writeFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";

const OUT = fileURLToPath(new URL("../../../public/templates/carnival/", import.meta.url));
mkdirSync(OUT, { recursive: true });

const r = (n) => { const v = Math.round(n * 10) / 10; return v === 0 ? 0 : v; };
let seed = 97;
const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + ((seed - 1) / 2147483646) * (b - a); };

const C = { ink: "#17313B", red: "#D8342A", redDeep: "#98221D", redLight: "#F0685A", yellow: "#F2B21B", yellowDeep: "#C0820B", yellowLight: "#FFDA6E", teal: "#12807A", tealDeep: "#0B5652", tealLight: "#4FB3AA", cream: "#FFF4D6", creamDeep: "#EDD6A2", white: "#FFFDF5" };

const path = (d, fill, x = "") => `<path d="${d}" fill="${fill}"${x}/>`;
const line = (d, stroke, w, x = "") => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${x}/>`;
const circle = (cx, cy, rad, fill, x = "") => `<circle cx="${r(cx)}" cy="${r(cy)}" r="${r(rad)}" fill="${fill}"${x}/>`;
const ellipse = (cx, cy, rx, ry, fill, x = "") => `<ellipse cx="${r(cx)}" cy="${r(cy)}" rx="${r(rx)}" ry="${r(ry)}" fill="${fill}"${x}/>`;
const grad = (id, stops, x2 = 1, y2 = 0) => `<linearGradient id="${id}" x2="${x2}" y2="${y2}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? "" : ` stop-opacity="${a}"`}/>`).join("")}</linearGradient>`;
const star = (cx, cy, out, fill, points = 5, inner = 0.45, x = "") => path(`M${Array.from({ length: points * 2 }, (_, i) => {
  const a = -Math.PI / 2 + (i * Math.PI) / points, rad = i % 2 ? out * inner : out;
  return `${r(cx + Math.cos(a) * rad)} ${r(cy + Math.sin(a) * rad)}`;
}).join("L")}Z`, fill, x);
const bulb = (x, y, s = 3.2) => circle(x, y, s * 2, C.yellowLight, ` opacity=".28"`) + circle(x, y, s, C.yellowLight) + circle(x - s * 0.3, y - s * 0.3, s * 0.4, "#FFF");

const made = [];
const svg = (name, w, h, inner, extra = "") => {
  writeFileSync(OUT + name, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"${extra}>${inner}</svg>`);
  made.push(name);
};

// ───────────── canopy: stripes fanning from the king pole (stretched to the page width) ─────────────
{
  const W = 390, H = 150, ax = 195, ay = -100, n = 30;
  let s = "";
  const edge = (i) => -330 + (1050 * i) / n;
  for (let i = 0; i < n; i++) {
    const a = edge(i), b = edge(i + 1), red = i % 2 === 0;
    s += path(`M${ax} ${ay}L${r(a)} ${H}L${r(b)} ${H}Z`, red ? "url(#cr)" : "url(#cc)")
      + line(`M${ax} ${ay}L${r(a)} ${H}`, C.ink, 0.8, ` opacity=".35"`)
      + line(`M${ax} ${ay}L${r(a + (b - a) * 0.3)} ${H}`, "#FFF", 2.4, ` opacity=".16"`)
      + line(`M${ax} ${ay}L${r(a + (b - a) * 0.82)} ${H}`, C.ink, 3, ` opacity=".07"`);
  }
  s += `<rect width="${W}" height="${H}" fill="url(#dusk)"/>`;
  svg("canopy.svg", W, H, `<defs>${grad("cr", [[0, C.redDeep], [1, C.red]], 0, 1)}${grad("cc", [[0, C.creamDeep], [1, C.cream]], 0, 1)}${grad("dusk", [[0, C.ink, 0.45], [0.5, C.ink, 0], [0.86, C.ink, 0], [1, C.ink, 0.3]], 0, 1)}</defs>${s}`, ` preserveAspectRatio="none"`);
}

// ───────────── valance: two scallops per tile, gold braid, tassels and bulbs ─────────────
{
  const W = 78, H = 58;
  let s = "";
  [[0, C.teal, C.tealDeep], [39, C.yellow, C.yellowDeep]].forEach(([x, fill, deep]) => {
    s += path(`M${x} 10H${x + 39}V28C${x + 39} 52 ${x} 52 ${x} 28Z`, fill)
      + line(`M${x + 3} 12V29C${x + 4} 46 ${x + 35} 46 ${x + 36} 29V12`, C.cream, 1.4, ` stroke-dasharray="3 3"`)
      + line(`M${x + 39} 28C${x + 39} 52 ${x} 52 ${x} 28`, deep, 2.6)
      + star(x + 19.5, 27, 7.5, C.cream) + star(x + 19.5, 27, 3, deep)
      + line(`M${x + 19.5} 46v4`, C.yellowDeep, 1.4) + circle(x + 19.5, 51, 3, C.yellow) + path(`M${x + 17} 52l-1.5 5h8l-1.5-5Z`, C.yellow);
  });
  s += `<rect width="${W}" height="11" fill="${C.redDeep}"/><rect y="9" width="${W}" height="3" fill="${C.yellow}"/>`;
  for (let x = 6.5; x < W; x += 13) s += bulb(x, 5.5, 2.6);
  svg("valance.svg", W, H, s);
}

// ───────────── curtain: a striped drape tied back (left side; the right one is mirrored) ─────────────
{
  const W = 80, H = 520, tie = 300;
  const xAt = (t, top, waist, foot) => [top * t, waist * t, foot * t];
  let s = "";
  const n = 7;
  for (let i = n - 1; i >= 0; i--) {
    const t = (i + 1) / n;
    const [a, b, c] = xAt(t, 78, 24, 62);
    s += path(`M0 0H${r(a)}C${r(a - 2)} 130 ${r(b + 6)} 230 ${r(b)} ${tie}C${r(b + 4)} 370 ${r(c - 6)} 450 ${r(c)} ${H - 8 - (i % 2) * 8}L0 ${H}Z`, i % 2 ? "url(#cc)" : "url(#cr)");
    s += line(`M${r(a)} 0C${r(a - 2)} 130 ${r(b + 6)} 230 ${r(b)} ${tie}C${r(b + 4)} 370 ${r(c - 6)} 450 ${r(c)} ${H - 8 - (i % 2) * 8}`, C.ink, 1, ` opacity=".3"`);
  }
  s += path(`M0 ${tie - 14}Q18 ${tie - 2} 30 ${tie - 8}l2 16Q18 ${tie + 20} 0 ${tie + 10}Z`, C.yellow)
    + line(`M0 ${tie - 6}Q18 ${tie + 7} 31 ${tie}`, C.yellowDeep, 1.6, ` stroke-dasharray="2 3"`)
    + circle(27, tie + 2, 7, C.yellow) + circle(25, tie, 2.4, C.yellowLight)
    + path(`M22 ${tie + 7}l-6 34h24l-8-34Z`, C.yellow);
  for (let x = 19; x < 39; x += 3.4) s += line(`M${r(x + 3)} ${tie + 18}L${r(x)} ${tie + 40}`, C.yellowDeep, 1.1);
  svg("curtain.svg", W, H, `<defs>${grad("cr", [[0, C.redDeep], [0.6, C.red], [1, C.redLight]])}${grad("cc", [[0, C.creamDeep], [0.7, C.cream], [1, C.white]])}</defs>${s}`, ` preserveAspectRatio="none"`);
}

// ───────────── bunting tile: a sagging string of seven patterned flags ─────────────
{
  const W = 390, H = 56;
  const y = (x) => 6 + 20 * 4 * (x / W) * (1 - x / W);
  let s = line(`M0 6Q${W / 2} 46 ${W} 6`, C.ink, 1.4);
  const fills = [C.red, C.yellow, C.teal, C.cream];
  for (let i = 0; i < 11; i++) {
    const x = 8 + i * 35, x2 = x + 24, fill = fills[i % 4];
    const mx = (x + x2) / 2, my = (y(x) + y(x2)) / 2;
    s += path(`M${x} ${r(y(x))}L${x2} ${r(y(x2))}L${r(mx)} ${r(my + 25)}Z`, fill, ` stroke="${C.ink}" stroke-width=".9" stroke-linejoin="round"`);
    if (i % 3 === 0) s += star(mx, my + 8, 4.6, i % 4 === 1 ? C.red : C.cream);
    else if (i % 3 === 1) s += circle(mx, my + 6, 2.4, C.white) + circle(mx - 3.4, my + 10, 1.4, C.white) + circle(mx + 1, my + 13, 1.6, C.white);
    else s += line(`M${x + 4} ${r(my + 6)}H${x2 - 4}M${x + 8} ${r(my + 12)}H${x2 - 8}`, i % 4 === 3 ? C.red : C.cream, 2.2);
    s += circle(mx, my + 0.4, 1.6, C.ink);
  }
  svg("bunting.svg", W, H, s);
}

// ───────────── the carousel horse (faces left) on its twisted brass pole ─────────────
{
  const outline = ` stroke="${C.ink}" stroke-width="2" stroke-linejoin="round"`;
  /** A leg: an outlined, jointed limb ending in a gilded hoof. */
  const leg = ([x0, y0], [kx, ky], [fx, fy], w, fill, hoofAngle) => {
    const upper = `M${x0} ${y0}L${kx} ${ky}`, lower = `M${kx} ${ky}L${fx} ${fy}`;
    return line(upper, C.ink, w + 4) + line(lower, C.ink, w * 0.56 + 4) + line(upper, fill, w) + line(lower, fill, w * 0.56)
      + circle(kx, ky, w * 0.34, fill)
      + `<g transform="translate(${fx} ${fy}) rotate(${hoofAngle})">${path("M-7-3H7L10 11H-10Z", C.yellow, outline)}${line("M-8 3H8", C.yellowDeep, 1.6)}${line("M-3 0v7", C.yellowLight, 1.6)}</g>`;
  };
  /** A lock of mane or tail: a tapering S with two strands inside. */
  const lock = (x, y, c1x, c1y, c2x, c2y, ex, ey, w, fill) =>
    path(`M${x} ${y}C${c1x} ${c1y} ${c2x} ${c2y} ${ex} ${ey}C${c2x - w * 0.4} ${c2y + w} ${c1x - w * 0.6} ${c1y + w} ${x - w * 0.5} ${y + w * 0.7}Z`, fill, ` stroke="${C.ink}" stroke-width="1.3" stroke-linejoin="round"`)
    + line(`M${x} ${y + w * 0.3}C${c1x - w * 0.2} ${c1y + w * 0.4} ${c2x - w * 0.2} ${c2y + w * 0.45} ${ex} ${ey}`, C.yellowDeep, 1, ` opacity=".75"`)
    + line(`M${x - w * 0.2} ${y + w * 0.55}C${c1x - w * 0.4} ${c1y + w * 0.75} ${c2x - w * 0.3} ${c2y + w * 0.75} ${r(c2x + (ex - c2x) * 0.6)} ${r(c2y + (ey - c2y) * 0.75)}`, C.yellowLight, 1, ` opacity=".9"`);

  // pole: behind the whole horse, then a short piece is redrawn over the saddle
  const pole = (y0, y1) => {
    let s = `<rect x="162" y="${y0}" width="12" height="${y1 - y0}" fill="url(#brass)" stroke="${C.ink}" stroke-width="1.4"/>`;
    for (let y = y0 + 4; y < y1 - 8; y += 13) s += line(`M163 ${y + 8}C167 ${y + 7} 170 ${y + 3} 173 ${y}`, C.yellowDeep, 3) + line(`M163 ${y + 12}C167 ${y + 11} 170 ${y + 7} 173 ${y + 4}`, C.cream, 1.2);
    return s;
  };
  let s = ellipse(166, 312, 82, 7, C.ink, ` opacity=".14"`) + pole(20, 306)
    + circle(168, 14, 10, "url(#brass)", ` stroke="${C.ink}" stroke-width="1.6"`) + circle(165, 11, 3, "#FFF", ` opacity=".7"`)
    + path("M150 306h36l8 10h-52Z", "url(#brass)", outline) + `<rect x="155" y="20" width="26" height="6" rx="3" fill="${C.yellow}" stroke="${C.ink}" stroke-width="1.4"/>`;

  // tail: flowing locks behind the rump
  s += lock(238, 156, 282, 138, 272, 210, 304, 222, 17, "url(#mane)")
    + lock(238, 164, 286, 168, 254, 236, 290, 256, 16, "url(#mane)")
    + lock(236, 172, 266, 188, 242, 240, 262, 270, 12, "url(#mane)")
    + lock(240, 152, 272, 124, 288, 172, 306, 176, 10, "url(#mane)");

  // far legs (in shade)
  s += leg([140, 204], [108, 236], [88, 268], 19, C.creamDeep, 38) + leg([208, 196], [234, 240], [266, 268], 22, C.creamDeep, -48);

  // body, neck and head
  const body = "M112 66C131 63 150 82 157 108C163 130 173 146 191 147C210 147 226 138 241 150C257 164 256 192 242 207C228 221 210 210 191 214C169 221 140 223 123 210C107 198 97 176 100 155C102 139 109 128 99 115C92 119 85 134 74 142C65 151 50 146 51 133C54 121 70 111 79 97C88 85 93 70 112 66Z";
  s += path(body, "url(#coat)", ` stroke="${C.ink}" stroke-width="2.4" stroke-linejoin="round"`);
  // modelling: belly shade, haunch and shoulder turns, muzzle
  s += line("M128 207C150 217 176 214 196 208C214 204 232 212 244 199", C.yellowDeep, 6, ` opacity=".16"`)
    + line("M224 154C206 164 204 190 218 207", C.yellowDeep, 2, ` opacity=".45"`)
    + line("M122 156C138 162 142 186 132 204", C.yellowDeep, 2, ` opacity=".45"`)
    + line("M112 120C118 134 116 146 110 156", C.yellowDeep, 1.6, ` opacity=".4"`)
    + ellipse(64, 137, 11, 8.500, "#F3B9A4", ` opacity=".75" transform="rotate(-35 64 137)"`)
    + ellipse(58.500, 133, 2.400, 3.200, C.ink, ` transform="rotate(35 58.500 133)"`)
    + line("M55 144q8 3 16-3", C.ink, 1.4);
  // eye with lashes, cheek rosette
  s += path("M82 101q6-7 13-2q-5 7-13 2Z", "#FFF", ` stroke="${C.ink}" stroke-width="1.4"`) + circle(88, 101, 2.8, C.ink) + circle(87, 100, 0.9, "#FFF")
    + line("M82 99q7-9 15-3M94 96l4-3M96 98l4-1", C.ink, 1.3) + circle(98, 112, 4.600, C.redLight, ` opacity=".35"`);
  // ears
  s += path("M110 68C110 54 116 46 122 42C126 52 126 62 120 71Z", "url(#coat)", outline) + path("M115 63C115 56 118 51 121 48C123 54 122 60 119 65Z", "#F3B9A4")
    + path("M101 72C98 60 101 52 106 47C112 54 114 62 110 71Z", "url(#coat)", outline) + path("M104 66C103 59 104 56 106 53C109 58 110 62 108 67Z", "#F3B9A4");

  // plume on the head
  for (const [dx, dy, c] of [[-8, -34, C.teal], [8, -38, C.red], [22, -28, C.yellow]]) {
    s += path(`M113 66C${r(108 + dx * 0.4)} ${r(58 + dy * 0.5)} ${r(112 + dx)} ${r(62 + dy)} ${r(128 + dx)} ${r(66 + dy)}C${r(122 + dx)} ${r(74 + dy)} ${r(122 + dx * 0.4)} ${r(68 + dy * 0.3)} 117 68Z`, c, outline)
      + line(`M114 66Q${r(111 + dx * 0.7)} ${r(64 + dy * 0.85)} ${r(124 + dx)} ${r(66 + dy)}`, C.cream, 1);
  }

  // mane down the neck
  s += lock(116, 66, 146, 58, 140, 92, 168, 90, 13, "url(#mane)")
    + lock(128, 74, 164, 76, 148, 114, 184, 112, 14, "url(#mane)")
    + lock(140, 88, 176, 100, 154, 134, 192, 136, 14, "url(#mane)")
    + lock(148, 106, 180, 126, 160, 156, 188, 164, 13, "url(#mane)")
    + lock(154, 126, 172, 146, 158, 172, 170, 184, 10, "url(#mane)")
    + lock(110, 68, 98, 68, 92, 84, 80, 86, 8, "url(#mane)");

  // bridle and reins
  s += line("M70 112L84 140M80 96C90 108 98 112 108 112M112 68C106 86 100 100 84 112L70 126", C.red, 4.2)
    + line("M74 140C92 176 128 176 156 154", C.red, 3.2) + line("M74 140C92 176 128 176 156 154", C.yellowLight, 1, ` stroke-dasharray="1 6"`);
  for (const [x, y] of [[70, 126], [84, 112], [108, 112], [74, 140]]) s += circle(x, y, 4.2, C.yellow, ` stroke="${C.ink}" stroke-width="1.2"`) + circle(x - 1, y - 1, 1.3, "#FFF");

  // breast collar with tassels
  s += path("M101 162C118 186 140 190 158 176L162 186C142 204 116 200 100 176Z", C.teal, outline) + line("M102 168C118 191 140 196 158 181", C.yellowLight, 2, ` stroke-dasharray=".1 7"`);
  for (const [x, y] of [[110, 189], [126, 196], [143, 193]]) s += line(`M${x} ${y}v5`, C.yellowDeep, 1.4) + circle(x, y + 6, 3, C.yellow, ` stroke="${C.ink}" stroke-width="1"`) + path(`M${x - 3} ${y + 8}l-2 9h10l-2-9Z`, C.yellow, ` stroke="${C.ink}" stroke-width="1"`);

  // saddle cloth with scalloped hem, gold fringe and studs; then the saddle
  s += path("M152 148C172 156 198 154 218 146L226 196C214 204 208 194 198 201C188 208 180 196 171 204C162 211 156 200 148 204Z", C.red, outline)
    + path("M157 156C174 162 196 161 213 153L219 190C205 197 176 200 154 197Z", "none", ` stroke="${C.yellow}" stroke-width="3"`)
    + path("M160 161C176 167 194 166 210 159L214 184C200 190 176 193 158 191Z", C.redDeep, ` opacity=".55"`)
    + star(186, 178, 11, C.yellow, 5, 0.45, outline) + star(186, 178, 4, C.cream);
  for (let i = 0; i <= 8; i++) { const x = 162 + i * 6; s += circle(x, 193 - i * 0.4, 1.5, C.cream); }
  for (let x = 150; x <= 224; x += 4) s += line(`M${x} ${r(205 - (x - 150) * 0.07)}l-1 8`, C.yellow, 2);
  s += path("M156 148C158 134 166 130 170 140C184 150 200 146 208 132C214 124 224 132 220 144C212 160 172 166 156 148Z", C.teal, outline)
    + line("M164 150C178 157 198 154 212 141", C.tealLight, 2.4) + line("M162 144C176 156 202 154 216 136", C.yellow, 1.6, ` stroke-dasharray="2 3"`);
  // girth, stirrup
  s += line("M186 194L184 216", C.tealDeep, 6) + line("M176 206L174 232", C.ink, 2) + path("M166 232h16l3 12h-22Z", "none", ` stroke="${C.yellowDeep}" stroke-width="3.4" stroke-linejoin="round"`);
  // pole passes in front of the rider's place
  s += pole(92, 142);

  // near legs
  s += leg([124, 196], [82, 220], [92, 253], 22, "#FFF7E2", -8) + leg([230, 192], [256, 232], [232, 268], 26, "#FFF7E2", 28);
  // garland of flowers over the near haunch
  for (const [x, y, c] of [[226, 160, C.yellow], [240, 172, C.cream], [240, 190, C.teal]]) {
    for (let k = 0; k < 6; k++) s += circle(x + Math.cos((k * Math.PI) / 3) * 5.5, y + Math.sin((k * Math.PI) / 3) * 5.5, 4, c, ` stroke="${C.ink}" stroke-width=".8"`);
    s += circle(x, y, 3.6, C.red, ` stroke="${C.ink}" stroke-width=".8"`);
  }
  // sparkles around
  for (const [x, y, z] of [[42, 60, 9], [58, 40, 4], [276, 96, 8], [292, 128, 4], [36, 206, 5], [286, 292, 6], [70, 296, 4]]) s += star(x, y, z, C.yellow, 4, 0.3);

  svg("horse.svg", 320, 320, `<defs>${grad("coat", [[0, "#FFFDF4"], [0.55, "#FFF6DF"], [1, "#EBD3A4"]], 0.4, 1)}${grad("mane", [[0, C.yellowLight], [0.55, C.yellow], [1, "#E07F18"]], 1, 1)}${grad("brass", [[0, "#B9790A"], [0.4, "#FFDE7A"], [0.62, "#F2B21B"], [1, "#9A6305"]])}</defs>${s}`);
}

// ───────────── balloons on strings ─────────────
{
  const balloon = (x, y, rx, fill, deep, motif) => {
    const ry = rx * 1.18;
    let s = path(`M${x} ${r(y - ry)}C${r(x + rx * 1.34)} ${r(y - ry)} ${r(x + rx * 1.16)} ${r(y + ry * 0.5)} ${x} ${r(y + ry)}C${r(x - rx * 1.16)} ${r(y + ry * 0.5)} ${r(x - rx * 1.34)} ${r(y - ry)} ${x} ${r(y - ry)}Z`, fill, ` stroke="${C.ink}" stroke-width="1.6"`)
      + path(`M${r(x + rx * 0.5)} ${r(y - ry * 0.7)}C${r(x + rx * 1.15)} ${r(y - ry * 0.1)} ${r(x + rx * 0.6)} ${r(y + ry * 0.65)} ${x} ${r(y + ry * 0.92)}C${r(x + rx * 0.5)} ${r(y + ry * 0.4)} ${r(x + rx * 0.85)} ${r(y - ry * 0.15)} ${r(x + rx * 0.5)} ${r(y - ry * 0.7)}Z`, deep, ` opacity=".6"`)
      + ellipse(x - rx * 0.45, y - ry * 0.45, rx * 0.17, ry * 0.26, "#FFF", ` opacity=".7" transform="rotate(32 ${r(x - rx * 0.45)} ${r(y - ry * 0.45)})"`)
      + path(`M${x - 4} ${r(y + ry + 6)}l4-7 4 7Z`, deep, ` stroke="${C.ink}" stroke-width="1"`);
    if (motif === "star") s += star(x, y, rx * 0.42, C.cream);
    if (motif === "stripe") s += line(`M${r(x - rx * 0.96)} ${r(y - 2)}Q${x} ${r(y + 8)} ${r(x + rx * 0.96)} ${r(y - 2)}`, C.cream, 5) + line(`M${r(x - rx * 0.8)} ${r(y + 10)}Q${x} ${r(y + 20)} ${r(x + rx * 0.8)} ${r(y + 10)}`, C.cream, 2.4);
    return s;
  };
  const knot = [62, 236];
  const set = [[34, 62, 27, C.teal, C.tealDeep, "stripe"], [86, 42, 29, C.red, C.redDeep, "star"], [70, 98, 24, C.yellow, C.yellowDeep, "star"]];
  let s = set.map(([x, y, rx]) => line(`M${x} ${r(y + rx * 1.18 + 5)}C${x - 12} ${r(y + 80)} ${knot[0] + 14} ${knot[1] - 70} ${knot[0]} ${knot[1]}`, C.ink, 1)).join("");
  s += set.map((b) => balloon(...b)).join("");
  s += line(`M${knot[0]} ${knot[1]}c-4 12 10 18 2 34M${knot[0]} ${knot[1]}c8 8-4 18 12 28`, C.red, 2)
    + path(`M${knot[0]} ${knot[1]}l-12-6 1 12ZM${knot[0]} ${knot[1]}l12-7 0 13Z`, C.red, ` stroke="${C.ink}" stroke-width="1"`) + circle(knot[0], knot[1], 3.4, C.yellow);
  svg("balloons.svg", 124, 270, s);
}

// ───────────── popcorn box ─────────────
{
  let s = ellipse(60, 146, 44, 5, C.ink, ` opacity=".15"`);
  const kernel = (x, y, z) => {
    let o = "";
    const pts = [[0, -0.7], [0.72, -0.2], [0.45, 0.6], [-0.45, 0.6], [-0.72, -0.2]];
    for (const [dx, dy] of pts) o += circle(x + dx * z, y + dy * z, z * 0.72, C.ink);
    for (const [dx, dy] of pts) o += circle(x + dx * z, y + dy * z, z * 0.72 - 1.1, C.cream);
    return o + circle(x, y, z * 0.7, C.cream) + circle(x - z * 0.3, y - z * 0.45, z * 0.3, "#FFF") + line(`M${r(x - z * 0.2)} ${r(y + z * 0.35)}q${r(z * 0.35)}-${r(z * 0.35)} ${r(z * 0.7)}-${r(z * 0.1)}`, C.yellow, 1.6) + circle(x + z * 0.25, y + z * 0.15, 1.3, C.yellowDeep);
  };
  for (const [x, y] of [[36, 46], [57, 34], [80, 45], [25, 58], [46, 55], [68, 52], [93, 58], [58, 20], [38, 32], [78, 30], [34, 64], [58, 64], [82, 64]]) s += kernel(x + rnd(-2, 2), y + rnd(-2, 2), rnd(9, 11));
  s += path("M14 66H106L92 146H28Z", C.white, ` stroke="${C.ink}" stroke-width="2" stroke-linejoin="round"`);
  for (let i = 0; i < 4; i++) { const x = 14 + i * 26.3, b = 28 + i * 17.9; s += path(`M${r(x)} 66h13.1L${r(b + 9)} 146H${r(b)}Z`, C.red); }
  s += path("M14 66H106L104 77H16Z", C.yellow, ` stroke="${C.ink}" stroke-width="1.6"`)
    + path("M84 77h20L92 146H76Z", C.ink, ` opacity=".1"`)
    + ellipse(60, 108, 24, 19, C.yellow, ` stroke="${C.ink}" stroke-width="1.8"`) + ellipse(60, 108, 19, 14, "none", ` stroke="${C.cream}" stroke-width="1.6" stroke-dasharray="2 3"`)
    + star(60, 109, 12, C.red, 5, 0.45, ` stroke="${C.ink}" stroke-width="1.2"`);
  s += kernel(13, 142, 8) + kernel(106, 140, 7) + kernel(100, 149, 5.5);
  svg("popcorn.svg", 120, 156, s);
}

// ───────────── rosette badge: the age (or a star) sits on it ─────────────
{
  let s = "";
  for (let i = 0; i < 24; i++) { const a = (i * Math.PI) / 12; s += circle(60 + Math.cos(a) * 49, 60 + Math.sin(a) * 49, 8.500, i % 2 ? C.teal : C.red); }
  s += circle(60, 60, 50, C.yellow) + circle(60, 60, 43, C.cream, ` stroke="${C.ink}" stroke-width="1.6"`) + circle(60, 60, 38, "none", ` stroke="${C.red}" stroke-width="2" stroke-dasharray=".1 6" stroke-linecap="round"`);
  for (let i = 0; i < 24; i++) { const a = (i * Math.PI) / 12; s += line(`M${r(60 + Math.cos(a) * 44.500)} ${r(60 + Math.sin(a) * 44.500)}L${r(60 + Math.cos(a) * 49)} ${r(60 + Math.sin(a) * 49)}`, C.yellowDeep, 1.4); }
  svg("badge.svg", 120, 120, s);
}

// ───────────── fairground skyline: tents, a big wheel and pennants (closing and footer) ─────────────
{
  const W = 390, H = 100;
  let s = "";
  const wheel = (cx, cy, R) => {
    let o = line(`M${cx - 22} ${H}L${cx} ${cy}L${cx + 22} ${H}`, C.ink, 2.4) + circle(cx, cy, R, "none", ` stroke="${C.teal}" stroke-width="2.6"`) + circle(cx, cy, R * 0.72, "none", ` stroke="${C.teal}" stroke-width="1.2"`);
    for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R; o += line(`M${cx} ${cy}L${r(x)} ${r(y)}`, C.ink, 0.8) + path(`M${r(x - 5)} ${r(y)}h10q-1 8-5 8t-5-8Z`, [C.red, C.yellow][i % 2], ` stroke="${C.ink}" stroke-width=".9"`); }
    return o + circle(cx, cy, 4, C.yellow, ` stroke="${C.ink}"`);
  };
  const tent = (cx, w, top, fill) => {
    const eave = H - 30, x0 = cx - w / 2;
    let o = `<rect x="${r(x0 + 6)}" y="${eave}" width="${w - 12}" height="30" fill="${C.cream}" stroke="${C.ink}" stroke-width="1.2"/>`;
    for (let i = 0; i < 4; i++) o += `<rect x="${r(x0 + 6 + (w - 12) * (i / 4))}" y="${eave}" width="${r((w - 12) / 8)}" height="30" fill="${fill}"/>`;
    o += path(`M${cx - 11} ${H}Q${cx - 9} ${eave + 8} ${cx} ${eave + 4}Q${cx + 9} ${eave + 8} ${cx + 11} ${H}Z`, C.ink);
    const roof = `M${x0} ${eave}Q${r(cx - w * 0.14)} ${r(eave - (eave - top) * 0.3)} ${cx} ${top}Q${r(cx + w * 0.14)} ${r(eave - (eave - top) * 0.3)} ${r(x0 + w)} ${eave}Z`;
    o += path(roof, C.cream, ` stroke="${C.ink}" stroke-width="1.4"`);
    for (let i = 0; i < 6; i += 2) o += path(`M${cx} ${top}L${r(x0 + (w * i) / 6)} ${eave}H${r(x0 + (w * (i + 1)) / 6)}Z`, fill);
    for (let i = 0; i < 8; i++) { const x = x0 + (w * i) / 8; o += path(`M${r(x)} ${eave}h${r(w / 8)}q-${r(w / 16)} 9-${r(w / 8)} 0Z`, i % 2 ? fill : C.yellow, ` stroke="${C.ink}" stroke-width=".8"`); }
    return o + line(`M${cx} ${top}v-13`, C.ink, 1.4) + path(`M${cx} ${top - 13}l14 4-14 5Z`, fill === C.red ? C.teal : C.red);
  };
  s += wheel(318, 54, 38) + tent(56, 84, 36, C.teal) + tent(166, 140, 16, C.red) + tent(258, 66, 46, C.teal);
  for (const [x, y, z] of [[108, 24, 5], [232, 18, 4], [16, 40, 4], [374, 14, 5]]) s += star(x, y, z, C.yellow, 4, 0.3);
  s += line(`M0 ${H - 1}H${W}`, C.ink, 2);
  svg("skyline.svg", W, H, s);
}

// ───────────── paper: aged poster stock, grain and print speckles ─────────────
{
  let dots = "";
  for (let i = 0; i < 46; i++) dots += circle(rnd(0, 200), rnd(0, 200), rnd(0.4, 1.3), "#8A5A12", ` opacity="${r(rnd(0.1, 0.3))}"`);
  svg("paper.svg", 200, 200, `<filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="3" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .52  0 0 0 0 .36  0 0 0 0 .1  0 0 0 .13 0"/></filter><rect width="200" height="200" filter="url(#n)"/>${dots}`);
}

let total = 0;
for (const name of made) { const size = statSync(OUT + name).size; total += size; console.log(name.padEnd(16), (size / 1024).toFixed(1), "KB"); }
console.log("total", (total / 1024).toFixed(1), "KB");
