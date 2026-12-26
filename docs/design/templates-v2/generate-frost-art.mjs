// Frost «First frost»: original art generator. Everything is built from six-fold geometry, recursive
// strokes and a seeded random generator; nothing is traced, copied, stock or AI-generated.
// Run:  node docs/design/templates-v2/generate-frost-art.mjs
// Output: public/templates/frost/*.svg

import { mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const OUT = fileURLToPath(new URL("../../../public/templates/frost/", import.meta.url));
mkdirSync(OUT, { recursive: true });

let seed = 14;
const rnd = (a = 0, b = 1) => { seed = (seed * 48271) % 2147483647; return a + (seed / 2147483647) * (b - a); };
const r = (n) => Math.round(n * 10) / 10;
const rad = (d) => (d * Math.PI) / 180;
const at = (x, y, len, deg) => [x + len * Math.cos(rad(deg)), y + len * Math.sin(rad(deg))];
const seg = (x1, y1, x2, y2) => `M${r(x1)} ${r(y1)}L${r(x2)} ${r(y2)}`;
const poly = (cx, cy, radius, turn = 0, n = 6) => "M" + Array.from({ length: n }, (_, i) => at(cx, cy, radius, turn + (360 / n) * i).map(r).join(" ")).join("L") + "Z";
const line = (d, stroke, width, extra = "") => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
const shape = (d, fill, extra = "") => `<path d="${d}" fill="${fill}"${extra}/>`;
const stops = (list) => list.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? "" : ` stop-opacity="${a}"`}/>`).join("");
const linear = (id, list, x2 = 0, y2 = 1, extra = "") => `<linearGradient id="${id}" x2="${x2}" y2="${y2}"${extra}>${stops(list)}</linearGradient>`;
const radial = (id, list, extra = "") => `<radialGradient id="${id}"${extra}>${stops(list)}</radialGradient>`;
const svg = (name, w, h, body) => writeFileSync(OUT + name, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>\n`);

/**
 * One arm of a dendritic crystal pointing up from (0,0): a spine with mirrored side branches.
 * Returns path data for thick strokes, thin strokes and facets (filled diamonds).
 */
function arm(len, branches, spread = 58) {
  let thick = seg(0, 0, 0, -len), thin = "", facet = "";
  branches.forEach(([pos, size, twigs]) => {
    const y = -len * pos;
    for (const side of [-1, 1]) {
      const deg = -90 + side * spread;
      const [x2, y2] = at(0, y, len * size, deg);
      thick += seg(0, y, x2, y2);
      for (let i = 1; i <= twigs; i++) {
        const t = i / (twigs + 1);
        const [bx, by] = at(0, y, len * size * t, deg);
        const l = len * size * 0.34 * (1 - t * 0.55);
        thin += seg(bx, by, ...at(bx, by, l, -90)) + seg(bx, by, ...at(bx, by, l, deg + side * spread));
      }
      facet += poly(x2, y2, len * 0.018, deg, 4);
    }
  });
  const d = len * 0.07;
  facet += `M0 ${r(-len - d * 1.6)}L${r(d * 0.62)} ${r(-len)}L0 ${r(-len + d * 1.1)}L${r(-d * 0.62)} ${r(-len)}Z`;
  return { thick, thin, facet };
}

const six = (id, turn = 0) => Array.from({ length: 6 }, (_, i) => `<use href="#${id}" transform="rotate(${60 * i + turn})"/>`).join("");

// ───────────── the great crystal (600 × 600): three layered six-fold stars, silver on deep ice ─────────────
{
  const main = arm(276, [[0.26, 0.17, 2], [0.44, 0.25, 4], [0.63, 0.2, 3], [0.79, 0.12, 2], [0.9, 0.06, 0]]);
  const mid = arm(178, [[0.45, 0.2, 2], [0.7, 0.14, 1]], 45);
  const small = arm(104, [[0.55, 0.24, 1]], 62);
  const g = (a, w) => line(a.thick, "url(#s)", w) + line(a.thin, "url(#s)", w * 0.46) + shape(a.facet, "url(#s)");
  const spine = (len, w) => line(seg(0, -30, 0, -len), "#FFFFFF", w, ` opacity=".9"`);
  let body = `<defs><linearGradient id="s" gradientUnits="userSpaceOnUse" x1="-200" y1="-280" x2="200" y2="280">${stops([[0, "#FFFFFF"], [0.45, "#D5E6F4"], [0.7, "#FFFFFF"], [1, "#A9C6E0"]])}</linearGradient>${radial("h", [[0, "#FFFFFF", 0.75], [0.45, "#EAF5FF", 0.22], [1, "#EAF5FF", 0]])}<g id="a">${g(main, 5.2)}${spine(262, 1.4)}</g><g id="b">${g(mid, 3.4)}</g><g id="c">${g(small, 2.6)}</g></defs>`;
  body += `<circle cx="300" cy="300" r="290" fill="url(#h)"/><g transform="translate(300 300)">`;
  // soft deep-blue shadow under the silver, so it reads on a pale sky
  body += `<g transform="translate(0 5)" opacity=".16" style="filter:brightness(.3)">${six("a")}${six("b", 30)}</g>`;
  body += six("a") + six("b", 30) + six("c");
  // hexagonal plates and a jewelled heart
  body += line(poly(0, 0, 118, 0), "#FFFFFF", 1.2) + line(poly(0, 0, 109, 0), "#FFFFFF", 0.7, ` opacity=".7"`);
  body += line(poly(0, 0, 62, 30), "url(#s)", 3) + shape(poly(0, 0, 50, 30), "#FFFFFF", ` opacity=".32"`);
  body += line(poly(0, 0, 38, 0), "#FFFFFF", 2);
  for (let i = 0; i < 6; i++) {
    const [x, y] = at(0, 0, 26, i * 60 - 90);
    body += shape(poly(x, y, 8, i * 60 - 90, 4), "#FFFFFF") + seg(0, 0, x, y).replace(/^/, `<path stroke="#fff" stroke-width="1.4" d="`) + `"/>`;
    body += `<circle cx="${r(at(0, 0, 176, i * 60 - 60)[0])}" cy="${r(at(0, 0, 176, i * 60 - 60)[1])}" r="3.4" fill="#fff"/>`;
  }
  body += shape(poly(0, 0, 12, 0), "#FFFFFF") + "</g>";
  svg("crystal.svg", 600, 600, body);
}

