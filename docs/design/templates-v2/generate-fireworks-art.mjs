// Fireworks «Midnight»: original art generator. Bursts, clock dial, city skyline, streamers and
// champagne coupes are built from plain geometry and a seeded random generator; nothing is traced,
// copied, stock or AI-generated.
// Run:  node docs/design/templates-v2/generate-fireworks-art.mjs
// Output: public/templates/fireworks/*.svg

import { mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const OUT = fileURLToPath(new URL("../../../public/templates/fireworks/", import.meta.url));
mkdirSync(OUT, { recursive: true });

let seed = 19;
const rnd = (a = 0, b = 1) => { seed = (seed * 48271) % 2147483647; return a + (seed / 2147483647) * (b - a); };
const r = (n) => Math.round(n * 10) / 10;
const i0 = (n) => Math.round(n);
const at = (x, y, len, deg) => [x + len * Math.cos((deg * Math.PI) / 180), y + len * Math.sin((deg * Math.PI) / 180)];
const P = (p) => `${r(p[0])} ${r(p[1])}`;
const line = (d, stroke, width, extra = "") => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
const shape = (d, fill, extra = "") => `<path d="${d}" fill="${fill}"${extra}/>`;
const circle = (x, y, rad, fill, extra = "") => `<circle cx="${r(x)}" cy="${r(y)}" r="${r(rad)}" fill="${fill}"${extra}/>`;
const stops = (list) => list.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? "" : ` stop-opacity="${a}"`}/>`).join("");
const linear = (id, list, extra = `x2="0" y2="1"`) => `<linearGradient id="${id}" ${extra}>${stops(list)}</linearGradient>`;
const radial = (id, list, extra = "") => `<radialGradient id="${id}"${extra}>${stops(list)}</radialGradient>`;
const svg = (name, w, h, body, extra = "") => writeFileSync(OUT + name, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"${extra}>${body}</svg>\n`);
const sparkle = (x, y, s, fill, op = 1) => shape(`M${r(x)} ${r(y - s)}Q${r(x)} ${r(y)} ${r(x + s)} ${r(y)}Q${r(x)} ${r(y)} ${r(x)} ${r(y + s)}Q${r(x)} ${r(y)} ${r(x - s)} ${r(y)}Q${r(x)} ${r(y)} ${r(x)} ${r(y - s)}Z`, fill, op < 1 ? ` opacity="${op}"` : "");

// ───────────── three shells (600 × 600) ─────────────
// Each trail is a tapered quadratic curve that bows under gravity and ends in a glowing bead.
function shell(name, { rays, inner, len, droop, width, hot, mid, tail, core = 40 }) {
  let trails = "", fine = "", beads = "", stars = "";
  const ray = (deg, from, to, sag, w) => {
    const a = at(300, 300, from, deg), b = at(300, 300, to, deg), c = at(300, 300, (from + to) * 0.56, deg);
    const end = [b[0], b[1] + sag], n = at(0, 0, w, deg + 90);
    return `M${P(a)}Q${P([c[0] + n[0], c[1] + n[1]])} ${P(end)}Q${P([c[0] - n[0], c[1] - n[1]])} ${P(a)}Z`;
  };
  for (let i = 0; i < rays; i++) {
    const deg = (360 / rays) * i + rnd(-3, 3), L = len * rnd(0.82, 1.04), sag = droop * rnd(0.6, 1.3);
    trails += ray(deg, len * rnd(0.22, 0.4), L, sag, width);
    const [x, y] = at(300, 300, L + 5, deg);
    beads += `M${r(x)} ${r(y + sag + 2)}h0`;
    for (let k = 0; k < 3; k++) { const [sx, sy] = at(300, 300, L * rnd(1.04, 1.16), deg + rnd(-3, 3)); stars += `M${i0(sx)} ${i0(sy + sag * rnd(1.1, 1.7))}h0`; }
  }
  for (let i = 0; i < inner; i++) {
    const deg = (360 / inner) * i + 7 + rnd(-4, 4);
    const L = len * rnd(0.42, 0.66);
    fine += ray(deg, core * rnd(0.6, 1.1), L, droop * 0.35, width * 0.5);
    const [x, y] = at(300, 300, L + 4, deg);
    stars += `M${i0(x)} ${i0(y + droop * 0.4)}h0`;
  }
  let body = `<defs><radialGradient id="g" gradientUnits="userSpaceOnUse" cx="300" cy="300" r="${len}">${stops([[0, "#FFFFFF"], [0.3, hot], [0.68, mid], [1, tail]])}</radialGradient>${radial("h", [[0, hot, 0.55], [0.4, mid, 0.14], [1, mid, 0]])}</defs>`;
  body += circle(300, 300, len, "url(#h)") + shape(trails, "url(#g)") + shape(fine, "url(#g)", ` opacity=".85"`);
  body += line(beads, hot, width * 4.4, ` opacity=".22"`) + line(beads, "#FFF8E4", width * 1.7) + line(stars, hot, 3, ` opacity=".75"`);
  for (let i = 0; i < 9; i++) { const [x, y] = at(300, 300, rnd(10, len * 0.3), rnd(0, 360)); body += sparkle(x, y, rnd(5, 13), "#FFFDF2", 0.9); }
  svg(name, 600, 600, body);
}
shell("burst-gold.svg", { rays: 62, inner: 38, len: 258, droop: 30, width: 2.6, hot: "#FFE7A6", mid: "#E8B64C", tail: "#A8701E" });
shell("burst-champagne.svg", { rays: 40, inner: 22, len: 250, droop: 60, width: 2.8, hot: "#FFF4DA", mid: "#EBD3A2", tail: "#B39466" });
shell("burst-rose.svg", { rays: 30, inner: 16, len: 252, droop: 22, width: 4.2, hot: "#FFE0CC", mid: "#E7A083", tail: "#A65E4A" });

