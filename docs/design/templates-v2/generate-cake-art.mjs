// Cake «Make a wish» — original illustration generator (TASK-ASTRON-TEMPLATE-CAKE-001, spec §10.21).
//
// A four-tier patisserie cake on a porcelain stand: ribbed buttercream, a raspberry glaze, piped
// shells and rosettes, raspberries, satin ribbons, sprinkles and candles. Everything is drawn from
// scratch with simple geometry and seeded variation; nothing is traced or copied.
// Run:  node docs/design/templates-v2/generate-cake-art.mjs
// Output: public/templates/cake/*.svg (committed; the app serves the files as static assets).

import { mkdirSync, writeFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";

const OUT = fileURLToPath(new URL("../../../public/templates/cake/", import.meta.url));
mkdirSync(OUT, { recursive: true });

const r = (n) => { const v = Math.round(n * 10) / 10; return v === 0 ? 0 : v; };
let seed = 41;
const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + ((seed - 1) / 2147483646) * (b - a); };

const C = { peach: "#F6A98B", peachDeep: "#DE7D62", peachLight: "#FFD2BC", cream: "#FFF1DC", creamDeep: "#EBCFA8", rasp: "#B8245A", raspDeep: "#7E1440", raspLight: "#E0507F", blush: "#F9CBC6", gold: "#D9A441", goldLight: "#F8DC96", mint: "#9CC3AB", white: "#FFFDF8" };
const confetti = [C.rasp, C.gold, C.mint, C.white, C.raspLight, C.peachDeep];

const path = (d, fill, x = "") => `<path d="${d}" fill="${fill}"${x}/>`;
const line = (d, stroke, w, x = "") => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${x}/>`;
const circle = (cx, cy, rad, fill, x = "") => `<circle cx="${r(cx)}" cy="${r(cy)}" r="${r(rad)}" fill="${fill}"${x}/>`;
const ellipse = (cx, cy, rx, ry, fill, x = "") => `<ellipse cx="${r(cx)}" cy="${r(cy)}" rx="${r(rx)}" ry="${r(ry)}" fill="${fill}"${x}/>`;
const grad = (id, stops, x2 = 1, y2 = 0) => `<linearGradient id="${id}" x2="${x2}" y2="${y2}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? "" : ` stop-opacity="${a}"`}/>`).join("")}</linearGradient>`;
const body = (id, deep, mid, light) => grad(id, [[0, deep], [0.18, mid], [0.38, light], [0.62, mid], [1, deep]]);

const made = [];
const svg = (name, w, h, inner, extra = "") => {
  writeFileSync(OUT + name, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"${extra}>${inner}</svg>`);
  made.push(name);
};

// ───────────── cake: four tiers in one coordinate box, so they can stack one by one ─────────────
const W = 360, H = 400, MID = 180;
// [top y, bottom y, width]
const T = { 1: [262, 344, 270], 2: [190, 270, 214], 3: [124, 198, 160], 4: [68, 132, 108] };
const geo = (n) => { const [top, bot, w] = T[n]; return { top, bot, w, x: MID - w / 2, ry: w * 0.075 }; };
/** The front of a cylinder: from the back of the top ellipse to the front of the bottom one. */
const side = ({ x, w, top, bot, ry }) => `M${r(x)} ${r(top)}A${r(w / 2)} ${r(ry)} 0 0 1 ${r(x + w)} ${r(top)}V${r(bot - ry)}A${r(w / 2)} ${r(ry)} 0 0 1 ${r(x)} ${r(bot - ry)}Z`;
/** y of the front edge of an ellipse at height `y`, at position t (0..1) across the tier. */
const front = ({ x, w, ry }, y, t) => [x + w * t, y + ry * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2))];