// ───────────── three different flakes for depth and falling (100 × 100) ─────────────
for (const [name, branches, spread, width] of [
  ["flake-a", [[0.45, 0.3, 1], [0.72, 0.18, 0]], 55, 3],
  ["flake-b", [[0.6, 0.36, 2]], 62, 2.6],
  ["flake-c", [[0.34, 0.2, 0], [0.58, 0.26, 0], [0.8, 0.16, 0]], 48, 3],
]) {
  const a = arm(44, branches, spread);
  svg(`${name}.svg`, 100, 100, `<defs><g id="a">${line(a.thick, "#fff", width)}${line(a.thin, "#fff", width * 0.6)}${shape(a.facet, "#fff")}</g></defs><g transform="translate(50 50)">${six("a")}${line(poly(0, 0, 11, 0), "#fff", 1.6)}</g>`);
}

// ───────────── falling snow, a seamless tile (360 × 360): dots and tiny stars ─────────────
{
  const groups = ["", "", ""];
  for (let i = 0; i < 150; i++) groups[i % 7 === 0 ? 2 : i % 3 === 0 ? 1 : 0] += `M${r(rnd(4, 356))} ${r(rnd(4, 356))}h0`;
  let body = line(groups[0], "#fff", 1.8, ` opacity=".75"`) + line(groups[1], "#fff", 3.2, ` opacity=".85"`) + line(groups[2], "#fff", 5, ` opacity=".55"`);
  for (let i = 0; i < 9; i++) {
    const [x, y, s] = [rnd(14, 346), rnd(14, 346), rnd(5, 9)];
    body += line([0, 60, 120].map((d) => seg(...at(x, y, s, d), ...at(x, y, s, d + 180))).join(""), "#fff", 1, ` opacity=".8"`);
  }
  svg("snow.svg", 360, 360, body);
}

// ───────────── hoarfrost: window-frost ferns growing from the top-left corner (420 × 420) ─────────────
{
  const layers = ["", "", ""];
  const fern = (x, y, deg, len, curl, depth) => {
    const steps = depth === 0 ? 14 : depth === 1 ? 5 : 2;
    let [px, py, d] = [x, y, deg];
    for (let i = 1; i <= steps; i++) {
      d += curl + rnd(-4, 4);
      const [nx, ny] = at(px, py, len / steps, d);
      // relative moves keep the thousands of needles small
      layers[depth] += (i === 1 ? `M${Math.round(px)} ${Math.round(py)}l` : " ") + `${Math.round(nx) - Math.round(px)} ${Math.round(ny) - Math.round(py)}`;
      const fall = 1 - i / (steps + 1.5);
      if (depth < 2 && i > 1 - depth) for (const side of [-1, 1]) {
        if (rnd() < (depth ? 0.34 : 0.08)) continue;
        fern(nx, ny, d + side * rnd(42, 56), len * (depth === 0 ? 0.34 : 0.4) * fall * rnd(0.7, 1.1), side * -rnd(1, 4), depth + 1);
      }
      [px, py] = [nx, ny];
    }
  };
  fern(0, 0, 8, 330, 0.5, 0);
  fern(0, 0, 82, 350, -0.5, 0);
  fern(0, 0, 45, 210, 1.6, 0);
  fern(0, 120, 20, 130, 2, 0);
  fern(130, 0, 70, 110, -2, 0);
  const all = line(layers[0], "#fff", 2.2) + line(layers[1], "#fff", 1.2) + line(layers[2], "#fff", 0.8, ` opacity=".85"`);
  let sparkle = "";
  for (let i = 0; i < 90; i++) { const a = rnd(4, 86), l = rnd(30, 330); sparkle += `M${at(0, 0, l, a).map(Math.round).join(" ")}h0`; }
  // White; on light cards the same file is used as a CSS mask and painted blue.
  svg("frost.svg", 420, 420, all + line(sparkle, "#fff", 2.6, ` opacity=".8"`));
}