// ───────────── Art Deco midnight dial (600 × 600): both hands at twelve ─────────────
{
  let body = `<defs>${linear("au", [[0, "#FFF4CC"], [0.3, "#C9973F"], [0.52, "#FBE7A8"], [0.76, "#9A6B22"], [1, "#F3D58A"]], `gradientUnits="userSpaceOnUse" x1="60" y1="40" x2="520" y2="560"`)}${radial("face", [[0, "#221C2E"], [0.7, "#100D18"], [1, "#07060B"]], ` cy=".42" r=".6"`)}</defs>`;
  // stepped sunburst crown of rays behind the rim
  let rays = "";
  for (let i = 0; i < 72; i++) {
    const deg = i * 5 - 90, long = i % 6 === 0 ? 298 : i % 2 === 0 ? 284 : 272;
    rays += `M${P(at(300, 300, 250, deg - 1.6))}L${P(at(300, 300, long, deg))}L${P(at(300, 300, 250, deg + 1.6))}Z`;
  }
  body += shape(rays, "url(#au)") + circle(300, 300, 252, "#0B0910") + circle(300, 300, 244, "none", ` stroke="url(#au)" stroke-width="12"`);
  body += circle(300, 300, 228, "url(#face)", ` stroke="url(#au)" stroke-width="2"`) + circle(300, 300, 190, "none", ` stroke="url(#au)" stroke-width="1" opacity=".7"`);
  // guilloché: fine interlaced circles
  let g = "";
  for (let i = 0; i < 36; i++) { const [x, y] = at(300, 300, 48, i * 10); g += `<circle cx="${r(x)}" cy="${r(y)}" r="96"/>`; }
  body += `<g fill="none" stroke="#E8C36A" stroke-width=".7" opacity=".17">${g}</g>`;
  let minutes = "", hours = "";
  for (let i = 0; i < 60; i++) {
    const deg = i * 6 - 90;
    if (i % 5) minutes += `M${P(at(300, 300, 214, deg))}L${P(at(300, 300, 222, deg))}`;
    else if (i) hours += `M${P(at(300, 300, 222, deg))}L${P(at(300, 300, 204, deg - 2.2))}L${P(at(300, 300, 186, deg))}L${P(at(300, 300, 204, deg + 2.2))}Z`;
  }
  body += line(minutes, "#D9B466", 2, ` opacity=".8"`) + shape(hours, "url(#au)");
  // twelve: a double diamond
  body += shape("M286 80L296 112L286 128L276 112ZM314 80L324 112L314 128L304 112Z", "url(#au)");
  // two hands, both at twelve: the long slim minute hand over the broad hour hand
  body += shape("M300 160L318 214L307 262L305 312H295L293 262L282 214Z", "url(#au)", ` stroke="#07060B" stroke-width="2"`);
  body += shape("M300 96L306 190L303 340H297L294 190Z", "#FFF4CC", ` stroke="#07060B" stroke-width="1.5"`);
  body += circle(300, 300, 15, "url(#au)") + circle(300, 300, 5, "#07060B");
  svg("dial.svg", 600, 600, body);
}