function tier(n, fill, topFill) {
  const g = geo(n);
  return path(side(g), fill)
    + path(side(g), "url(#shade)")
    + ellipse(MID, g.top, g.w / 2, g.ry, topFill)
    + ellipse(MID - g.w * 0.06, g.top - g.ry * 0.12, g.w * 0.36, g.ry * 0.62, "#FFF", ` opacity=".22"`);
}
/** Glaze running over the top edge, with rounded drops of uneven length. */
function drip(n, fill, count, depth) {
  const g = geo(n);
  let d = `M${r(g.x)} ${r(g.top)}A${r(g.w / 2)} ${r(g.ry)} 0 0 1 ${r(g.x + g.w)} ${r(g.top)}`;
  const lens = [1, 0.45, 1.5, 0.6, 0.95, 0.35, 1.25, 0.7];
  d += `V${r(g.top + 6)}`;
  let shine = "";
  for (let i = 0; i < count; i++) {
    const t0 = 1 - i / count, t1 = 1 - (i + 1) / count;
    const [ax, ay] = front(g, g.top + 6, t0), [bx, by] = front(g, g.top + 6, t1);
    const len = depth * lens[(i + n * 3) % lens.length];
    const step = ax - bx, c1 = ax - step * 0.3, c2 = ax - step * 0.68, low = (ay + by) / 2 + len;
    d += `C${r(c1)} ${r(ay + 3)} ${r(c1 + step * 0.04)} ${r(low + 6)} ${r((c1 + c2) / 2)} ${r(low + 6)}S${r(c2)} ${r(by)} ${r(bx)} ${r(by)}`;
    if (len > depth * 0.8) shine += line(`M${r((c1 + c2) / 2 - step * 0.09)} ${r(ay + 6)}v${r(len * 0.55)}`, "#FFF", 2.2, ` opacity=".55"`);
  }
  return path(`${d}Z`, fill) + shine + ellipse(MID - g.w * 0.12, g.top - g.ry * 0.25, g.w * 0.2, g.ry * 0.3, "#FFF", ` opacity=".35"`);
}
/** Piped shells around the base of a tier. */
function shells(n, fill, shadow, count, size) {
  const g = geo(n);
  let s = "";
  for (let i = 0; i <= count; i++) {
    const [x, y] = front(g, g.bot - g.ry, i / count);
    s += ellipse(x, y + 1.6, size * 1.05, size * 0.8, shadow, ` opacity=".35"`)
      + ellipse(x, y, size, size * 0.82, fill)
      + line(`M${r(x - size * 0.55)} ${r(y + size * 0.1)}q${r(size * 0.5)} ${r(-size * 0.85)} ${r(size * 1.1)} ${r(-size * 0.15)}`, shadow, 0.9, ` opacity=".55"`);
  }
  return s;
}
const pearls = (n, y, count, rad) => {
  const g = geo(n);
  return Array.from({ length: count + 1 }, (_, i) => {
    const [x, py] = front(g, y, i / count);
    return circle(x, py, rad, "url(#pearl)");
  }).join("");
};
function sprinkles(n, y0, y1, count) {
  const g = geo(n);
  let s = "";
  for (let i = 0; i < count; i++) {
    const t = 0.04 + (0.92 * (i + rnd(0.1, 0.9))) / count, k = rnd();
    const [x, y] = front(g, y0 + (y1 - y0) * k * k, t);
    s += line(`M${r(x)} ${r(y)}l${r(rnd(-5, 5))} ${r(rnd(-4, 4))}`, confetti[i % confetti.length], 3);
  }
  return s;
}
function raspberry(x, y, s = 1) {
  let out = ellipse(x, y + 7 * s, 8 * s, 3 * s, C.raspDeep, ` opacity=".3"`) + circle(x, y, 7.6 * s, C.raspDeep);
  for (const [dx, dy] of [[-4, -3], [1.4, -5], [5, -1], [-5, 2.4], [0, 0], [3.6, 4], [-1.6, 5]]) {
    out += circle(x + dx * s, y + dy * s, 2.9 * s, C.rasp) + circle(x + (dx - 0.8) * s, y + (dy - 0.9) * s, 0.9 * s, "#FFB3CB");
  }
  return out;
}
/** A piped rosette: a swirl of cream. */
function rosette(x, y, s, fill, shade) {
  let out = ellipse(x, y + s * 0.45, s * 1.1, s * 0.6, shade, ` opacity=".35"`) + ellipse(x, y, s, s * 0.82, fill);
  out += line(`M${r(x + s * 0.75)} ${r(y)}C${r(x + s * 0.5)} ${r(y - s * 0.85)} ${r(x - s * 0.9)} ${r(y - s * 0.7)} ${r(x - s * 0.7)} ${r(y + s * 0.1)}S${r(x + s * 0.45)} ${r(y + s * 0.55)} ${r(x + s * 0.35)} ${r(y - s * 0.1)}S${r(x - s * 0.3)} ${r(y - s * 0.3)} ${r(x - s * 0.15)} ${r(y)}`, shade, 1.3, ` opacity=".75"`);
  return out;
}
const leaf = (x, y, a, s = 1) => `<g transform="translate(${r(x)} ${r(y)}) rotate(${a}) scale(${s})">${path("M0 0C6-9 18-9 25 0C18 9 6 9 0 0Z", C.mint)}${line("M2 0h19", "#5F8C72", 1)}</g>`;