// ───────────── the winter horizon (780 × 240, repeats sideways): snow drifts and frosted firs ─────────────
{
  const W = 780, H = 240;
  const fir = (x, base, h, dark, snow) => {
    const tiers = 9;
    let green = "", cap = "";
    for (let i = 0; i < tiers; i++) {
      const t = i / tiers;
      const top = base - h + h * 0.86 * t;
      const w = h * (0.07 + 0.22 * t) * rnd(0.9, 1.1);
      const bottom = top + h * 0.19;
      green += `M${r(x)} ${r(top)}Q${r(x + w * 0.35)} ${r(bottom - h * 0.06)} ${r(x + w)} ${r(bottom)}Q${r(x)} ${r(bottom - h * 0.05)} ${r(x - w)} ${r(bottom)}Q${r(x - w * 0.35)} ${r(bottom - h * 0.06)} ${r(x)} ${r(top)}Z`;
      cap += `M${r(x)} ${r(top)}Q${r(x + w * 0.3)} ${r(bottom - h * 0.075)} ${r(x + w * 0.82)} ${r(bottom - h * 0.018)}Q${r(x + w * 0.3)} ${r(bottom - h * 0.075)} ${r(x)} ${r(bottom - h * 0.11)}Q${r(x - w * 0.3)} ${r(bottom - h * 0.07)} ${r(x - w * 0.82)} ${r(bottom - h * 0.018)}Q${r(x - w * 0.3)} ${r(bottom - h * 0.075)} ${r(x)} ${r(top)}Z`;
    }
    return shape(`M${r(x - h * 0.02)} ${r(base)}V${r(base - h * 0.2)}h${r(h * 0.04)}V${r(base)}Z`, dark) + shape(green, dark) + shape(cap, snow);
  };
  let body = `<defs>${linear("a", [[0, "#C6D9EA"], [1, "#DCE8F3"]])}${linear("b", [[0, "#F4F9FD"], [1, "#D3E3F0"]])}${linear("c", [[0, "#FFFFFF"], [1, "#EEF4F9"]])}</defs>`;
  for (const [x, h] of [[30, 70], [58, 96], [92, 62], [268, 54], [292, 80], [318, 50], [470, 66], [500, 90], [690, 74], [722, 104], [752, 66]]) body += fir(x, 176, h, "#9AB7D2", "#DCEAF6");
  body += shape(`M0 150C90 118 180 172 290 156S470 116 570 148S710 176 ${W} 150V${H}H0Z`, "url(#a)", ` opacity=".94"`);
  for (const [x, base, h] of [[8, 214, 156], [56, 220, 108], [208, 204, 96], [236, 206, 62], [548, 200, 80], [578, 202, 116], [704, 212, 128], [745, 218, 178], [778, 214, 120], [-2, 214, 120]]) body += fir(x, base, h, "#4E759B", "#F2F8FD");
  body += shape(`M0 196C110 166 210 214 340 204S520 176 620 192S730 208 ${W} 196V${H}H0Z`, "url(#b)");
  body += line(`M0 196C110 166 210 214 340 204S520 176 620 192S730 208 ${W} 196`, "#fff", 2.4);
  body += shape(`M0 222C130 204 260 236 390 226S640 206 ${W} 222V${H}H0Z`, "url(#c)");
  let glint = "";
  for (let i = 0; i < 70; i++) glint += `M${r(rnd(0, W))} ${r(rnd(200, 236))}h0`;
  body += line(glint, "#8FB0CF", 1.8, ` opacity=".7"`);
  svg("drifts.svg", W, H, body);
}

// ───────────── divider (260 × 30): silver-blue hairlines with three crystals ─────────────
{
  const star = (x, s, w) => line([0, 60, 120].map((d) => seg(...at(x, 15, s, d + 90), ...at(x, 15, s, d + 270))).join("") + Array.from({ length: 6 }, (_, i) => {
    const [bx, by] = at(x, 15, s * 0.6, i * 60 + 90);
    return seg(bx, by, ...at(bx, by, s * 0.34, i * 60 + 45)) + seg(bx, by, ...at(bx, by, s * 0.34, i * 60 + 135));
  }).join(""), "#5B86AE", w);
  svg("divider.svg", 260, 30, `<defs>${linear("l", [[0, "#5B86AE", 0], [1, "#5B86AE", 0.9]], 1, 0)}</defs><path d="M6 14.6h92v.9H6z" fill="url(#l)"/><path d="M6 14.6h92v.9H6z" fill="url(#l)" transform="matrix(-1 0 0 1 260 0)"/>${star(130, 13, 1.3)}${star(108, 5.5, 0.9)}${star(152, 5.5, 0.9)}`);
}

let total = 0;
for (const file of readdirSync(OUT)) { const size = statSync(OUT + file).size; total += size; console.log(file, size); }
console.log("total", total);