// ───────────── skyline (1200 × 300), repeats sideways: two rows of towers, domes, a TV mast, water ─────────────
{
  let body = `<defs>${linear("b", [[0, "#2A2440"], [1, "#171326"]])}${linear("f", [[0, "#100D18"], [1, "#050408"]])}${linear("w", [[0, "#151022"], [1, "#05050A"]])}${linear("hz", [[0, "#E8A94C", 0], [1, "#E8A94C", 0.42]])}</defs>`;
  body += `<rect y="96" width="1200" height="144" fill="url(#hz)"/>`;
  const windows = { warm: "", pale: "" };
  const row = (fill, minH, maxH, light, chance) => {
    let x = 0, out = "";
    while (x < 1200) {
      const w = Math.min(i0(rnd(30, 66)), 1200 - x), h = i0(rnd(minH, maxH)), y = 240 - h, kind = rnd();
      let d = `M${x} 240V${y}H${x + w}V240Z`;
      if (w > 34 && kind < 0.22) d += `M${x + 6} ${y}V${y - 14}H${x + w - 6}V${y}ZM${x + 14} ${y - 14}V${y - 26}H${x + w - 14}V${y - 14}ZM${i0(x + w / 2) - 1} ${y - 26}V${y - 48}h2V${y - 26}Z`;
      else if (w > 40 && kind < 0.34) d += `M${x + 5} ${y}C${x + 5} ${y - w * 0.55} ${i0(x + w / 2)} ${y - w * 0.5} ${i0(x + w / 2)} ${y - w * 0.82}C${i0(x + w / 2)} ${y - w * 0.5} ${x + w - 5} ${y - w * 0.55} ${x + w - 5} ${y}Z`;
      else if (kind < 0.46) d += `M${x} ${y}L${x + w} ${y - 16}V${y}Z`;
      out += d;
      for (let wx = x + 6; wx < x + w - 7; wx += 9) for (let wy = y + 9; wy < 228; wy += 12) if (rnd() < chance) windows[rnd() < 0.75 ? light : "pale"] += `M${wx} ${wy}h3v5h-3z`;
      x += w;
    }
    return shape(out, fill);
  };
  body += row("url(#b)", 62, 150, "warm", 0.16);
  // TV mast
  body += shape("M852 240L876 118H880L868 92H888L880 118H884L908 240H896L880 160L864 240ZM877 92L879 30H881L883 92Z", "#2F2848");
  body += line("M866 170H894M872 140H888M858 206H902", "#2F2848", 3) + circle(880, 28, 3, "#FF8A6A");
  body += shape(windows.warm, "#D9A24A", ` opacity=".55"`); windows.warm = "";
  body += row("url(#f)", 26, 96, "warm", 0.2);
  body += shape(windows.warm, "#FFD27A") + shape(windows.pale, "#FFF4D6", ` opacity=".8"`);
  body += `<rect y="240" width="1200" height="60" fill="url(#w)"/>` + line("M0 240H1200", "#E8B64C", 1.2, ` opacity=".55"`);
  let glints = "", soft = "";
  for (let i = 0; i < 190; i++) { const x = i0(rnd(4, 1170)), y = i0(rnd(244, 296)); if (i % 3) soft += `M${x} ${y}h${i0(rnd(5, 18))}`; else glints += `M${x} ${y}h${i0(rnd(3, 11))}`; }
  body += line(soft, "#B8893A", 1.4, ` opacity=".35"`) + line(glints, "#FFDE9A", 1.6, ` opacity=".65"`);
  svg("skyline.svg", 1200, 300, body, ` preserveAspectRatio="xMidYMax meet"`);
}

// ───────────── curling streamers from a top-left corner (240 × 460) ─────────────
{
  let body = `<defs>${linear("s", [[0, "#FFF2C4"], [0.45, "#D7A647"], [1, "#8E621C"]], `x2="1" y2="1"`)}${linear("c", [[0, "#FFFFFF"], [0.5, "#E9D5AC"], [1, "#A28A60"]], `x2="1" y2="1"`)}</defs>`;
  for (const [x0, y0, x1, y1, amp, turns, w, fill, phase] of [[8, -6, 62, 392, 17, 5, 6.5, "url(#s)", 0], [62, -8, 130, 232, 13, 3.5, 4.5, "url(#c)", 1.7], [-8, 70, 34, 262, 11, 3, 3.5, "url(#c)", 3], [118, -8, 214, 120, 10, 2.5, 3, "url(#s)", 0.6]]) {
    const n = 70, front = [], back = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, a = t * turns * Math.PI * 2 + phase;
      const x = x0 + (x1 - x0) * t + Math.sin(a) * amp, y = y0 + (y1 - y0) * t + Math.cos(a) * amp * 0.34;
      const half = w * (0.18 + 0.82 * Math.abs(Math.cos(a * 0.5 + 0.4))) * (1 - t * 0.5);
      front.push(P([x - half, y])); back.unshift(P([x + half, y]));
    }
    body += shape(`M${front.join("L")}L${back.join("L")}Z`, fill);
    body += line(`M${front.join("L")}`, "#FFF8E0", 0.7, ` opacity=".6"`);
  }
  for (let i = 0; i < 46; i++) {
    const x = rnd(4, 236), y = rnd(4, 450) * (1 - x / 420), c = ["#F5D58A", "#FFF1CF", "#C99A45", "#E9A98C"][i % 4];
    body += i % 5 === 0 ? sparkle(x, y, rnd(4, 9), c) : `<rect x="${r(x)}" y="${r(y)}" width="${r(rnd(3, 7))}" height="${r(rnd(2, 4))}" fill="${c}" transform="rotate(${i0(rnd(0, 180))} ${r(x)} ${r(y)})"/>`;
  }
  svg("streamers.svg", 240, 460, body);
}

