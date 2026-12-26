// Lullaby «Night nursery» — original illustration generator (spec §10.16).
// Crescent moon, a stork with a blush-and-sky bundle, a cradle, clouds and small stars,
// all drawn from scratch with simple geometry and seeded variation.
// Run:  node docs/design/templates-v2/generate-lullaby-art.mjs
// Output: public/templates/lullaby/*.svg (committed; served as static assets).
import { mkdirSync, writeFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";

const OUT = fileURLToPath(new URL("../../../public/templates/lullaby/", import.meta.url));
mkdirSync(OUT, { recursive: true });

const r1 = (n) => { const v = Math.round(n * 10) / 10; return v === 0 ? 0 : v; };
const P = (x, y) => `${r1(x)} ${r1(y)}`;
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
const circle = (cx, cy, r, attr = "") => `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r)}" ${attr}/>`;
const grad = (id, stops, attr = `x1="0" y1="0" x2="0" y2="1"`) =>
  `<linearGradient id="${id}" ${attr}>${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? "" : ` stop-opacity="${a}"`}/>`).join("")}</linearGradient>`;
const radial = (id, stops, attr = "") =>
  `<radialGradient id="${id}" ${attr}>${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? "" : ` stop-opacity="${a}"`}/>`).join("")}</radialGradient>`;

const C = { bg: "#101634", gold: "#EBCF93", goldDeep: "#B8914F", cream: "#FFF6E4", blush: "#F2B8C6", sky: "#A9CFF0", ink: "#1B2350" };
const GOLD = grad("au", [[0, "#FFF2CC"], [0.45, C.gold], [1, C.goldDeep]], `x1="0" y1="0" x2="1" y2="1"`);

const made = [];
const file = (name, viewBox, defs, body, extra = "") => {
  writeFileSync(OUT + name, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"${extra}><defs>${defs}</defs>${body}</svg>`);
  made.push(name);
};

/** A soft four-point star. */
const spark = (x, y, r, fill, op = 1) => {
  const k = r * 0.16;
  return `<path d="M${P(x, y - r)}Q${P(x + k, y - k)} ${P(x + r, y)}Q${P(x + k, y + k)} ${P(x, y + r)}Q${P(x - k, y + k)} ${P(x - r, y)}Q${P(x - k, y - k)} ${P(x, y - r)}Z" fill="${fill}" opacity="${op}"/>`;
};
/** A plump five-point star with rounded joins. */
const star5 = (x, y, r, fill, extra = "") => {
  let d = "";
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.5 : r;
    d += `${i ? "L" : "M"}${P(x + q * Math.cos(a), y + q * Math.sin(a))}`;
  }
  return `<path d="${d}Z" fill="${fill}" stroke="${fill}" stroke-width="${r1(r * 0.2)}" stroke-linejoin="round" ${extra}/>`;
};

// ───────────── starfield tile (two depths) ─────────────
{
  const rnd = rng(7);
  let s = "";
  for (let i = 0; i < 90; i++) s += circle(between(rnd, 4, 356), between(rnd, 4, 356), between(rnd, 0.35, 1.1), `fill="${[C.cream, C.cream, C.sky, C.blush][i % 4]}" opacity="${r1(between(rnd, 0.3, 0.85))}"`);
  for (let i = 0; i < 9; i++) s += spark(between(rnd, 16, 344), between(rnd, 16, 344), between(rnd, 3, 6.5), [C.gold, C.cream, C.blush, C.sky][i % 4], 0.8);
  file("stars.svg", "0 0 360 360", "", s, ` width="360" height="360"`);
}

