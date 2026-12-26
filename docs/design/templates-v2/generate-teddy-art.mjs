// Teddy «Stitched with love» — original illustration generator (spec §10.22).
//
// A plush bear with two gift boxes, knitted and felt textures, buttons, yarn and stitching.
// Everything is drawn from scratch: ellipses and bezier paths, gradients and seeded fur tufts.
// Run:  node docs/design/templates-v2/generate-teddy-art.mjs
// Output: public/templates/teddy/*.svg

import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const OUT = fileURLToPath(new URL("../../../public/templates/teddy/", import.meta.url));
mkdirSync(OUT, { recursive: true });

const r1 = (n) => { const v = Math.round(n * 10) / 10; return v === 0 ? 0 : v; };
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PINK = ["#F9D3D8", "#E9A2B0", "#C96F85"];
const BLUE = ["#D6E8F5", "#9CC1DF", "#6593BA"];
const WOOD = ["#E4BC8C", "#B98150", "#7C4F2C"];
const CREAM = ["#FFF8EC", "#F2E2C8", "#D9BF98"];
const FUR = ["#E2B07A", "#BC8350", "#8E5A32"];
const DARK = "#3B251A";

const radial = (id, [l, b, d], cx = .38, cy = .3) =>
  `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r=".8"><stop offset="0" stop-color="${l}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${d}"/></radialGradient>`;
const DEFS = `<defs>${radial("fur", FUR)}${radial("cream", CREAM)}${radial("pink", PINK)}${radial("blue", BLUE)}${radial("wood", WOOD)}</defs>`;