/** A satin bow with two swallow-cut tails, centred on (x, y). */
function bow(x, y, s) {
  return `<g transform="translate(${r(x)} ${r(y)}) scale(${s})">`
    + path("M-4 4C-12 20-22 32-34 40l12 1 2 12C-8 40 0 22 4 6Z", "url(#satin)")
    + path("M4 4C12 22 20 34 33 44l-13-1-2 12C8 42 0 22-4 6Z", "url(#satin)")
    + path("M0 0C-10-18-38-24-42-8S-22 14 0 0Z", "url(#satin)")
    + path("M0 0C10-18 38-24 42-8S22 14 0 0Z", "url(#satin)")
    + path("M-6-1C-14-9-28-13-32-7C-24-8-14-4-6-1ZM6-1C14-9 28-13 32-7C24-8 14-4 6-1Z", C.raspDeep, ` opacity=".75"`)
    + line("M-37-10c2-8 14-9 22-3M37-10c-2-8-14-9-22-3", "#FFB3CB", 2, ` opacity=".65"`)
    + `<rect x="-8" y="-8" width="16" height="15" rx="6" fill="url(#satin)"/>` + line("M-3-5c-2 3-2 6 0 9", "#FFB3CB", 1.4, ` opacity=".7"`)
    + `</g>`;
}
const satin = grad("satin", [[0, "#8F1747"], [0.35, "#D0376C"], [0.6, "#A91F52"], [1, "#7E1440"]], 1, 1);
const pearlG = `<radialGradient id="pearl" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#FFF"/><stop offset=".6" stop-color="#FDEBD0"/><stop offset="1" stop-color="#C99A5E"/></radialGradient>`;
const defs = (extra = "") => `<defs>${grad("shade", [[0, "#5A0E2C", 0.3], [0.22, "#5A0E2C", 0], [0.34, "#FFF", 0.22], [0.5, "#FFF", 0], [0.8, "#5A0E2C", 0.08], [1, "#5A0E2C", 0.34]])}${satin}${pearlG}${extra}</defs>`;