// ───────────── glitter sky, a seamless tile (360 × 360) ─────────────
{
  let dots = "", bright = "";
  for (let i = 0; i < 120; i++) { const d = `M${i0(rnd(4, 356))} ${i0(rnd(4, 356))}h0`; if (i % 6) dots += d; else bright += d; }
  let body = line(dots, "#F3DFB0", 1.4, ` opacity=".5"`) + line(bright, "#FFF4D6", 2.6, ` opacity=".7"`);
  for (let i = 0; i < 8; i++) body += sparkle(rnd(12, 348), rnd(12, 348), rnd(3, 7), "#FFEBB8", 0.75);
  svg("glitter.svg", 360, 360, body);
}

// ───────────── deco fan divider (300 × 40) ─────────────
{
  let fan = "";
  for (let i = 0; i <= 12; i++) { const deg = 180 + i * 15; fan += `M${P(at(150, 34, 9, deg))}L${P(at(150, 34, i % 2 ? 22 : 31, deg))}`; }
  let body = line(fan, "#D9AE57", 1.6) + line("M141 34A9 9 0 0 1 159 34M10 34H116M184 34H290M40 28H112M188 28H260", "#D9AE57", 1.2);
  body += sparkle(150, 33, 5, "#FFF1C8") + sparkle(128, 33, 4, "#E8C36A") + sparkle(172, 33, 4, "#E8C36A");
  svg("divider.svg", 300, 40, body);
}

// ───────────── two champagne coupes clinking (300 × 260) ─────────────
{
  let body = `<defs>${linear("au", [[0, "#FFF4CC"], [0.45, "#C9973F"], [0.7, "#FBE7A8"], [1, "#9A6B22"]], `x2="1" y2="1"`)}${linear("wine", [[0, "#FFE9A8"], [1, "#B9822A"]])}</defs>`;
  const coupe = (turn, x) => {
    let g = shape("M-52 0C-48 40 -24 58 0 58C24 58 48 40 52 0Z", "#FFF4D6", ` opacity=".1"`);
    g += shape("M-46 14C-38 40 -20 52 0 52C20 52 38 40 46 14C20 20 -18 8 -46 14Z", "url(#wine)");
    g += line("M-52 0C-48 40 -24 58 0 58C24 58 48 40 52 0M0 58V136M-34 142C-14 132 14 132 34 142Z", "url(#au)", 3.2);
    g += `<ellipse cx="0" cy="0" rx="52" ry="7" fill="none" stroke="url(#au)" stroke-width="2.4"/>`;
    g += line("M-40 12C-36 30 -28 40 -16 46", "#FFFFFF", 2.4, ` opacity=".65"`);
    for (let i = 0; i < 12; i++) g += circle(rnd(-28, 28), rnd(20, 44), rnd(1, 2.6), "#FFF9E6", ` opacity=".85"`);
    return `<g transform="translate(${x} 74) rotate(${turn} 0 80)">${g}</g>`;
  };
  body += coupe(13, 84) + coupe(-13, 216);
  for (let i = 0; i < 11; i++) { const deg = 200 + i * 14; body += line(`M${P(at(150, 62, 16, deg))}L${P(at(150, 62, i % 2 ? 30 : 46, deg))}`, "#F5D58A", 2); }
  body += sparkle(150, 60, 14, "#FFF6DA");
  for (let i = 0; i < 16; i++) body += circle(150 + rnd(-52, 52), rnd(6, 74), rnd(1, 3), "#F5D58A", ` opacity=".8"`);
  svg("toast.svg", 300, 230, body);
}

let total = 0;
for (const file of readdirSync(OUT)) { const size = statSync(OUT + file).size; total += size; console.log(file, `${(size / 1024).toFixed(1)} KB`); }
console.log("total", `${(total / 1024).toFixed(1)} KB`);