const svg = (name, w, h, body) => writeFileSync(`${OUT}${name}.svg`,
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`);

const ellipse = (cx, cy, rx, ry, fill, rot = 0, extra = "") =>
  `<ellipse cx="${r1(cx)}" cy="${r1(cy)}" rx="${r1(rx)}" ry="${r1(ry)}" fill="${fill}"${rot ? ` transform="rotate(${rot} ${r1(cx)} ${r1(cy)})"` : ""}${extra}/>`;
const line = (d, color, width, extra = "") => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
const stitched = (d, color, width = 1.6, dash = "4 4") => line(d, color, width, ` stroke-dasharray="${dash}"`);

/** A plush part: soft gradient, a fuzzy rim and short curved tufts that follow the form. */
function plush(seed, cx, cy, rx, ry, { rot = 0, fill = "fur", tone = FUR, count } = {}) {
  const rnd = rng(seed);
  const turn = (rot * Math.PI) / 180;
  const at = (x, y) => [cx + x * Math.cos(turn) - y * Math.sin(turn), cy + x * Math.sin(turn) + y * Math.cos(turn)];
  const tuft = (x, y, angle, len) => {
    const [ax, ay] = at(x, y);
    const dx = Math.cos(angle + turn) * len, dy = Math.sin(angle + turn) * len;
    return `M${r1(ax)} ${r1(ay)}q${r1(dx * .5 - dy * .35)} ${r1(dy * .5 + dx * .35)} ${r1(dx)} ${r1(dy)}`;
  };
  let rim = "", light = "", dark = "";
  const around = Math.round((rx + ry) * .75);
  for (let i = 0; i < around; i++) {
    const t = (i / around) * Math.PI * 2;
    rim += tuft(Math.cos(t) * (rx - 1), Math.sin(t) * (ry - 1), t + .5 + rnd() * .5, 3 + rnd() * 2.4);
  }
  const total = count ?? Math.round((rx * ry) / 26);
  for (let i = 0; i < total; i++) {
    const t = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * .9;
    const x = Math.cos(t) * rx * d, y = Math.sin(t) * ry * d;
    const stroke = tuft(x, y, Math.atan2(y + ry * .5, x) + (rnd() - .5) * .8, 3 + rnd() * 3);
    if (y + x * .5 < rnd() * ry * .5) light += stroke; else dark += stroke;
  }
  return ellipse(cx, cy, rx, ry, `url(#${fill})`, rot)
    + line(rim, tone[1], 2.2)
    + line(light, tone[0], 1.4, ' opacity=".85"')
    + line(dark, tone[2], 1.4, ' opacity=".55"');
}

/** A four-hole button. */
const button = (x, y, r, fill, deep, thread = CREAM[0]) =>
  ellipse(x + r * .08, y + r * .14, r, r, "#3B251A", 0, ' opacity=".22"')
  + ellipse(x, y, r, r, `url(#${fill})`)
  + `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r * .7)}" fill="none" stroke="${deep}" stroke-width="${r1(r * .1)}" opacity=".7"/>`
  + [-1, 1].flatMap((i) => [-1, 1].map((j) => `<circle cx="${r1(x + i * r * .22)}" cy="${r1(y + j * r * .22)}" r="${r1(r * .11)}" fill="${deep}"/>`)).join("")
  + line(`M${r1(x - r * .22)} ${r1(y - r * .22)}L${r1(x + r * .22)} ${r1(y + r * .22)}M${r1(x + r * .22)} ${r1(y - r * .22)}L${r1(x - r * .22)} ${r1(y + r * .22)}`, thread, r1(r * .11));

/** A small felt heart with a running stitch. */
const heart = (x, y, s, fill, rot = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><path d="M0 9C-16-1-12-14-5-13Q-1-12 0-7Q1-12 5-13C12-14 16-1 0 9Z" fill="url(#${fill})"/>${stitched("M0 6C-11-1-10-10-5-10Q-1-10 0-4Q1-10 5-10C10-10 11-1 0 6Z", CREAM[0], .9, "2 2")}</g>`;

/** A gift box with a lid, a ribbon, a bow and a felt "?" patch. */
function gift(x, y, w, fill, tone, rot) {
  const h = w * .82, [, mid, deep] = tone;
  const bow = `M${x + w / 2} ${y - 1}c-8-22-34-20-30-5 3 10 20 8 30 5c10 3 27 5 30-5 4-15-22-17-30 5Z`;
  const q = (cx, cy) => line(`M${cx - 7} ${cy - 5}c0-11 15-11 15-2 0 7-8 6-8 13`, "#6B3F24", 3.6) + ellipse(cx, cy + 13, 2.4, 2.4, "#6B3F24");
  return `<g transform="rotate(${rot} ${x + w / 2} ${y + h / 2})">`
    + `<rect x="${x}" y="${y + 8}" width="${w}" height="${h}" rx="9" fill="url(#${fill})"/>`
    + stitched(`M${x + 6} ${y + 20}V${y + h + 2}H${x + w - 6}V${y + 20}`, CREAM[0], 1.5)
    + `<rect x="${x + w / 2 - 7}" y="${y + 8}" width="14" height="${h}" fill="${CREAM[1]}"/>`
    + `<rect x="${x - 5}" y="${y}" width="${w + 10}" height="19" rx="6" fill="url(#${fill})"/>`
    + `<rect x="${x - 5}" y="${y + 15}" width="${w + 10}" height="4" rx="2" fill="${deep}" opacity=".45"/>`
    + `<rect x="${x + w / 2 - 7}" y="${y}" width="14" height="19" fill="${CREAM[1]}"/>`
    + `<path d="${bow}" fill="${CREAM[1]}" stroke="${CREAM[2]}" stroke-width="1.5"/>`
    + ellipse(x + w / 2, y - 2, 6, 5, CREAM[2])
    + ellipse(x + w / 2, y + 8 + h * .55, 19, 19, CREAM[0])
    + `<circle cx="${x + w / 2}" cy="${y + 8 + h * .55}" r="15.5" fill="none" stroke="${mid}" stroke-width="1.3" stroke-dasharray="3 3"/>`
    + q(x + w / 2, r1(y + 8 + h * .55 - 2))
    + `</g>`;
}

/** Head with ears and face, centred on (0,0), about 150 wide. */
function head(seed) {
  let out = "";
  for (const [s, i] of [[-1, 0], [1, 1]]) {
    out += plush(seed + i, s * 54, -46, 29, 28);
    out += plush(seed + 4 + i, s * 54, -44, 16, 15, { fill: i ? "blue" : "pink", tone: i ? BLUE : PINK, count: 14 });
  }
  out += plush(seed + 2, 0, 0, 72, 63);
  out += stitched("M0-62Q-4-42 0-26", FUR[2], 1.8, "5 4");
  out += plush(seed + 3, 0, 24, 36, 27, { fill: "cream", tone: CREAM, count: 40 });
  for (const s of [-1, 1]) {
    out += ellipse(s * 29, -4, 8.5, 9.5, DARK) + ellipse(s * 29 - 2.6, -7.4, 2.8, 3, "#FFF") + ellipse(s * 29 + 3, 0, 1.3, 1.3, "#FFF", 0, ' opacity=".7"');
    out += line(`M${s * 20}-20q${s * 9}-7 ${s * 18}-1`, FUR[2], 2.6);
    out += ellipse(s * 47, 16, 11, 7, "#E58E8E", 0, ' opacity=".5"');
  }
  out += `<path d="M-13 12Q0 5 13 12Q10 23 0 27Q-10 23-13 12Z" fill="${DARK}"/>` + ellipse(-4, 13, 4.5, 2, "#FFF", -12, ' opacity=".45"');
  out += line("M0 26V34M0 34Q-7 43-15 36M0 34Q7 43 15 36", DARK, 2.2);
  return out;
}

/** A paw: a fur mitt with a felt pad and toe beans. */
function paw(seed, x, y, rx, ry, rot, pad) {
  return plush(seed, x, y, rx, ry, { rot })
    + ellipse(x, y + ry * .2, rx * .52, ry * .42, `url(#${pad})`, rot)
    + [-1, 0, 1].map((i) => ellipse(x + i * rx * .38, y - ry * .42 + Math.abs(i) * ry * .14, rx * .15, ry * .16, `url(#${pad})`)).join("")
    + `<ellipse cx="${x}" cy="${r1(y + ry * .2)}" rx="${r1(rx * .4)}" ry="${r1(ry * .3)}" fill="none" stroke="${CREAM[0]}" stroke-width="1.2" stroke-dasharray="3 3"/>`;
}

// ───────────── the hero: a sitting bear with a pink and a blue box ─────────────
{
  let out = DEFS;
  out += ellipse(180, 318, 165, 14, "#7C4F2C", 0, ' opacity=".16"');
  out += plush(11, 180, 222, 76, 74);
  out += plush(12, 180, 238, 45, 46, { fill: "cream", tone: CREAM, count: 60 });
  out += stitched("M180 195V282", CREAM[2], 2, "6 5");
  // The boxes stand at both sides; the arms reach over them.
  out += gift(26, 216, 84, "pink", PINK, -6);
  out += gift(250, 216, 84, "blue", BLUE, 6);
  out += plush(13, 114, 202, 24, 45, { rot: 50 });
  out += plush(14, 246, 202, 24, 45, { rot: -50 });
  out += plush(15, 88, 221, 21, 19);
  out += plush(16, 272, 221, 21, 19);
  out += paw(17, 126, 282, 37, 35, -14, "pink");
  out += paw(18, 234, 282, 37, 35, 14, "blue");
  out += `<g transform="translate(180 98)">${head(20)}</g>`;
  // A two-colour bow tie with a button knot.
  out += `<path d="M180 168C158 148 136 150 138 168S160 190 180 172Z" fill="url(#pink)"/><path d="M180 168C202 148 224 150 222 168S200 190 180 172Z" fill="url(#blue)"/>`;
  out += stitched("M172 168C158 157 145 157 145 168S160 182 172 172", CREAM[0], 1.2, "3 3") + stitched("M188 168C202 157 215 157 215 168S200 182 188 172", CREAM[0], 1.2, "3 3");
  out += button(180, 170, 11, "wood", WOOD[2]);
  out += heart(214, 205, 1.1, "pink", 12);
  svg("bear", 360, 334, out);
}

// ───────────── the peeking bear of the intro (its chin rests on the blanket edge) ─────────────
svg("peek", 300, 170, DEFS + `<g transform="translate(150 112)">${head(40)}</g>`
  + paw(46, 62, 142, 32, 27, -10, "pink") + paw(47, 238, 142, 32, 27, 10, "blue"));

// ───────────── knitted textures ─────────────
/** Stockinette: columns of V-shaped loops. */
function knit(name, w, h, base, loop, shade, opacity = 1) {
  const cw = w / 4, rh = h / 4;
  let a = "", b = "";
  for (let c = 0; c < 4; c++) for (let r = -1; r < 5; r++) {
    const x = c * cw, y = r * rh;
    a += `M${r1(x + cw * .08)} ${r1(y)}c${r1(cw * .3)} ${r1(rh * .2)} ${r1(cw * .42)} ${r1(rh * .7)} ${r1(cw * .42)} ${r1(rh * 1.2)}c${r1(-cw * .34)} ${r1(-rh * .2)} ${r1(-cw * .48)} ${r1(-rh * .7)} ${r1(-cw * .42)} ${r1(-rh * 1.2)}Z`;
    b += `M${r1(x + cw * .92)} ${r1(y)}c${r1(-cw * .3)} ${r1(rh * .2)} ${r1(-cw * .42)} ${r1(rh * .7)} ${r1(-cw * .42)} ${r1(rh * 1.2)}c${r1(cw * .34)} ${r1(-rh * .2)} ${r1(cw * .48)} ${r1(-rh * .7)} ${r1(cw * .42)} ${r1(-rh * 1.2)}Z`;
  }
  svg(name, w, h, `${base ? `<rect width="${w}" height="${h}" fill="${base}"/>` : ""}<g opacity="${opacity}"><path d="${a}" fill="${loop}"/><path d="${b}" fill="${shade}"/></g>`);
}
knit("knit", 48, 40, "", "#FFFDF6", "#C9A576", .2);
knit("knit-caramel", 88, 72, "#A96F42", "#C68E5C", "#B57B4B");
knit("knit-cocoa", 64, 52, "#553523", "#62402B", "#5A3926");

// ───────────── bunting: a yarn with felt flags and pompoms ─────────────
{
  const rnd = rng(5);
  let out = DEFS + line("M-6 8Q97 62 195 30Q293 62 396 8", "#9A6A43", 2.4) + stitched("M-6 8Q97 62 195 30Q293 62 396 8", CREAM[1], 1, "3 5");
  const on = (x) => { const t = x < 195 ? (x + 6) / 201 : (x - 195) / 201; const [a, b, c] = x < 195 ? [8, 62, 30] : [30, 62, 8]; return (1 - t) ** 2 * a + 2 * (1 - t) * t * b + t * t * c; };
  const flag = (x, fill) => {
    const y = on(x);
    return `<path d="M${x - 17} ${r1(y - 1)}h34l-14 36q-3 6-6 0Z" fill="url(#${fill})"/>` + stitched(`M${x - 12} ${r1(y + 4)}h24L${x} ${r1(y + 31)}Z`, CREAM[0], 1.1, "3 3") + button(x, r1(y + 12), 4.5, "wood", WOOD[2]);
  };
  const pompom = (x, r, fill, tone, seed) => {
    const y = on(x) + r * .7;
    return plush(seed, x, r1(y), r, r, { fill, tone, count: Math.round(r * 2.4) });
  };
  [[34, "pink"], [96, "cream"], [158, "blue"], [232, "pink"], [294, "cream"], [356, "blue"]].forEach(([x, fill]) => { out += flag(x, fill); });
  [[65, "blue", BLUE], [127, "pink", PINK], [195, "fur", FUR], [263, "blue", BLUE], [325, "pink", PINK]].forEach(([x, fill, tone], i) => { out += pompom(x, 10 + rnd() * 3, fill, tone, 60 + i); });
  svg("bunting", 390, 100, out);
}

// ───────────── yarn balls, buttons, marks ─────────────
function yarn(x, y, r, fill, tone, seed) {
  const rnd = rng(seed);
  let a = "", b = "";
  for (let i = 0; i < 26; i++) {
    const t = rnd() * Math.PI * 2, u = t + 1.6 + rnd() * 2;
    const p = (ang) => `${r1(x + Math.cos(ang) * r * .93)} ${r1(y + Math.sin(ang) * r * .93)}`;
    const bend = `Q${r1(x + (rnd() - .5) * r)} ${r1(y + (rnd() - .5) * r)} `;
    if (i % 2) a += `M${p(t)}${bend}${p(u)}`; else b += `M${p(t)}${bend}${p(u)}`;
  }
  return ellipse(x, y, r, r, `url(#${fill})`) + line(a, tone[0], 2, ' opacity=".9"') + line(b, tone[2], 1.6, ' opacity=".7"');
}
svg("yarn", 220, 110, DEFS + ellipse(112, 98, 100, 8, "#7C4F2C", 0, ' opacity=".14"')
  + line("M62 62C90 118 130 30 158 68", PINK[1], 2.6) + line("M158 68C172 104 196 100 214 92", BLUE[1], 2.6)
  + yarn(55, 58, 40, "pink", PINK, 3) + yarn(160, 58, 40, "blue", BLUE, 4) + heart(108, 52, 1.5, "pink", -8));
svg("mark", 90, 34, DEFS + stitched("M2 20Q16 6 32 17", "#9A6A43") + stitched("M58 17Q74 28 88 14", "#9A6A43") + button(45, 16, 13, "wood", WOOD[2]));
svg("divider", 360, 44, DEFS + line("M6 24C50 4 80 40 122 22S150 14 164 22", PINK[1], 2.4) + line("M354 24C310 4 280 40 238 22S210 14 196 22", BLUE[1], 2.4) + heart(180, 24, 1.25, "pink") + button(20, 22, 8, "wood", WOOD[2]) + button(340, 22, 8, "wood", WOOD[2]));
for (const [name, fill, deep] of [["btn-pink", "pink", PINK[2]], ["btn-blue", "blue", BLUE[2]], ["btn-wood", "wood", WOOD[2]]]) {
  // Countdown and seal buttons: a plain sunken face so numbers and initials stay readable.
  svg(name, 100, 100, DEFS + ellipse(52, 55, 45, 45, DARK, 0, ' opacity=".2"') + ellipse(50, 50, 46, 46, `url(#${fill})`)
    + `<circle cx="50" cy="50" r="36" fill="${CREAM[0]}" opacity=".86"/><circle cx="50" cy="50" r="36" fill="none" stroke="${deep}" stroke-width="2.5" opacity=".7"/>`
    + `<circle cx="50" cy="50" r="41" fill="none" stroke="${CREAM[0]}" stroke-width="1.6" stroke-dasharray="4 4"/>`);
}