// tier 1: the porcelain stand, ribbed peach buttercream, a raspberry satin ribbon and bow
{
  const g = geo(1);
  let stand = ellipse(MID, 392, 92, 8, "#7E1440", ` opacity=".14"`)
    + path("M146 352h68c-4 14-2 24 26 34c4 6-4 8-60 8s-64-2-60-8c28-10 30-20 26-34Z", "url(#china)")
    + line("M150 364c10 4 50 4 60 0", C.gold, 2.2)
    + path("M14 336c0 14 74 24 166 24s166-10 166-24v6c0 16-74 27-166 27S14 358 14 342Z", "url(#china)")
    + ellipse(MID, 336, 166, 23, C.white) + ellipse(MID, 336, 150, 18, "#F6E4D2")
    + line("M14 339c6 14 78 23 166 23s160-9 166-23", C.gold, 2.4);
  for (let i = 1; i < 16; i++) { const t = i / 16; const x = 14 + 332 * t, y = 342 + 25 * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)); stand += circle(x, y, 4.6, C.white) + circle(x, y + 0.6, 1.5, C.gold); }
  let s = tier(1, "url(#peach)", C.peachLight);
  for (let i = 1; i < 30; i++) {
    const t = 0.5 - 0.5 * Math.cos((Math.PI * i) / 30);
    const [x, y] = front(g, g.top, t), [, b] = front(g, g.bot - g.ry, t);
    s += line(`M${r(x)} ${r(y + 3)}V${r(b - 4)}`, C.peachDeep, 1.6, ` opacity=".35"`) + line(`M${r(x + 2.4)} ${r(y + 3)}V${r(b - 4)}`, "#FFF", 1.2, ` opacity=".3"`);
  }
  // ribbon around the middle
  const y = 298;
  s += path(`M${g.x} ${y}A${g.w / 2} ${g.ry} 0 0 0 ${g.x + g.w} ${y}v19A${g.w / 2} ${g.ry} 0 0 1 ${g.x} ${y + 19}Z`, "url(#satin)")
    + line(`M${g.x} ${y + 3}A${g.w / 2} ${g.ry} 0 0 0 ${g.x + g.w} ${y + 3}M${g.x} ${y + 16}A${g.w / 2} ${g.ry} 0 0 0 ${g.x + g.w} ${y + 16}`, C.goldLight, 1, ` opacity=".85"`)
    + path(side(g), "url(#gloss)");
  s += shells(1, C.cream, C.raspDeep, 30, 6.4) + bow(MID, 329, 0.84);
  svg("cake-1.svg", W, H, defs(body("peach", C.peachDeep, C.peach, C.peachLight) + body("china", "#E5CDB8", "#FBEFE2", "#FFFDF8")
    + grad("gloss", [[0.26, "#FFF", 0], [0.34, "#FFF", 0.2], [0.44, "#FFF", 0]])) + stand + s);
}
// tier 2: cream with a raspberry glaze, sprinkles and a ring of pearls
{
  let s = tier(2, "url(#cream)", C.raspLight)
    + sprinkles(2, 222, 254, 60)
    + drip(2, "url(#glaze)", 13, 22)
    + pearls(2, 258, 30, 2.7)
    + shells(2, C.raspLight, C.raspDeep, 26, 5.4);
  svg("cake-2.svg", W, H, defs(body("cream", C.creamDeep, C.cream, C.white) + grad("glaze", [[0, C.raspDeep], [0.3, C.rasp], [0.45, C.raspLight], [0.7, C.rasp], [1, C.raspDeep]])) + s);
}
// tier 3: raspberry with piped cream swags, pearls and gold leaf flecks
{
  const g = geo(3);
  let s = tier(3, "url(#berry)", C.raspLight);
  const n = 6;
  for (let i = 0; i < n; i++) {
    const [ax, ay] = front(g, g.top + 16, i / n), [bx, by] = front(g, g.top + 16, (i + 1) / n);
    const mx = (ax + bx) / 2, my = (ay + by) / 2;
    s += line(`M${r(ax)} ${r(ay)}Q${r(mx)} ${r(my + 27)} ${r(bx)} ${r(by)}`, C.cream, 4.6)
      + line(`M${r(ax)} ${r(ay)}Q${r(mx)} ${r(my + 43)} ${r(bx)} ${r(by)}`, C.blush, 2, ` stroke-dasharray=".1 6"`)
      + circle(mx, my + 21, 3.2, "url(#pearl)");
  }
  for (let i = 0; i <= n; i++) { const [x, y] = front(g, g.top + 16, i / n); s += rosette(x, y, 6, C.cream, C.creamDeep); }
  for (let i = 0; i < 40; i++) { const [x, y] = front(g, rnd(166, 190), rnd(0.06, 0.94)); s += path(`M${r(x)} ${r(y)}l${r(rnd(1.5, 4))} ${r(rnd(-2, 1))}l${r(rnd(-2, 1))} ${r(rnd(2, 4))}Z`, i % 2 ? C.gold : C.goldLight); }
  s += shells(3, C.cream, C.raspDeep, 22, 5);
  svg("cake-3.svg", W, H, defs(body("berry", C.raspDeep, C.rasp, "#D5467A")) + s);
}
// tier 4: blush with a cream glaze, rosettes, raspberries and leaves on top
{
  let s = tier(4, "url(#blush)", C.cream)
    + sprinkles(4, 100, 118, 26)
    + drip(4, "url(#icing)", 8, 17)
    + shells(4, C.rasp, C.raspDeep, 16, 4.6);
  const g = geo(4);
  // back ring first, then the front one, so they overlap correctly; the middle stays free for candles.
  for (const a of [200, 235, 270, 305, 340]) s += rosette(MID + Math.cos((a * Math.PI) / 180) * 42, g.top + Math.sin((a * Math.PI) / 180) * 6, 7, C.white, C.creamDeep);
  s += leaf(132, 68, 200, 0.95) + leaf(228, 68, -20, 0.95) + raspberry(134, 66, 1.05) + raspberry(226, 66, 1.05) + raspberry(146, 72, 0.85) + raspberry(214, 72, 0.85);
  for (const x of [161, 180, 199]) s += rosette(x, 76, 7.4, C.white, C.creamDeep);
  svg("cake-4.svg", W, H, defs(body("blush", "#E79A9C", C.blush, "#FFE6E0") + body("icing", C.creamDeep, C.cream, C.white)) + s);
}

