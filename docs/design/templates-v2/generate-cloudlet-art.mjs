// Cloudlet — original illustration generator for the gender reveal template (spec §10.16).
//
// Paper-cut clouds in pink and blue, a two-colour hot-air balloon with a "?" medallion, a nursery
// mobile of stars and a moon, and baby booties. Everything is drawn from scratch with arcs, bezier
// curves and seeded variation; nothing is traced or copied.
// Run:  node docs/design/templates-v2/generate-cloudlet-art.mjs
// Output: public/templates/cloudlet/*.svg

import { mkdirSync, writeFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";

const OUT = fileURLToPath(new URL("../../../public/templates/cloudlet/", import.meta.url));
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
const circle = (x, y, r, attr = "") => `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}"${attr && " " + attr}/>`;
const path = (d, attr) => `<path d="${d}" ${attr}/>`;

const made = [];
const file = (name, viewBox, defs, body, extra = "") => {
  writeFileSync(OUT + name, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"${extra}><defs>${defs}</defs>${body}</svg>`);
  made.push(name);
};

// ───────────── palette and shared defs ─────────────
const stops = (list) => list.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? "" : ` stop-opacity="${a}"`}/>`).join("");
const vg = (id, list) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops(list)}</linearGradient>`;
const rg = (id, list, attr = "") => `<radialGradient id="${id}" ${attr}>${stops(list)}</radialGradient>`;
const PINK = vg("pk", [[0, "#FFE9EF"], [0.55, "#F9C3D3"], [1, "#F0A3BC"]]);
const BLUE = vg("bl", [[0, "#E9F4FF"], [0.55, "#BFDBF6"], [1, "#98C0EA"]]);
const WHITE = vg("wh", [[0, "#FFFFFF"], [0.7, "#FDF9FD"], [1, "#EFE9F7"]]);
const LILAC = vg("li", [[0, "#F1ECFB"], [1, "#D9D0F1"]]);
const GOLD = `<linearGradient id="au" x1="0" y1="0" x2="1" y2="1">${stops([[0, "#A5803F"], [0.3, "#F0DBA6"], [0.55, "#B8934F"], [0.8, "#F6E8C0"], [1, "#9C7838"]])}</linearGradient>`;
const SHADOW = `<filter id="sh" x="-20%" y="-30%" width="140%" height="170%"><feDropShadow dx="0" dy="3" stdDeviation="4" flood-color="#6E5A93" flood-opacity=".2"/></filter>`;

/** A closed cloud: bumps (arcs) along the top between x0 and x1, on a gently round base. */
function cloud(x0, x1, base, humps, rnd, depth = 14) {
  const w = x1 - x0;
  const xs = [x0], ys = [base];
  const total = humps.length;
  for (let i = 1; i < total; i++) {
    const t = i / total;
    xs.push(x0 + w * t + (rnd() - 0.5) * (w / total) * 0.35);
    ys.push(base - Math.min(humps[i - 1], humps[i]) * 0.62);
  }
  xs.push(x1); ys.push(base);
  let d = `M${P(x0, base)}`;
  for (let i = 0; i < total; i++) {
    const h = humps[i], a = [xs[i], ys[i]], b = [xs[i + 1], ys[i + 1]];
    const span = b[0] - a[0];
    d += `C${P(a[0] - span * 0.12, a[1] - h * 0.75)} ${P(b[0] + span * 0.12, b[1] - h * 0.75)} ${P(b[0], b[1])}`;
  }
  d += `C${P(x1 - w * 0.2, base + depth)} ${P(x0 + w * 0.2, base + depth)} ${P(x0, base)}Z`;
  return d;
}

/** A puffy cloud with a soft highlight, fine inner swirls and a paper shadow. */
function puff(cx, base, w, h, fill, seed, swirl = "#fff", shadow = "sh") {
  const rnd = rng(seed);
  const humps = [h * 0.5, h * 0.78, h, h * 0.72, h * 0.46].map((v) => v * (0.9 + rnd() * 0.2));
  let s = path(cloud(cx - w / 2, cx + w / 2, base, humps, rnd, h * 0.14), `fill="url(#${fill})" filter="url(#${shadow})"`);
  s += `<g fill="none" stroke="${swirl}" stroke-linecap="round" stroke-width="${r1(Math.max(1, w / 110))}" opacity=".75">`;
  for (const [dx, dy, r] of [[-0.24, 0.24, 0.09], [0.03, 0.46, 0.12], [0.27, 0.2, 0.08]]) {
    const x = cx + dx * w, y = base - dy * h;
    s += path(`M${P(x - r * w, y)}C${P(x - r * w * 0.7, y - r * w)} ${P(x + r * w * 0.6, y - r * w)} ${P(x + r * w * 0.85, y - r * w * 0.2)}`, "");
  }
  return s + "</g>";
}

const spark = (x, y, r, fill, o = 1) => path(`M${P(x, y - r)}Q${P(x, y)} ${P(x + r, y)}Q${P(x, y)} ${P(x, y + r)}Q${P(x, y)} ${P(x - r, y)}Q${P(x, y)} ${P(x, y - r)}Z`, `fill="${fill}" opacity="${o}"`);

function star5(x, y, r, attr) {
  let d = "";
  for (let i = 0; i < 10; i++) {
    const a = (-90 + i * 36) * Math.PI / 180, q = i % 2 ? r * 0.5 : r;
    d += (i ? "L" : "M") + P(x + q * Math.cos(a), y + q * Math.sin(a));
  }
  return path(d + "Z", `${attr} stroke-linejoin="round"`);
}
const heart = (x, y, s, fill) => path(`M${P(x, y + s)}C${P(x - s * 1.5, y)} ${P(x - s * 1.1, y - s * 1.2)} ${P(x, y - s * 0.4)}C${P(x + s * 1.1, y - s * 1.2)} ${P(x + s * 1.5, y)} ${P(x, y + s)}Z`, `fill="${fill}"`);

// ───────────── paper grain ─────────────
file("paper.svg", "0 0 160 160",
  `<filter id="g" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .42 0 0 0 0 .36 0 0 0 0 .56 0 0 0 .09 0"/></filter>`,
  `<rect width="160" height="160" filter="url(#g)"/>`, ` width="160" height="160"`);

// ───────────── sky: pink and blue washes, stipple and tiny stars ─────────────
{
  const rnd = rng(7);
  let body = `<ellipse cx="20" cy="210" rx="260" ry="290" fill="url(#wp)"/><ellipse cx="385" cy="300" rx="260" ry="310" fill="url(#wb)"/><ellipse cx="40" cy="700" rx="230" ry="200" fill="url(#wb)" opacity=".55"/><ellipse cx="370" cy="720" rx="230" ry="200" fill="url(#wp)" opacity=".55"/>`;
  // distant wisps
  for (const [x, y, w, f] of [[40, 190, 110, "#fff"], [362, 140, 96, "#fff"], [26, 432, 92, "#fff"], [378, 470, 120, "#fff"]]) {
    body += path(cloud(x - w / 2, x + w / 2, y, [w * 0.14, w * 0.26, w * 0.34, w * 0.2], rnd, 5), `fill="${f}" opacity=".7"`);
  }
  for (let i = 0; i < 150; i++) {
    const x = rnd() * 400, y = rnd() * 720;
    body += circle(x, y, 0.5 + rnd() * 1.1, `fill="${["#E88FAE", "#7FAADB", "#C7A55F"][i % 3]}" opacity="${r1(0.3 + rnd() * 0.4)}"`);
  }
  for (const [x, y, r, c] of [[34, 112, 7, "#C9A45C"], [354, 224, 8, "#C9A45C"], [52, 300, 5, "#E58CAC"], [368, 366, 5, "#77A5DA"], [22, 540, 6, "#77A5DA"], [376, 590, 6, "#E58CAC"], [310, 96, 4, "#E58CAC"], [92, 70, 4, "#77A5DA"]]) body += spark(x, y, r, c, 0.85);
  file("sky.svg", "0 0 400 760",
    rg("wp", [[0, "#F9BDD0", 0.62], [0.55, "#FBD3DF", 0.3], [1, "#FBD3DF", 0]]) + rg("wb", [[0, "#AFD0F4", 0.62], [0.55, "#CBE1F8", 0.3], [1, "#CBE1F8", 0]]),
    body, ` preserveAspectRatio="xMidYMid slice"`);
}

// ───────────── nursery mobile: strings with stars, moon, hearts and little clouds ─────────────
{
  let body = "";
  const items = [[18, 70, "cloudP"], [50, 36, "star"], [82, 96, "heartB"], [112, 46, "dot"], [288, 52, "dot"], [318, 100, "heartP"], [350, 38, "moon"], [384, 74, "cloudB"]];
  const rnd = rng(3);
  for (const [x, y, kind] of items) {
    body += `<line x1="${x}" y1="0" x2="${x}" y2="${y - 8}" stroke="#B89A5E" stroke-width=".7" opacity=".8"/>`;
    for (let by = y - 16; by > 8; by -= 17) body += circle(x, by, 1.5, `fill="url(#au)"`);
    if (kind === "star") body += star5(x, y + 4, 13, `fill="url(#au)" filter="url(#sh)" stroke="url(#au)" stroke-width="2"`);
    if (kind === "heartB") body += `<g filter="url(#sh)">${heart(x, y, 10, "url(#bl)")}</g>`;
    if (kind === "heartP") body += `<g filter="url(#sh)">${heart(x, y, 10, "url(#pk)")}</g>`;
    if (kind === "cloudP") body += puff(x, y + 6, 38, 24, "pk", 11);
    if (kind === "cloudB") body += puff(x, y + 6, 38, 24, "bl", 12);
    if (kind === "moon") body += path(`M${P(x + 4, y - 12)}C${P(x - 16, y - 10)} ${P(x - 18, y + 18)} ${P(x + 6, y + 18)}C${P(x + 12, y + 18)} ${P(x + 16, y + 15)} ${P(x + 18, y + 12)}C${P(x - 1, y + 14)} ${P(x - 6, y - 3)} ${P(x + 4, y - 12)}Z`, `fill="url(#au)" filter="url(#sh)"`);
    if (kind === "dot") body += spark(x, y, 8 + rnd() * 2, "url(#au)");
  }
  file("mobile.svg", "0 0 400 124", PINK + BLUE + GOLD + SHADOW, body);
}

// ───────────── hot-air balloon with pink and blue gores ─────────────
{
  const cx = 100, top = 8, mouth = 176;
  // A meridian of the envelope at horizontal position k in [-1, 1].
  const side = (k) => `C${P(cx + k * 46, top)} ${P(cx + k * 84, top + 34)} ${P(cx + k * 84, top + 80)}C${P(cx + k * 84, top + 122)} ${P(cx + k * 38, top + 146)} ${P(cx + k * 17, mouth)}`;
  const back = (k) => `C${P(cx + k * 38, top + 146)} ${P(cx + k * 84, top + 122)} ${P(cx + k * 84, top + 80)}C${P(cx + k * 84, top + 34)} ${P(cx + k * 46, top)} ${P(cx, top)}`;
  const ks = [-1, -0.74, -0.4, 0, 0.4, 0.74, 1];
  const fills = ["pk", "wh", "pk", "bl", "wh", "bl"];
  let body = `<g filter="url(#sh)">`;
  for (let i = 0; i < 6; i++) body += path(`M${P(cx, top)}${side(ks[i])}L${P(cx + ks[i + 1] * 17, mouth)}${back(ks[i + 1])}Z`, `fill="url(#${fills[i]})"`);
  body += "</g>";
  // volume: shaded limb and a glossy highlight
  body += path(`M${P(cx, top)}${side(-1)}L${P(cx + 17, mouth)}${back(1)}Z`, `fill="url(#vol)"`);
  for (const k of ks) body += path(`M${P(cx, top)}${side(k)}`, `fill="none" stroke="url(#au)" stroke-width="1.1"`);
  // scalloped gold trim and dotted band
  for (let i = 0; i < 12; i++) {
    const x = cx - 79 + i * 13.2, y = top + 107 + Math.sin((i + 0.5) / 12 * Math.PI) * 12;
    body += path(`M${P(x, y)}Q${P(x + 6.6, y + 11)} ${P(x + 13.2, y + Math.cos((i + 0.5) / 12 * Math.PI) * 3)}`, `fill="none" stroke="url(#au)" stroke-width="1.6"`);
    body += circle(x + 6.6, y - 3, 1.5, `fill="url(#au)"`);
  }
  // the mystery medallion with a hand-built "?"
  body += circle(cx, 76, 31, `fill="#FFFDF9" filter="url(#sh)"`) + circle(cx, 76, 31, `fill="none" stroke="url(#au)" stroke-width="2.6"`) + circle(cx, 76, 26, `fill="none" stroke="url(#au)" stroke-width=".8" stroke-dasharray="1 3.4" stroke-linecap="round"`);
  body += path("M89 68C89 61 94 57 100.5 57C107 57 112 61 112 67C112 72 108.5 74.5 105 77C102 79.2 100.5 81 100.5 85", `fill="none" stroke="url(#qm)" stroke-width="6.4" stroke-linecap="round"`);
  body += circle(100.5, 94.5, 4, `fill="url(#qm)"`);
  // ropes, burner ring and wicker basket
  for (const [a, b] of [[-15, -17], [-5, -7], [5, 7], [15, 17]]) body += `<line x1="${cx + a}" y1="${mouth}" x2="${cx + b}" y2="208" stroke="#A8874A" stroke-width=".9"/>`;
  body += `<rect x="${cx - 18}" y="${mouth - 2}" width="36" height="5" rx="2.5" fill="url(#au)"/>`;
  body += `<g filter="url(#sh)">` + path("M80 208H120L116 236Q100 242 84 236Z", `fill="url(#wk)"`) + "</g>";
  for (let row = 0; row < 4; row++) for (let i = 0; i < 6; i++) body += path(`M${P(84 + i * 5.6 + (row % 2) * 2.8, 214 + row * 6)}q2.6 -3 5 0`, `fill="none" stroke="#8C6B3C" stroke-width=".9" opacity=".7"`);
  body += `<rect x="78" y="205" width="44" height="7" rx="3.5" fill="#D9B77E"/>`;
  // bunting under the basket rim
  for (let i = 0; i < 6; i++) body += path(`M${P(81 + i * 6.4, 212)}l6 0l-3 8Z`, `fill="${i % 2 ? "#8DB7E6" : "#EF9DB8"}"`);
  file("balloon.svg", "0 0 200 246",
    PINK + BLUE + WHITE + GOLD + SHADOW
    + rg("vol", [[0, "#fff", 0.5], [0.35, "#fff", 0], [0.75, "#6E5A93", 0], [1, "#6E5A93", 0.26]], `cx=".38" cy=".3" r=".72"`)
    + vg("wk", [[0, "#E3C38C"], [1, "#B8925A"]])
    + `<linearGradient id="qm" gradientUnits="userSpaceOnUse" x1="88" y1="60" x2="113" y2="96"><stop offset="0" stop-color="#D9607F"/><stop offset=".5" stop-color="#8A6FBE"/><stop offset="1" stop-color="#4C85C4"/></linearGradient>`,
    body);
}

// ───────────── the cloud bank: lilac far, pink left and blue right, white in front ─────────────
{
  let body = "";
  body += puff(70, 150, 230, 104, "li", 21) + puff(330, 142, 240, 112, "li", 22) + puff(205, 158, 190, 62, "li", 23);
  body += puff(34, 186, 220, 112, "pk", 31) + puff(368, 182, 228, 122, "bl", 32);
  body += puff(128, 204, 188, 78, "pk", 33) + puff(276, 208, 196, 80, "bl", 34);
  body += puff(52, 232, 200, 78, "wh", 41, "#D8CDEC") + puff(348, 230, 206, 82, "wh", 42, "#D8CDEC") + puff(200, 244, 250, 66, "wh", 43, "#D8CDEC");
  body += `<rect x="-30" y="232" width="460" height="40" fill="#FBF8FD"/>`;
  for (const [x, y, r] of [[120, 92, 7], [268, 108, 5], [198, 122, 4], [30, 66, 5], [372, 52, 6]]) body += spark(x, y, r, "url(#au)");
  file("bank.svg", "0 0 400 250", PINK + BLUE + WHITE + LILAC + GOLD + SHADOW, body);
}

// ───────────── single clouds ─────────────
for (const [name, fill, seed, swirl] of [["cloud-pink", "pk", 51, "#fff"], ["cloud-blue", "bl", 52, "#fff"], ["cloud-white", "wh", 53, "#D8CDEC"]]) {
  file(`${name}.svg`, "0 0 200 116", PINK + BLUE + WHITE + SHADOW, puff(72, 92, 116, 52, fill, seed + 10, swirl) + puff(104, 100, 184, 90, fill, seed, swirl));
}

// ───────────── card crown: a row of puffs that sits on a card's top edge ─────────────
{
  const up = `<filter id="up" x="-20%" y="-30%" width="140%" height="170%"><feDropShadow dx="0" dy="-2" stdDeviation="4" flood-color="#6E5A93" flood-opacity=".14"/></filter>`;
  const body = puff(66, 62, 112, 42, "pk", 61, "#fff", "up") + puff(294, 62, 112, 42, "bl", 62, "#fff", "up")
    + puff(124, 66, 118, 54, "wh", 63, "#D8CDEC", "up") + puff(236, 66, 118, 52, "wh", 64, "#D8CDEC", "up") + puff(180, 68, 132, 62, "wh", 65, "#D8CDEC", "up");
  file("crown.svg", "0 0 360 80", PINK + BLUE + WHITE + up, body);
}

// ───────────── divider: a garland of stars and hearts between two little clouds ─────────────
{
  let body = path("M62 22Q180 58 298 22", `fill="none" stroke="#B89A5E" stroke-width=".9"`);
  const at = (t) => { const u = 1 - t; return [u * u * 62 + 2 * u * t * 180 + t * t * 298, u * u * 22 + 2 * u * t * 58 + t * t * 22]; };
  for (let i = 1; i < 12; i++) {
    const [x, y] = at(i / 12);
    if (i === 6) body += star5(x, y + 8, 10, `fill="url(#au)" stroke="url(#au)" stroke-width="1.5"`);
    else if (i % 3 === 0) body += `<line x1="${r1(x)}" y1="${r1(y)}" x2="${r1(x)}" y2="${r1(y + 6)}" stroke="#B89A5E" stroke-width=".7"/>` + heart(x, y + 10, 5, i < 6 ? "#F0A3BC" : "#98C0EA");
    else body += circle(x, y, 2.6, `fill="${i % 2 ? (i < 6 ? "#F0A3BC" : "#98C0EA") : "url(#au)"}"`);
  }
  body += puff(38, 30, 66, 30, "pk", 71) + puff(322, 30, 66, 30, "bl", 72);
  file("divider.svg", "0 0 360 60", PINK + BLUE + GOLD + SHADOW, body);
}

// ───────────── a ring of tiny clouds, pink to the left and blue to the right ─────────────
{
  const rnd = rng(81);
  let body = circle(120, 120, 96, `fill="url(#core)"`) + circle(120, 120, 88, `fill="none" stroke="url(#au)" stroke-width="1.2"`) + circle(120, 120, 82, `fill="none" stroke="url(#au)" stroke-width="1" stroke-dasharray=".5 6" stroke-linecap="round"`);
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + 0.06, x = 120 + Math.cos(a) * 98, y = 120 + Math.sin(a) * 98;
    const fill = i % 4 === 0 ? "wh" : Math.cos(a) < 0 ? "pk" : "bl";
    const r = 8 + rnd() * 5, deg = r1(a * 180 / Math.PI + 90);
    body += `<g transform="rotate(${deg} ${r1(x)} ${r1(y)})" filter="url(#sh)">${circle(x - r * 0.9, y + 2, r * 0.72, `fill="url(#${fill})"`)}${circle(x + r * 0.9, y + 2, r * 0.68, `fill="url(#${fill})"`)}${circle(x, y - 2, r, `fill="url(#${fill})"`)}</g>`;
  }
  for (const [x, y, r] of [[120, 12, 11], [34, 196, 7], [208, 46, 7]]) body += spark(x, y, r, "url(#au)");
  file("ring.svg", "0 0 240 240", PINK + BLUE + WHITE + GOLD + SHADOW + rg("core", [[0, "#FFFFFF"], [0.8, "#FFFFFF"], [1, "#FBF6FC"]]), body);
}