// ───────────── crescent moon ─────────────
{
  const rnd = rng(19);
  const A = { x: 150, y: 150, r: 118 }, B = { x: 198, y: 116, r: 104 };
  const d = Math.hypot(B.x - A.x, B.y - A.y);
  const a = (A.r ** 2 - B.r ** 2 + d ** 2) / (2 * d), h = Math.sqrt(A.r ** 2 - a ** 2);
  const ux = (B.x - A.x) / d, uy = (B.y - A.y) / d;
  const i1 = [A.x + a * ux + h * uy, A.y + a * uy - h * ux], i2 = [A.x + a * ux - h * uy, A.y + a * uy + h * ux];
  // long way round the outer circle, then back along the bite
  const moon = `M${P(...i1)}A${A.r} ${A.r} 0 1 0 ${P(...i2)}A${B.r} ${B.r} 0 0 1 ${P(...i1)}Z`;
  let craters = "", grain = "";
  for (const [x, y, r] of [[72, 118, 13], [62, 174, 8], [96, 214, 17], [146, 244, 10], [190, 240, 6], [56, 146, 4], [118, 232, 4], [86, 92, 6]]) {
    craters += circle(x, y, r, `fill="#C89F58" opacity=".28"`) + circle(x + r * 0.18, y + r * 0.2, r * 0.76, `fill="#FFF0C8" opacity=".35"`);
  }
  for (let i = 0; i < 260; i++) grain += circle(between(rnd, 30, 240), between(rnd, 40, 270), between(rnd, 0.4, 1.3), `fill="${i % 2 ? "#A87F3D" : "#FFFBEA"}" opacity=".3"`);
  const defs = radial("mf", [[0, "#FFF8DF"], [0.55, "#F3DCA2"], [1, "#D5AF66"]], `cx=".3" cy=".35" r=".85"`)
    + radial("halo", [[0.3, "#F6E2AE", 0.03], [0.68, "#F6E2AE", 0.24], [0.82, "#F2B8C6", 0.08], [1, "#A9CFF0", 0]]) + `<clipPath id="c"><path d="${moon}"/></clipPath>`;
  let body = circle(150, 150, 172, `fill="url(#halo)"`);
  body += `<path d="${moon}" fill="url(#mf)"/><g clip-path="url(#c)">${craters}${grain}<path d="${moon}" fill="none" stroke="#FFFDF2" stroke-width="7" opacity=".5"/></g>`;
  body += `<circle cx="150" cy="150" r="134" fill="none" stroke="${C.gold}" stroke-width=".7" stroke-dasharray="1 7" opacity=".7"/>`;
  file("moon.svg", "-22 -22 344 344", defs, body);
}