// ───────────── candles and flames: every wick ends at y = 24 ─────────────
{
  const candles = [[146, 30, C.rasp], [163, 34, C.gold], [180, 24, C.peachDeep], [197, 34, C.mint], [214, 30, C.rasp]];
  let c = "", f = "";
  for (const [x, top, color] of candles) {
    c += `<rect x="${x - 3.6}" y="${top}" width="7.2" height="${76 - top}" rx="2" fill="${color}"/>`;
    for (let y = top + 6; y < 70; y += 9) c += path(`M${x - 3.6} ${y + 4}l7.2-5v3.6l-7.2 5Z`, "#FFF", ` opacity=".85"`);
    c += `<rect x="${x - 3.6}" y="${top}" width="2" height="${76 - top}" fill="#FFF" opacity=".35"/>` + line(`M${x} ${top}v-5`, "#4A1A2C", 1.3);
    const w = top - 5;
    f += circle(x, w - 8, 13, "url(#glow)")
      + path(`M${x} ${w - 19}c6 8 7.400 12 5.400 17c-1.200 3.200-3 4.400-5.400 4.400s-4.200-1.200-5.400-4.400c-2-5-.6-9 5.400-17Z`, "url(#flame)")
      + path(`M${x} ${w - 8}c2.600 3.400 3 5.400 2 7.400c-.5 1.200-1.100 1.600-2 1.600s-1.500-.4-2-1.600c-1-2-.6-4 2-7.400Z`, "#FFF8D8");
  }
  svg("candles.svg", W, H, c);
  svg("flames.svg", W, H, `<defs><radialGradient id="glow"><stop offset="0" stop-color="#FFD15C" stop-opacity=".6"/><stop offset="1" stop-color="#FFD15C" stop-opacity="0"/></radialGradient>${grad("flame", [[0, "#FFD75A"], [0.6, "#FF9A2E"], [1, "#E85A2A"]], 0, 1)}</defs>${f}`);
  svg("flame.svg", 24, 34, `<defs>${grad("f", [[0, "#FFD75A"], [0.6, "#FF9A2E"], [1, "#E85A2A"]], 0, 1)}</defs>${path("M12 1c8 11 11 18 8 25c-1.600 4.600-4.400 7-8 7s-6.400-2.400-8-7c-3-7 0-14 8-25Z", "url(#f)")}${path("M12 16c3.600 4.800 4.400 8 3 11c-.7 1.800-1.700 2.600-3 2.600s-2.300-.8-3-2.600c-1.400-3-.6-6.200 3-11Z", "#FFF8D8")}`);
}