// ───────────── a pair of knitted baby booties, one pink and one blue ─────────────
{
  const bootie = (fill, rib) => {
    let s = `<g filter="url(#sh)">` + path("M14 8C24 4 40 4 48 9C47 22 47 31 52 37C62 42 76 42 80 53C83 65 72 71 56 71C36 72 18 71 13 63C9 54 14 40 16 30C17 22 15 16 14 8Z", `fill="url(#${fill})"`) + "</g>";
    s += path("M13 62C24 68 62 70 80 56C83 68 70 74 52 73C34 74 16 72 13 62Z", `fill="#fff" opacity=".85"`);
    for (let i = 0; i < 7; i++) s += path(`M${P(18 + i * 4.6, 7.5)}l.4 11`, `stroke="${rib}" stroke-width="1.6" stroke-linecap="round" fill="none"`);
    for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) s += path(`M${P(21 + i * 5 + row * 2, 45 + row * 6)}l2 3l2 -3`, `fill="none" stroke="${rib}" stroke-width="1" opacity=".8"`);
    s += path("M16 22C27 27 38 27 47 22", `fill="none" stroke="url(#au)" stroke-width="2"`);
    s += path("M32 25C24 16 17 24 25 28C28 29 31 27 32 25C39 16 47 23 40 28C36 30 33 27 32 25ZM32 25L26 38M32 25L39 37", `fill="none" stroke="url(#au)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"`);
    return s;
  };
  file("booties.svg", "0 0 190 90", PINK + BLUE + GOLD + SHADOW,
    `<g transform="translate(96 6) scale(-1 1) rotate(-6 46 40)">${bootie("pk", "#E07F9F")}</g><g transform="translate(96 8) rotate(-6 46 40)">${bootie("bl", "#6E9FD4")}</g>` + heart(95, 16, 7, "url(#au)"));
}