// ───────────── stork with the bundle ─────────────
{
  /** A wing: a fan of long flight feathers along a leading edge, then two rows of coverts. */
  const wing = (root, tip, sag, n, fill, tipFill, len) => {
    const c = [(root[0] + tip[0]) / 2 + sag[0], (root[1] + tip[1]) / 2 + sag[1]];
    const at = (t) => [0, 1].map((k) => (1 - t) ** 2 * root[k] + 2 * (1 - t) * t * c[k] + t * t * tip[k]);
    let s = "";
    const row = (count, scale, color, lastColor, width) => {
      for (let i = count; i >= 0; i--) {
        const t = i / count, [x, y] = at(t * 0.97);
        const ang = 0.45 + (1 - t) * 1.0;
        const L = len * scale * (0.55 + 0.6 * Math.sin(Math.PI * (0.2 + t * 0.62)));
        const ex = x + Math.cos(ang) * L, ey = y + Math.sin(ang) * L;
        const nx = -Math.sin(ang) * width, ny = Math.cos(ang) * width;
        s += `<path d="M${P(x, y)}C${P(x + nx + (ex - x) * 0.4, y + ny + (ey - y) * 0.4)} ${P(ex + nx * 0.7, ey + ny * 0.7)} ${P(ex, ey)}C${P(ex - nx * 0.9, ey - ny * 0.9)} ${P(x - nx + (ex - x) * 0.3, y - ny + (ey - y) * 0.3)} ${P(x, y)}Z" fill="${t > 0.55 ? lastColor : color}" stroke="#8C93B8" stroke-width=".55"/>`;
      }
    };
    row(n, 1, fill, tipFill, 8.5);
    row(n - 2, 0.58, fill, fill, 8);
    row(n - 4, 0.3, "#FFFFFF", "#FFFFFF", 7);
    s += `<path d="M${P(...root)}Q${P(...c)} ${P(...tip)}" fill="none" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round"/>`;
    return s;
  };
  const defs = grad("body", [[0, "#FFFFFF"], [1, "#D6DAF0"]]) + GOLD
    + grad("pink", [[0, "#FCD9E1"], [1, "#E795AB"]]) + grad("blue", [[0, "#D2E8FB"], [1, "#7FB0E0"]]);
  let s = "";
  // far wing
  s += wing([196, 104], [262, 20], [-8, -22], 11, "#C3C9E6", "#4A5388", 54);
  // legs trailing behind
  s += `<path d="M238 128L292 142 318 140M236 134L286 154 310 157" fill="none" stroke="url(#au)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
  s += `<path d="M318 140l10-4M318 140l11 2M310 157l10-3M310 157l10 4" stroke="url(#au)" stroke-width="1.8" stroke-linecap="round"/>`;
  // tail, body and neck
  s += `<path d="M232 114L276 112 256 122 280 130 244 132Z" fill="#E6E9F7"/>`;
  s += `<path d="M92 66C104 58 118 62 126 74C138 92 150 100 176 100C206 98 232 106 248 122C232 140 200 148 172 140C146 134 128 118 114 98C108 88 102 84 92 82C82 82 82 70 92 66Z" fill="url(#body)"/>`;
  s += `<path d="M126 84C140 108 160 124 196 130" fill="none" stroke="#B9BFDD" stroke-width="1.2"/>`;
  // beak and eye
  s += `<path d="M87 70C70 76 52 86 34 100C56 94 74 90 92 80Z" fill="url(#au)"/><path d="M88 76C70 82 52 91 36 99" fill="none" stroke="#8A6A30" stroke-width=".8"/>`;
  s += circle(96, 71, 2.6, `fill="${C.ink}"`) + `<path d="M89 72C98 68 104 68 110 71" fill="none" stroke="${C.ink}" stroke-width="1" opacity=".5"/>`;
  // near wing
  s += wing([186, 112], [132, 14], [34, -6], 13, "#F4F5FC", "#5A639B", 62);
  // the bundle hanging from the beak
  s += `<path d="M46 92C40 110 44 118 52 126M58 88C68 100 68 114 60 126" fill="none" stroke="#F4E3BA" stroke-width="2"/>`;
  s += `<path d="M56 124C30 132 10 156 14 180C18 202 36 212 56 212Z" fill="url(#pink)"/><path d="M56 124C82 132 102 156 98 180C94 202 76 212 56 212Z" fill="url(#blue)"/>`;
  s += `<path d="M56 126C36 144 30 176 42 206M56 126C76 144 82 176 70 206M20 170C40 186 72 186 92 170" fill="none" stroke="#FFFFFF" stroke-width="1" opacity=".55"/>`;
  s += `<path d="M56 126C40 108 26 112 30 122C34 130 46 128 56 126C66 108 84 110 82 120C80 130 66 128 56 126Z" fill="${C.cream}" stroke="${C.goldDeep}" stroke-width=".8"/>`;
  s += circle(56, 170, 21, `fill="${C.cream}" stroke="url(#au)" stroke-width="2.4"`);
  s += `<path d="M49 163C49 154 64 154 64 163C64 170 56 169 56 177" fill="none" stroke="${C.ink}" stroke-width="3.6" stroke-linecap="round"/>` + circle(56, 184.5, 2.4, `fill="${C.ink}"`);
  file("stork.svg", "0 0 340 220", defs, s);
}

// ───────────── cradle ─────────────
{
  const defs = GOLD + grad("wood", [[0, "#4A568F"], [1, "#222B5C"]]) + grad("hood", [[0, "#FBD5DE"], [1, "#D98CA5"]]) + grad("quilt", [[0, "#CBE4FA"], [1, "#7BAADB"]]);
  let s = `<ellipse cx="110" cy="152" rx="86" ry="6" fill="#050A22" opacity=".35"/>`;
  // canopy pole, star and veil
  s += `<path d="M52 84C40 44 52 14 90 12" fill="none" stroke="url(#au)" stroke-width="3" stroke-linecap="round"/>` + star5(94, 14, 8, "url(#au)");
  s += `<path d="M88 20C60 30 42 56 34 100C50 92 62 82 68 68C76 50 84 36 88 20Z" fill="#FFFFFF" opacity=".22"/><path d="M90 20C76 40 72 62 76 84" fill="none" stroke="#FFFFFF" stroke-width=".8" opacity=".4"/>`;
  // hood
  s += `<path d="M40 92C40 56 64 46 90 50C100 66 102 80 102 92Z" fill="url(#hood)"/><path d="M50 92C52 68 66 54 90 50M64 92C66 72 76 58 90 50M80 92C82 74 86 60 90 50" fill="none" stroke="#FFF1F4" stroke-width="1" opacity=".75"/>`;
  // quilt and pillow
  s += `<path d="M82 94C94 78 108 92 122 84C136 76 150 90 162 84C172 80 180 86 184 94Z" fill="url(#quilt)"/>`;
  s += `<ellipse cx="84" cy="88" rx="20" ry="8" fill="${C.cream}"/>`;
  for (const [x, y] of [[112, 90], [140, 88], [166, 90]]) s += spark(x, y, 4, "#FFFFFF", 0.9);
  // basket with slats
  s += `<path d="M30 92H190C188 118 176 134 160 138H60C44 134 32 118 30 92Z" fill="url(#wood)" stroke="url(#au)" stroke-width="2"/>`;
  for (let i = 0; i < 9; i++) { const x = 48 + i * 15.5; s += `<path d="M${x} 100V131" stroke="#8A94C8" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>`; }
  s += `<path d="M26 92H194" stroke="url(#au)" stroke-width="5" stroke-linecap="round"/>` + circle(26, 92, 5, `fill="url(#au)"`) + circle(194, 92, 5, `fill="url(#au)"`);
  // heart and rockers
  s += `<path d="M110 126C92 114 98 104 105 106C108 107 110 110 110 112C110 110 112 107 115 106C122 104 128 114 110 126Z" fill="${C.blush}"/>`;
  s += `<path d="M22 130C60 160 160 160 198 130" fill="none" stroke="url(#au)" stroke-width="5" stroke-linecap="round"/><path d="M58 137L54 147M162 137L166 147" stroke="url(#au)" stroke-width="4"/>`;
  file("cradle.svg", "0 0 220 160", defs, s);
}

// ───────────── cloud banks ─────────────
{
  const rnd = rng(41);
  /** A bank with a billowy top edge between x0 and x1 around baseline y. */
  const bank = (y, amp, step, fill, rim, extra = "") => {
    let x = -20, py = y + between(rnd, -amp, amp), d = `M-20 170V${r1(py)}`;
    while (x < 420) {
      const nx = x + between(rnd, step * 0.7, step * 1.3), ny = y + between(rnd, -amp, amp);
      const rad = Math.hypot(nx - x, ny - py) * 0.58;
      d += `A${r1(rad)} ${r1(rad)} 0 0 1 ${P(nx, ny)}`;
      x = nx; py = ny;
    }
    return `<path d="${d}V170Z" fill="${fill}" ${extra}/>` + (rim ? `<path d="${d}" fill="none" stroke="${rim}" stroke-width="1.1" opacity=".55"/>` : "");
  };
  const defs = grad("b", [[0, "#C98BA8"], [0.5, "#7D73AE"], [1, "#6E9CCB"]], `x1="0" y1="0" x2="1" y2="0"`)
    + grad("m", [[0, "#7E5F92"], [0.5, "#40488A"], [1, "#47709F"]], `x1="0" y1="0" x2="1" y2="0"`)
    + grad("f", [[0, "#2A2F62"], [0.55, C.bg], [0.78, C.bg], [1, C.bg, 0]]) + grad("v", [[0, "#FFFFFF", 0.22], [0.5, "#FFFFFF", 0]]);
  let s = bank(46, 11, 52, "url(#b)", "#FFE3EA") + bank(46, 11, 52, "url(#v)", "");
  s += bank(80, 10, 62, "url(#m)", C.sky);
  s += bank(120, 9, 70, "url(#f)", C.gold);
  file("clouds.svg", "0 0 400 170", defs, s, ` preserveAspectRatio="xMidYMax slice"`);
}

// ───────────── hanging mobile: stars and little moons on threads ─────────────
{
  const hang = (x, len, kind, r, fill) => {
    let s = `<path d="M${x} 0V${len - r}" stroke="${C.gold}" stroke-width=".7" opacity=".65"/>`;
    for (let y = 14; y < len - r - 8; y += 22) s += circle(x, y, 1.3, `fill="${C.gold}"`);
    if (kind === "star") s += star5(x, len, r, fill);
    else if (kind === "moon") s += `<path d="M${P(x + r * 0.5, len - r)}A${r} ${r} 0 1 0 ${P(x + r * 0.5, len + r)}A${r1(r * 1.15)} ${r1(r * 1.15)} 0 0 1 ${P(x + r * 0.5, len - r)}Z" fill="${fill}"/>`;
    else s += circle(x, len, r, `fill="${fill}"`) + circle(x - r * 0.3, len - r * 0.3, r * 0.3, `fill="#FFFFFF" opacity=".8"`);
    return s;
  };
  const s = hang(22, 112, "star", 10, C.blush) + hang(52, 64, "ball", 5, C.sky) + hang(86, 38, "star", 6, C.gold)
    + hang(316, 34, "moon", 7, C.gold) + hang(348, 72, "ball", 4.5, C.blush) + hang(374, 132, "star", 11, C.sky);
  file("mobile.svg", "0 0 390 150", "", s);
}

// ───────────── section mark and divider ─────────────
{
  const moonlet = (x, y, r) => `<path d="M${P(x + r * 0.5, y - r)}A${r} ${r} 0 1 0 ${P(x + r * 0.5, y + r)}A${r1(r * 1.15)} ${r1(r * 1.15)} 0 0 1 ${P(x + r * 0.5, y - r)}Z" fill="url(#au)"/>`;
  file("mark.svg", "0 0 90 36", GOLD, moonlet(45, 18, 14) + star5(20, 21, 6, C.blush) + star5(70, 15, 6, C.sky) + spark(6, 13, 4, C.cream) + spark(83, 26, 4, C.cream));
  let s = `<path d="M8 14Q92 44 162 26M198 26Q268 44 352 14" fill="none" stroke="${C.gold}" stroke-width=".8" opacity=".7"/>` + moonlet(180, 24, 13);
  for (const [x, y, r, c] of [[46, 27, 6, C.blush], [96, 33, 4.5, C.gold], [138, 31, 6.5, C.sky], [222, 31, 6.5, C.blush], [264, 33, 4.5, C.gold], [314, 27, 6, C.sky]]) {
    s += `<path d="M${x} ${y - 5}V${y + 3}" stroke="${C.gold}" stroke-width=".6"/>` + star5(x, y + 7, r, c);
  }
  file("divider.svg", "0 0 360 52", GOLD, s);
}

// Night-paper grain (tiled), very light.
writeFileSync(OUT + "paper.svg", `<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .75 0 0 0 0 .8 0 0 0 0 1 0 0 0 .08 0"/></filter><rect width="220" height="220" filter="url(#n)"/></svg>`);
made.push("paper.svg");

let total = 0;
for (const name of made) {
  const size = statSync(OUT + name).size;
  total += size;
  console.log(`${name.padEnd(14)} ${(size / 1024).toFixed(1)} KB`);
}
console.log(`total          ${(total / 1024).toFixed(1)} KB`);