// ───────────── the frosting that runs from the top of the page (seamless tile) ─────────────
{
  const w = 390, h = 96;
  const drops = [[26, 58], [30, 34], [24, 80], [34, 40], [28, 66], [32, 30], [26, 74], [36, 44], [28, 56], [30, 36], [32, 68], [28, 38], [36, 28]];
  const total = drops.reduce((a, [dw]) => a + dw, 0);
  const shape = (lift, grow) => {
    let x = 0, d = `M0 0V${24 + lift}`;
    for (const [dw0, len0] of drops) {
      const dw = (dw0 * w) / total, len = len0 * grow + lift;
      d += `C${r(x + dw * 0.34)} ${r(24 + lift)} ${r(x + dw * 0.2)} ${r(len)} ${r(x + dw * 0.52)} ${r(len)}S${r(x + dw * 0.66)} ${r(24 + lift)} ${r(x + dw)} ${r(24 + lift)}`;
      x += dw;
    }
    return `${d}V0Z`;
  };
  let shine = "", x = 0;
  for (const [dw0, len] of drops) { const dw = (dw0 * w) / total; if (len > 40) shine += line(`M${r(x + dw * 0.43)} 30V${r(len - 12)}`, "#FFF", 2.4, ` opacity=".5"`); x += dw; }
  let dots = "";
  for (let i = 0; i < 34; i++) { const sx = 8 + i * 11.3, sy = rnd(5, 19); dots += line(`M${r(sx)} ${r(sy)}l${r(rnd(-4, 4))} ${r(rnd(-4, 4))}`, [C.goldLight, C.white, C.peach, C.mint][i % 4], 3); }
  svg("frosting.svg", w, h, path(shape(6, 1.06), "#7E1440", ` opacity=".14"`) + path(shape(0, 1), C.rasp) + shine
    + line("M0 22Q49 28 98 22T196 22T294 22T390 22", "#FFB3CB", 2, ` opacity=".45"`) + dots, ` preserveAspectRatio="none"`);
}

// ───────────── satin ribbons curling down the sides: each half-turn shows its face or its back ─────────────
{
  const ribbon = (x, y0, turns, amp, width, face, back) => {
    let out = "";
    for (let i = 0; i < turns; i++) {
      const y = y0 + i * 42, dir = i % 2 ? -1 : 1, w = width * (1 - (i / turns) * 0.35);
      const x0 = x - (dir * amp) / 2, x1 = x + (dir * amp) / 2;
      out += path(`M${r(x0)} ${r(y)}C${r(x0)} ${r(y + 20)} ${r(x1)} ${r(y + 18)} ${r(x1)} ${r(y + 42)}l${r(w)} 0C${r(x1 + w)} ${r(y + 20)} ${r(x0 + w)} ${r(y + 22)} ${r(x0 + w)} ${r(y)}Z`, i % 2 ? back : face);
      if (!(i % 2)) out += line(`M${r(x0 + w * 0.45)} ${r(y + 6)}C${r(x0 + w * 0.6)} ${r(y + 21)} ${r(x1 + w * 0.3)} ${r(y + 22)} ${r(x1 + w * 0.45)} ${r(y + 36)}`, "#FFF", 1.3, ` opacity=".5"`);
    }
    return out;
  };
  svg("streamers.svg", 90, 300, ribbon(18, 0, 6, 16, 12, C.rasp, C.raspDeep) + ribbon(52, 0, 3, 14, 8, C.gold, "#A97A20"));
}

