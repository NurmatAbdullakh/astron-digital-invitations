// Snowglobe: original art generator. A tiny winter town (Uzbek domes, arches, warm windows) under a
// glass dome on a walnut base. Built from geometry and a seeded random generator; nothing is traced,
// copied, stock or AI-generated.
// Run:  node docs/design/templates-v2/generate-snowglobe-art.mjs
// Output: public/templates/snowglobe/*.svg

import { mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const OUT = fileURLToPath(new URL("../../../public/templates/snowglobe/", import.meta.url));
mkdirSync(OUT, { recursive: true });

let seed = 20;
const rnd = (a = 0, b = 1) => { seed = (seed * 48271) % 2147483647; return a + (seed / 2147483647) * (b - a); };
const r = (n) => Math.round(n * 10) / 10;
const path = (d, fill, extra = "") => `<path d="${d}" fill="${fill}"${extra}/>`;
const line = (d, stroke, width, extra = "") => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round"${extra}/>`;
const circle = (x, y, rad, fill, extra = "") => `<circle cx="${r(x)}" cy="${r(y)}" r="${r(rad)}" fill="${fill}"${extra}/>`;
const rect = (x, y, w, h, fill, extra = "") => `<rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}" fill="${fill}"${extra}/>`;
const stops = (list) => list.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? "" : ` stop-opacity="${a}"`}/>`).join("");
const linear = (id, list, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x2="${x2}" y2="${y2}">${stops(list)}</linearGradient>`;
const radial = (id, list, extra = "") => `<radialGradient id="${id}"${extra}>${stops(list)}</radialGradient>`;
const svg = (name, w, h, body, extra = "") => writeFileSync(OUT + name, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"${extra}>${body}</svg>\n`);

// A pointed (four-centred) arch: x = left, y = base, w = width, h = total height.
const arch = (x, y, w, h) => `M${r(x)} ${r(y)}V${r(y - h + w * 0.6)}Q${r(x)} ${r(y - h + w * 0.22)} ${r(x + w / 2)} ${r(y - h)}Q${r(x + w)} ${r(y - h + w * 0.22)} ${r(x + w)} ${r(y - h + w * 0.6)}V${r(y)}Z`;
// A swelling ribbed dome sitting on (cx, y) with radius a and height h.
const dome = (cx, y, a, h) => `M${r(cx - a)} ${r(y)}C${r(cx - a * 1.22)} ${r(y - h * 0.5)} ${r(cx - a * 0.55)} ${r(y - h * 0.78)} ${r(cx)} ${r(y - h)}C${r(cx + a * 0.55)} ${r(y - h * 0.78)} ${r(cx + a * 1.22)} ${r(y - h * 0.5)} ${r(cx + a)} ${r(y)}Z`;

const warmWindow = (x, y, w, h) =>
  circle(x + w / 2, y - h / 2, h * 1.1, "url(#glow)") + path(arch(x, y, w, h), "url(#lit)") +
  line(`M${r(x + w / 2)} ${r(y)}V${r(y - h * 0.82)}M${r(x)} ${r(y - h * 0.4)}H${r(x + w)}`, "#8A4A1E", 0.9) +
  rect(x - 1.5, y, w + 3, 2.4, "#FFFFFF", ` rx="1.2"`);

// Snow lying along a roof line.
const cap = (x, y, w, t = 7) => {
  let d = `M${r(x - 3)} ${r(y + 2)}Q${r(x)} ${r(y - t)} ${r(x + 8)} ${r(y - t)}H${r(x + w - 8)}Q${r(x + w)} ${r(y - t)} ${r(x + w + 3)} ${r(y + 2)}`;
  const n = Math.max(3, Math.round(w / 12));
  const step = (w + 6) / n;
  for (let i = n; i > 0; i--) d += `Q${r(x - 3 + step * (i - 0.5))} ${r(y + rnd(2, 8))} ${r(x - 3 + step * (i - 1))} ${r(y + 2)}`;
  return path(d + "Z", "url(#snow)");
};

const house = (x, y, w, h, tone, windows) => {
  let out = rect(x, y - h, w, h, tone) + rect(x + w * 0.72, y - h, w * 0.28, h, "#0A1236", ` opacity=".28"`);
  for (let i = 0; i < 9; i++) out += line(`M${r(x + rnd(3, w - 14))} ${r(y - rnd(4, h - 4))}h${r(rnd(5, 11))}`, "#F6D6A8", 0.8, ` opacity=".22"`);
  for (let i = 0; i < windows; i++) {
    const ww = Math.min(15, w / (windows * 1.8)), gap = w / windows;
    out += warmWindow(x + gap * i + (gap - ww) / 2, y - h * 0.22, ww, ww * 1.65);
  }
  return out + cap(x, y - h, w);
};

const domed = (cx, y, w, h, a, tile) => {
  const top = y - h;
  let out = rect(cx - w / 2, top, w, h, "url(#clay)") + rect(cx + w * 0.22, top, w * 0.28, h, "#0A1236", ` opacity=".25"`);
  // drum with a row of little arches, ribbed dome, finial and a crescent of snow
  out += rect(cx - a * 0.92, top - 16, a * 1.84, 16, "#B8734A");
  for (let i = 0; i < 6; i++) out += path(arch(cx - a * 0.8 + i * a * 0.28, top - 3, a * 0.16, 10), "url(#lit)");
  const base = top - 16, high = a * 1.45;
  out += path(dome(cx, base, a, high), tile);
  for (const k of [-0.72, -0.42, -0.14, 0.14, 0.42, 0.72]) {
    out += line(`M${r(cx + a * k)} ${r(base)}C${r(cx + a * k * 1.22)} ${r(base - high * 0.5)} ${r(cx + a * k * 0.55)} ${r(base - high * 0.78)} ${r(cx)} ${r(base - high)}`, "#D9F1F0", 0.8, ` opacity=".4"`);
  }
  out += path(`M${r(cx)} ${r(base - high - 1)}C${r(cx - a * 0.5)} ${r(base - high * 0.82)} ${r(cx - a * 0.92)} ${r(base - high * 0.6)} ${r(cx - a * 0.98)} ${r(base - high * 0.36)}Q${r(cx - a * 0.6)} ${r(base - high * 0.58)} ${r(cx - a * 0.3)} ${r(base - high * 0.55)}Q${r(cx)} ${r(base - high * 0.76)} ${r(cx + a * 0.4)} ${r(base - high * 0.62)}Q${r(cx + a * 0.3)} ${r(base - high * 0.84)} ${r(cx)} ${r(base - high - 1)}Z`, "url(#snow)");
  out += line(`M${r(cx)} ${r(base - high)}v-16`, "#F6B85A", 2) + circle(cx, base - high - 7, 3.4, "#F6B85A") + circle(cx, base - high - 17, 2.4, "#FFE2A8");
  // the portal
  out += path(arch(cx - w * 0.21, y, w * 0.42, h * 0.82), "#8A4A35") + path(arch(cx - w * 0.15, y, w * 0.3, h * 0.66), "url(#lit)") + circle(cx, y - h * 0.25, w * 0.42, "url(#glow)");
  out += line(`M${r(cx)} ${r(y)}V${r(y - h * 0.55)}`, "#8A4A1E", 1.4);
  for (const side of [-1, 1]) out += warmWindow(cx + side * w * 0.35 - 6, y - h * 0.46, 12, 20);
  return out + cap(cx - w / 2, top, w * 0.2) + cap(cx + w * 0.3, top, w * 0.2);
};

const minaret = (cx, y, h) => {
  let out = path(`M${cx - 12} ${y}L${cx - 8} ${y - h}H${cx + 8}L${cx + 12} ${y}Z`, "url(#clay)") + path(`M${cx + 3} ${y}L${cx + 2} ${y - h}H${cx + 8}L${cx + 12} ${y}Z`, "#0A1236", ` opacity=".25"`);
  for (const k of [0.2, 0.42, 0.64]) {
    const yy = y - h * k;
    out += rect(cx - 11, yy, 22, 5, "#2E8C93");
    for (let i = -9; i <= 7; i += 5.4) out += path(`M${r(cx + i)} ${r(yy + 2.5)}l2.2 -2.2 2.2 2.2 -2.2 2.2Z`, "#EAF7F3");
  }
  out += rect(cx - 13, y - h - 6, 26, 7, "#B8734A") + rect(cx - 9, y - h - 24, 18, 18, "#8A4A35");
  for (const i of [-7, 2]) out += path(arch(cx + i, y - h - 8, 5, 13), "url(#lit)");
  out += circle(cx, y - h - 14, 22, "url(#glow)") + path(dome(cx, y - h - 24, 11, 17), "url(#tile)") + cap(cx - 11, y - h - 25, 22, 3) + line(`M${cx} ${y - h - 41}v-9`, "#F6B85A", 1.6) + circle(cx, y - h - 51, 2.2, "#FFE2A8");
  return out;
};

const spruce = (x, y, h, deep, light) => {
  let out = rect(x - 2, y - 8, 4, 10, "#5B3A28");
  const tiers = 5;
  for (let t = 0; t < tiers; t++) {
    const top = y - h + (h * 0.72 * t) / tiers, bottom = top + h * 0.34, half = h * (0.1 + 0.05 * t);
    let d = `M${r(x)} ${r(top)}L${r(x + half)} ${r(bottom)}`;
    for (let i = 3; i >= -4; i--) d += `L${r(x + (half * i) / 4)} ${r(bottom - (i % 2 ? rnd(4, 7) : 0))}`;
    out += path(d + "Z", t % 2 ? deep : light);
    out += line(`M${r(x - half * 0.75)} ${r(bottom - 5)}Q${r(x - half * 0.3)} ${r(bottom - h * 0.13)} ${r(x)} ${r(top + 3)}Q${r(x + half * 0.25)} ${r(bottom - h * 0.15)} ${r(x + half * 0.55)} ${r(bottom - 9)}`, "#EEF4FF", 2.2, ` opacity=".85"`);
  }
  return out;
};

const lamp = (x, y) => circle(x, y - 40, 26, "url(#glow)") + line(`M${x} ${y}V${y - 36}`, "#141A38", 2.6) + path(`M${x - 5} ${y - 36}L${x - 7} ${y - 46}H${x + 7}L${x + 5} ${y - 36}Z`, "url(#lit)") + path(`M${x - 9} ${y - 46}L${x} ${y - 53}L${x + 9} ${y - 46}Z`, "#141A38") + cap(x - 7, y - 50, 14, 2);

// ───────────── the town inside the glass (600 × 600, the circle of the globe) ─────────────
{
  let body = `<defs>${linear("sky", [[0, "#0B1440"], [0.45, "#1C2F6E"], [0.72, "#4A4F92"], [0.86, "#B8789A"], [1, "#E7A77A"]])}${linear("snow", [[0, "#FFFFFF"], [1, "#C9D6F2"]])}${linear("clay", [[0, "#D99A68"], [1, "#B26A4C"]])}${linear("tile", [[0, "#57B9B8"], [1, "#17616F"]], 0.7, 1)}${linear("tile2", [[0, "#6AA0E0"], [1, "#234A94"]], 0.7, 1)}${linear("lit", [[0, "#FFF0BF"], [1, "#F4A23C"]])}${radial("glow", [[0, "#FFC465", 0.55], [1, "#FFC465", 0]])}${radial("moon", [[0, "#FFF6DA", 0.9], [0.2, "#FFF0C8", 0.35], [1, "#FFF0C8", 0]])}<clipPath id="ball"><circle cx="300" cy="300" r="300"/></clipPath></defs><g clip-path="url(#ball)">`;
  body += rect(0, 0, 600, 600, "url(#sky)");
  for (let i = 0; i < 90; i++) body += circle(rnd(20, 580), rnd(16, 300), rnd(0.5, 1.7), "#FFF6E0", ` opacity="${r(rnd(0.3, 0.95))}"`);
  for (let i = 0; i < 9; i++) { const x = rnd(60, 540), y = rnd(50, 210), s = rnd(3, 6); body += path(`M${r(x)} ${r(y - s)}Q${r(x)} ${r(y)} ${r(x + s)} ${r(y)}Q${r(x)} ${r(y)} ${r(x)} ${r(y + s)}Q${r(x)} ${r(y)} ${r(x - s)} ${r(y)}Q${r(x)} ${r(y)} ${r(x)} ${r(y - s)}Z`, "#FFF1C9"); }
  body += circle(438, 128, 82, "url(#moon)") + path("M452 98a34 34 0 1 0 14 56a28 28 0 1 1-14-56Z", "#FFF0C4");
  // the town is drawn a little larger than the sky, so it fills the lower half of the glass
  body += `<g transform="translate(-36 -76) scale(1.12)">`;
  // far hills and a far skyline of domes and arcades
  body += path("M0 372Q90 318 190 358T390 336T600 352V600H0Z", "#3B4788") + path("M0 372Q90 318 190 358T390 336T600 352", "none", ` stroke="#AEB9E8" stroke-width="3" opacity=".5"`);
  let far = "";
  for (let x = 24; x < 580; x += rnd(30, 52)) {
    const w = rnd(24, 42), h = rnd(26, 62);
    far += rect(x, 404 - h, w, h, "#27336B");
    if (rnd() > 0.45) far += path(dome(x + w / 2, 404 - h, w * 0.34, w * 0.52), "#2F3E7C") + line(`M${r(x + w / 2)} ${r(404 - h - w * 0.52)}v-8`, "#8C93C4", 1);
    far += line(`M${r(x)} ${r(404 - h)}h${r(w)}`, "#C4CCF0", 2.6);
    for (let i = 0; i < 2; i++) far += path(arch(x + 5 + i * (w / 2), 404 - h * 0.3, 5, 9), "#FFC56B", ` opacity="${r(rnd(0.55, 0.95))}"`);
  }
  body += far + path("M0 402Q150 380 300 398T600 392V600H0Z", "url(#snow)", ` opacity=".75"`);
  // the middle row
  body += minaret(104, 440, 170) + house(128, 448, 82, 68, "#C9855C", 2) + domed(300, 456, 150, 100, 56, "url(#tile)") + house(390, 448, 78, 86, "#A9604F", 2) + minaret(504, 438, 142);
  body += house(40, 470, 72, 52, "#9A5A52", 2) + house(466, 468, 92, 58, "#C9855C", 2);
  body += domed(190, 484, 66, 46, 26, "url(#tile2)") + domed(420, 488, 62, 44, 25, "url(#tile)");
  // drifts, path to the portal, trees, lamps, a snowman
  body += path("M0 462Q70 448 150 478T300 466T450 484T600 456V600H0Z", "url(#snow)");
  body += path("M286 466C300 494 252 510 262 532S336 560 306 600H372C396 560 326 544 312 526S336 488 318 466Z", "#AFC0EA", ` opacity=".75"`);
  for (const [x, y] of [[292, 486], [280, 504], [272, 522], [296, 544], [322, 562], [332, 586]]) body += `<ellipse cx="${x}" cy="${y}" rx="5" ry="2.4" fill="#8FA2D6"/>`;
  body += spruce(72, 522, 96, "#163A55", "#1F5068") + spruce(112, 508, 62, "#1F5068", "#2A6478") + spruce(524, 520, 104, "#163A55", "#1F5068") + spruce(486, 506, 66, "#1F5068", "#2A6478") + spruce(232, 500, 40, "#163A55", "#2A6478") + spruce(372, 504, 46, "#163A55", "#2A6478");
  body += lamp(216, 530) + lamp(392, 534);
  body += circle(160, 530, 15, "url(#snow)") + circle(160, 508, 10, "url(#snow)") + circle(156, 506, 1.6, "#1B1430") + circle(164, 506, 1.6, "#1B1430") + path("M160 510l11 3-11 2Z", "#F28C38") + path("M149 516q11 6 22 0l1 4q-12 7-24 0Z", "#C2453D") + rect(152, 492, 16, 8, "#1B1430") + rect(148, 498, 24, 3, "#1B1430");
  body += path("M0 540Q90 512 200 548T420 550T600 530V600H0Z", "#FFFFFF") + path("M0 566Q120 546 260 576T600 556V600H0Z", "#D8E2F8");
  for (let i = 0; i < 130; i++) body += circle(rnd(0, 600), rnd(470, 596), rnd(0.7, 2), rnd() > 0.5 ? "#9FB2E2" : "#FFFFFF", ` opacity=".8"`);
  body += "</g></g>";
  svg("town.svg", 600, 600, body);
}

// ───────────── the glass over the town: rim shade, reflections ─────────────
{
  let body = `<defs>${radial("rim", [[0, "#FFFFFF", 0], [0.78, "#BFD4FF", 0], [0.93, "#BFD4FF", 0.2], [0.985, "#F2F7FF", 0.62], [1, "#8FA9E0", 0.35]])}${linear("shine", [[0, "#FFFFFF", 0.85], [1, "#FFFFFF", 0]])}</defs>`;
  body += circle(300, 300, 300, "url(#rim)");
  body += path("M62 262C74 150 156 68 262 52C190 92 132 146 112 232C102 276 98 322 86 344C70 326 60 298 62 262Z", "url(#shine)", ` opacity=".55"`);
  body += `<ellipse cx="196" cy="92" rx="30" ry="12" transform="rotate(-30 196 92)" fill="#FFFFFF" opacity=".75"/>` + circle(152, 130, 7, "#FFFFFF", ` opacity=".8"`);
  body += line("M540 330C528 434 454 522 352 550", "#FFFFFF", 7, ` opacity=".4"`) + line("M566 268C568 286 568 300 566 314", "#FFFFFF", 5, ` opacity=".5"`);
  body += circle(300, 300, 298.5, "none", ` stroke="#E6EEFF" stroke-width="2.4" opacity=".75"`);
  svg("glass.svg", 600, 600, body);
}

// ───────────── walnut base with brass collar (600 × 230, stretched to the plate) ─────────────
{
  let body = `<defs>${linear("wood", [[0, "#3A1F14"], [0.14, "#7A472B"], [0.45, "#9A6038"], [0.72, "#6B3B23"], [1, "#2A150D"]], 1, 0)}${linear("brass", [[0, "#7A5520"], [0.22, "#F4D690"], [0.4, "#B98A3A"], [0.62, "#FFE7AE"], [0.82, "#A97B30"], [1, "#6A481A"]], 1, 0)}${linear("shade", [[0, "#FFFFFF", 0.18], [0.3, "#FFFFFF", 0], [1, "#000000", 0.35]])}</defs>`;
  const shape = "M62 24H538Q548 48 566 58Q548 70 556 84C576 116 586 150 590 178Q598 184 596 196Q590 222 566 224H34Q10 222 4 196Q2 184 10 178C14 150 24 116 44 84Q52 70 34 58Q52 48 62 24Z";
  body += path(shape, "url(#wood)") + `<clipPath id="c"><path d="${shape}"/></clipPath><g clip-path="url(#c)">`;
  for (let i = 0; i < 90; i++) {
    const y = rnd(26, 222), x = rnd(-60, 560), w = rnd(70, 240);
    body += line(`M${r(x)} ${r(y)}q${r(w * 0.3)} ${r(rnd(-5, 5))} ${r(w * 0.55)} 0t${r(w * 0.45)} ${r(rnd(-2, 2))}`, rnd() > 0.45 ? "#2B130A" : "#D39566", r(rnd(0.6, 1.8)), ` opacity="${r(rnd(0.18, 0.5))}"`);
  }
  body += "</g>" + path(shape, "url(#shade)");
  for (const y of [58, 84, 178]) body += line(`M${y === 178 ? 10 : y === 84 ? 46 : 36} ${y}H${y === 178 ? 590 : y === 84 ? 554 : 564}`, "#1D0D07", 3, ` opacity=".65"`) + line(`M${y === 178 ? 14 : y === 84 ? 50 : 40} ${y + 3}H${y === 178 ? 586 : y === 84 ? 550 : 560}`, "#E7AE7A", 1.4, ` opacity=".5"`);
  body += rect(78, 4, 444, 26, "url(#brass)", ` rx="10"`) + line("M86 10H514", "#FFF2CC", 1.6, ` opacity=".8"`) + line("M86 24H514", "#5A3C12", 2, ` opacity=".6"`);
  for (let x = 98; x < 512; x += 18) body += circle(x, 17, 2.6, "#7A5520") + circle(x - 0.7, 16.2, 1.2, "#FFE7AE");
  svg("base.svg", 600, 230, body, ` preserveAspectRatio="none"`);
}

// ───────────── snow tiles, warm bokeh, paper grain ─────────────
for (const [name, size, count, min, max] of [["snow-a.svg", 240, 46, 0.8, 2.2], ["snow-b.svg", 320, 22, 2, 4.6]]) {
  let body = "";
  for (let i = 0; i < count; i++) body += circle(rnd(5, size - 5), rnd(5, size - 5), rnd(min, max), "#FFFFFF", ` opacity="${r(rnd(0.55, 1))}"`);
  svg(name, size, size, body);
}
{
  let body = `<defs>${radial("a", [[0, "#FFD58A", 0.6], [0.7, "#F6B85A", 0.28], [1, "#F6B85A", 0]])}${radial("b", [[0, "#9FB7FF", 0.34], [1, "#9FB7FF", 0]])}</defs>`;
  for (let i = 0; i < 34; i++) {
    const side = rnd() > 0.5 ? rnd(0, 110) : rnd(290, 400);
    const [x, y, size, fill] = [i < 24 ? side : rnd(0, 400), rnd(20, 640), rnd(6, 30), rnd() > 0.3 ? "url(#a)" : "url(#b)"];
    // wrap circles over the side edges so the tile repeats without a seam on wide screens
    for (const dx of [-400, 0, 400]) if (x + dx + size > 0 && x + dx - size < 400) body += circle(x + dx, y, size, fill);
  }
  // a string of little lights across the top
  body += line("M-10 18Q90 64 200 30T410 24", "#5A5F8C", 1.4);
  for (const [x, y] of [[22, 34], [62, 44], [104, 44], [148, 37], [262, 17], [306, 18], [348, 25], [386, 25]]) body += circle(x, y + 7, 13, "url(#a)") + `<ellipse cx="${x}" cy="${y + 7}" rx="3.4" ry="5" fill="#FFE0A0"/>` + rect(x - 2, y, 4, 4, "#5A5F8C");
  svg("bokeh.svg", 400, 660, body);
}
{
  let body = "";
  for (let i = 0; i < 190; i++) body += circle(rnd(0, 160), rnd(0, 160), rnd(0.35, 0.9), rnd() > 0.5 ? "#8C7F68" : "#FFFFFF", ` opacity="${r(rnd(0.18, 0.45))}"`);
  svg("grain.svg", 160, 160, body);
}

// ───────────── snow bank between the night hero and the white page (780 × 110, repeats) ─────────────
{
  let body = path("M0 56Q60 20 140 44T300 38T470 52T620 30T780 56V110H0Z", "#C3CEEC") + path("M0 72Q90 44 180 66T360 62T540 74T680 56T780 72V110H0Z", "#E4E9F8") + path("M0 92Q110 70 240 88T480 86T780 92V110H0Z", "#F6F3EC");
  for (let i = 0; i < 46; i++) body += circle(rnd(0, 780), rnd(58, 96), rnd(0.8, 1.8), "#FFFFFF");
  svg("drift.svg", 780, 110, body);
}

// ───────────── rooftops for the footer (600 × 130, repeats) ─────────────
{
  let body = `<defs>${linear("snow", [[0, "#FFFFFF"], [1, "#C9D6F2"]])}${linear("lit", [[0, "#FFF0BF"], [1, "#F4A23C"]])}</defs>`;
  for (let x = 4; x < 580; ) {
    const w = rnd(44, 74), h = rnd(34, 70), y = 130 - h, kind = rnd();
    const width = Math.min(w, 596 - x);
    body += rect(x, y, width, h, "#1B2A5E");
    if (kind > 0.55) body += path(dome(x + width / 2, y, width * 0.32, width * 0.52), "#24397A") + line(`M${r(x + width / 2)} ${r(y - width * 0.52)}v-12`, "#C99B4A", 1.6) + path(dome(x + width / 2, y - width * 0.3, width * 0.13, width * 0.22), "url(#snow)");
    body += cap(x, y, width, 5);
    for (let i = 0; i < 2; i++) body += path(arch(x + 9 + i * (width / 2), 118, 9, 17), "url(#lit)");
    x += width + 2;
  }
  body += path("M0 122Q150 112 300 122T600 122V130H0Z", "#F6F3EC");
  svg("rooftops.svg", 600, 130, body);
}

// ───────────── marks: a small globe and a divider of three arches ─────────────
{
  const globe = `<circle cx="50" cy="42" r="32" fill="none" stroke="#000" stroke-width="3.4"/><path d="M30 34q3-12 14-17" fill="none" stroke="#000" stroke-width="3" stroke-linecap="round"/><path d="M32 62V50h9v-7q9-14 18 0v7h9v12Z"/><path d="M28 71h44l8 18H20Z"/><circle cx="34" cy="44" r="2.4"/><circle cx="67" cy="33" r="3"/><circle cx="58" cy="22" r="2"/>`;
  svg("mark.svg", 100, 100, globe);
  let body = line("M4 30H92M208 30H296", "#C99B4A", 1.4);
  for (const [x, w, h] of [[112, 20, 26], [137, 26, 36], [168, 20, 26]]) body += path(arch(x, 36, w, h), "none", ` stroke="#C99B4A" stroke-width="1.8"`) + path(arch(x + 5, 36, w - 10, h - 9), "#F6B85A");
  body += line("M106 36H194", "#C99B4A", 1.8);
  for (const x of [8, 98, 202, 292]) body += circle(x, 30, 2.6, "#C99B4A");
  svg("divider.svg", 300, 40, body);
}

let total = 0;
for (const file of readdirSync(OUT)) total += statSync(OUT + file).size;
console.log(`snowglobe art: ${(total / 1024).toFixed(1)} KB`);