// ───────────── intro: two cloud curtains that part ─────────────
for (const [name, fill, seed, flip] of [["curtain-pink", "pk", 91, false], ["curtain-blue", "bl", 92, true]]) {
  const rnd = rng(seed);
  let body = `<rect width="172" height="880" fill="url(#base)"/>`;
  // puffs of many sizes: a far layer first, then big soft ones towards the parting edge
  for (let i = 0; i < 16; i++) body += puff(10 + rnd() * 120, 40 + i * 57 + rnd() * 30, 90 + rnd() * 60, 46 + rnd() * 26, i % 4 === 1 ? "wh" : fill, seed * 40 + i);
  for (let y = 30, i = 0; y < 920; y += 62 + rnd() * 50, i++) {
    const w = 110 + rnd() * 110;
    body += puff(232 - w / 2 - rnd() * 26, y + rnd() * 20, w, w * (0.4 + rnd() * 0.16), i % 2 ? "wh" : fill, seed * 80 + i);
  }
  for (let i = 0; i < 26; i++) body += spark(rnd() * 190, rnd() * 880, 3 + rnd() * 5, "url(#au)", 0.9);
  const solid = fill === "pk" ? "#F9C9D7" : "#C2DCF6";
  file(`${name}.svg`, "0 0 250 880", PINK + BLUE + WHITE + GOLD + SHADOW + vg("base", [[0, solid], [1, solid]]),
    flip ? `<g transform="translate(250 0) scale(-1 1)">${body}</g>` : body, ` preserveAspectRatio="none"`);
}

let total = 0;
for (const name of made) { const size = statSync(OUT + name).size; total += size; console.log(name.padEnd(20), (size / 1024).toFixed(1), "KB"); }
console.log("total".padEnd(20), (total / 1024).toFixed(1), "KB");