// ───────────── sprinkles, loose (tile) ─────────────
{
  let s = "";
  for (let row = 0; row < 6; row++) for (let col = 0; col < 6; col++) {
    const x = col * 50 + rnd(6, 44), y = row * 50 + rnd(6, 44), c = [C.rasp, C.gold, C.mint, C.peachDeep, C.raspLight][(row + col * 2) % 5];
    s += (row + col) % 4 === 0 ? circle(x, y, 2.6, c) : line(`M${r(x)} ${r(y)}l${r(rnd(-6, 6))} ${r(rnd(-5, 5))}`, c, 3.4);
  }
  svg("sprinkles.svg", 300, 300, s);
}

// ───────────── paper: patisserie stripes and grain ─────────────
svg("paper.svg", 160, 160, `<filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .2  0 0 0 0 .2  0 0 0 .09 0"/></filter><rect x="20" width="40" height="160" fill="#F6A98B" opacity=".08"/><rect x="100" width="40" height="160" fill="#F6A98B" opacity=".08"/><rect width="160" height="160" filter="url(#n)"/>`);

// ───────────── small pieces ─────────────
svg("berries.svg", 120, 52, `${leaf(48, 30, 188, 1.5)}${leaf(72, 30, -8, 1.5)}${raspberry(46, 30, 1.3)}${raspberry(74, 30, 1.3)}${raspberry(60, 22, 1.7)}`);
svg("bow.svg", 100, 84, `<defs>${satin}</defs>${bow(50, 26, 1)}`);
{
  // a swirl of cream with a cherry-red berry: the slice kept for later
  const s = ellipse(80, 138, 62, 7, "#7E1440", ` opacity=".14"`) + ellipse(80, 132, 70, 11, C.white) + line("M10 133c8 14 132 14 140 0", C.gold, 2)
    + path("M28 70L104 52l30 24v50L58 134 28 118Z", C.cream)
    + path("M58 92l76-16v50L58 134Z", C.peach)
    + path("M28 70l30 22v42l-30-16Z", C.peachDeep)
    + path("M58 106l76-15v9L58 116ZM28 86l30 21v9L28 96Z", C.rasp)
    + path("M28 70L104 52l30 24-76 16Z", C.blush)
    + path("M58 92l76-16v10c-5 0-4 9-10 9s-4-6-10-5s-4 18-11 19s-4-11-11-10s-5 9-12 9s-4-6-10-4s-7 8-12 4Z", C.rasp)
    + rosette(88, 66, 13, C.white, C.creamDeep) + raspberry(89, 55, 1.25) + leaf(96, 52, -34, 0.9)
    + `<rect x="62" y="30" width="6" height="40" rx="2" fill="${C.gold}"/>` + path("M62 40l6-4v3l-6 4ZM62 52l6-4v3l-6 4Z", "#FFF")
    + path("M65 8c6 8 8 13 5 18c-1 2.400-3 3.600-5 3.600s-4-1.200-5-3.600c-3-5-1-10 5-18Z", "#FF9A2E") + path("M65 18c2.400 3.200 3 5 2 7c-.5 1-1.100 1.500-2 1.500s-1.500-.5-2-1.500c-1-2-.4-3.800 2-7Z", "#FFF8D8");
  svg("slice.svg", 160, 146, s);
}

let total = 0;
for (const name of made) { const size = statSync(OUT + name).size; total += size; console.log(name.padEnd(16), (size / 1024).toFixed(1), "KB"); }
console.log("total", (total / 1024).toFixed(1), "KB");
