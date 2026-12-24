import type { CSSProperties } from "react";
import { initialsOf } from "@/lib/invitations/initials";

// Night v2: the initials drawn as constellations. Each letter is an original single-stroke
// skeleton on a 4 × 6 grid ("x,y x,y|…", one group per stroke); stars sit on its corners.
const latin: Record<string, string> = {
  A: "0,6 1,3.2 2,0 3,3.2 4,6|1,3.2 3,3.2",
  B: "0,6 0,0 2.6,0 3.6,1.4 2.6,2.8 0,2.8|2.6,2.8 4,4.3 2.8,6 0,6",
  C: "4,1 2.5,0 .8,.8 0,3 .8,5.2 2.5,6 4,5",
  D: "0,0 0,6 2.3,6 4,4 4,2 2.3,0 0,0",
  E: "4,0 0,0 0,3 0,6 4,6|0,3 3,3",
  F: "4,0 0,0 0,3 0,6|0,3 3,3",
  G: "4,1 2.4,0 .7,1 0,3 .8,5.2 2.4,6 4,5 4,3.2 2.3,3.2",
  H: "0,0 0,3 0,6|4,0 4,3 4,6|0,3 4,3",
  I: ".8,0 2,0 3.2,0|2,0 2,3 2,6|.8,6 2,6 3.2,6",
  J: "1.2,0 3.4,0 3.4,4.3 2.4,6 1,5.8 .2,4.4",
  K: "0,0 0,3.4 0,6|4,0 0,3.4|1.4,2.2 4,6",
  L: "0,0 0,3 0,6 2,6 4,6",
  M: "0,6 0,0 2,3.4 4,0 4,6",
  N: "0,6 0,0 4,6 4,0",
  O: "2,0 3.5,1 4,3 3.5,5 2,6 .5,5 0,3 .5,1 2,0",
  P: "0,6 0,3.2 0,0 2.8,0 4,1.6 2.8,3.2 0,3.2",
  Q: "2,0 3.5,1 4,3 3.3,5 2,6 .5,5 0,3 .5,1 2,0|2.4,4.2 4,6",
  R: "0,6 0,3.2 0,0 2.8,0 4,1.6 2.8,3.2 0,3.2|1.8,3.2 4,6",
  S: "3.8,.8 2.2,0 .4,.9 .5,2.3 2,3 3.6,3.8 3.8,5.1 2,6 .2,5.2",
  T: "0,0 2,0 4,0|2,0 2,3 2,6",
  U: "0,0 0,4.2 1,5.8 2,6 3,5.8 4,4.2 4,0",
  V: "0,0 1,3 2,6 3,3 4,0",
  W: "0,0 1,6 2,2.4 3,6 4,0",
  X: "0,0 2,3 4,6|4,0 2,3 0,6",
  Y: "0,0 2,3 4,0|2,3 2,6",
  Z: "0,0 4,0 2,3 0,6 4,6",
};
const cyrillic: Record<string, string> = {
  А: latin.A!, В: latin.B!, Е: latin.E!, Ё: latin.E!, К: latin.K!, М: latin.M!, Н: latin.H!, О: latin.O!,
  Р: latin.P!, С: latin.C!, Т: latin.T!, Х: latin.X!,
  Б: "3.6,0 0,0 0,2.8 0,6 2.6,6 4,4.4 2.6,2.8 0,2.8",
  Г: "4,0 0,0 0,3 0,6",
  Ғ: "4,0 0,0 0,3 0,6|-.6,3 2,3",
  Д: "0,6 0,5 4,5 4,6|.8,5 1.6,0 3.2,0 3.2,5",
  Ж: "0,0 2,3 0,6|4,0 2,3 4,6|2,0 2,3 2,6",
  З: ".3,.8 2,0 3.6,1.3 2,2.9 3.9,4.5 2.2,6 .2,5.2",
  И: "0,0 0,6 4,0 4,6",
  Й: "0,1.4 0,6 4,1.4 4,6|1,0 2,.6 3,0",
  Қ: "0,0 0,3.4 0,6|3.4,0 0,3.4|1.3,2.2 3.4,6 4.2,6 4.2,6.8",
  Л: "0,6 .8,5 2,0 4,0 4,6",
  П: "0,6 0,0 4,0 4,6",
  У: "0,0 2,3.6|4,0 2,3.6 .8,6",
  Ў: "0,1.4 2,4|4,1.4 2,4 1,6|1,0 2,.6 3,0",
  Ф: "2,0 2,6|2,1 .4,1.6 0,2.8 .8,4 2,4.2 3.2,4 4,2.8 3.6,1.6 2,1",
  Ҳ: "0,0 2,3 4,6 4,6.8|3.6,0 2,3 0,6",
  Ц: "0,0 0,5.4 3.4,5.4 3.4,0|3.4,5.4 4.2,5.4 4.2,6.6",
  Ч: "0,0 0,2 1.2,3.2 4,3|4,0 4,3 4,6",
  Ш: "0,0 0,6 2,6 4,6 4,0|2,0 2,6",
  Щ: "0,0 0,5.4 1.8,5.4 3.6,5.4 3.6,0|1.8,0 1.8,5.4|3.6,5.4 4.3,5.4 4.3,6.6",
  Э: ".2,1 1.8,0 3.4,1 4,3 3.4,5 1.8,6 .2,5|1.4,3 4,3",
  Ю: "0,0 0,3 0,6|0,3 1.5,3 2,.6 3.2,0 4.4,1 4.6,3 4.4,5 3.2,6 2,5.4 1.5,3",
  Я: "4,6 4,3.2 4,0 1.4,0 .2,1.6 1.4,3.2 4,3.2|2.4,3.2 .2,6",
};
/** A letter without a skeleton (or no name at all) becomes an eight-pointed star figure. */
const fallback = "2,0 2.6,2.2 4,3 2.6,3.8 2,6 1.4,3.8 0,3 1.4,2.2 2,0";

const skeleton = (letter: string) => cyrillic[letter] ?? latin[letter.normalize("NFD")[0]!] ?? fallback;

type Point = [number, number];
const UNIT = 13;
// Fixed jitter so server and client draw the same, slightly hand-placed chart.
const jitter = (x: number, y: number, axis: number) => Math.sin(x * 12.9 + y * 78.2 + axis * 37.7) * 1.3;
const round = (n: number) => Math.round(n * 10) / 10;
const sparkle = (x: number, y: number, s: number) => `M${x} ${round(y - s)}Q${x} ${y} ${round(x + s)} ${y}Q${x} ${y} ${x} ${round(y + s)}Q${x} ${y} ${round(x - s)} ${y}Q${x} ${y} ${x} ${round(y - s)}Z`;

function Letter({ letter, offset, order }: { letter: string; offset: number; order: number }) {
  const strokes = skeleton(letter).split("|").map((stroke) => stroke.split(" ").map((pair) => {
    const [x, y] = pair.split(",").map(Number) as Point;
    return [round(offset + x * UNIT + jitter(x, y, 0)), round(10 + y * UNIT + jitter(x, y, 1))] as Point;
  }));
  const segments = strokes.flatMap((stroke) => stroke.slice(1).map((to, i) => [stroke[i]!, to] as const));
  const stars = [...new Map(strokes.flat().map((point) => [point.join(" "), point])).values()];
  return (
    <g>
      {segments.map(([[x1, y1], [x2, y2]], i) => (
        <path key={i} className="ni-link" d={`M${x1} ${y1}L${x2} ${y2}`} pathLength={1} style={{ "--k": order + i } as CSSProperties} />
      ))}
      {stars.map(([x, y], i) => (
        <g key={i} className="ni-star" style={{ "--k": order + i } as CSSProperties}>
          <circle cx={x} cy={y} r={i % 3 === 0 ? 7 : 4.6} className="ni-star-glow" />
          {i % 3 === 0 ? <path d={sparkle(x, y, 6.5)} /> : <circle cx={x} cy={y} r={i % 3 === 1 ? 2.3 : 1.8} />}
        </g>
      ))}
    </g>
  );
}

/** Up to two initials of `name` as constellations, joined by a small star. Decorative: the name is in the text. */
export default function Constellation({ name, className = "" }: { name: string; className?: string }) {
  const letters = initialsOf(name);
  if (letters.length === 0) letters.push("✦");
  const letterWidth = 4 * UNIT;
  const gap = 44;
  const width = letters.length * letterWidth + (letters.length - 1) * gap + 20;
  return (
    <svg className={`ni-initials ${className}`} viewBox={`0 0 ${width} 104`} aria-hidden="true" focusable="false">
      {letters.map((letter, i) => <Letter key={i} letter={letter} offset={10 + i * (letterWidth + gap)} order={i * 10} />)}
      {letters.length > 1 && (
        <g className="ni-star" style={{ "--k": 9 } as CSSProperties}>
          <path d={sparkle(width / 2, 49, 8)} />
          <path className="ni-thread" d={`M${width / 2 - 13} 49h-4M${width / 2 + 13} 49h4M${width / 2} 66v5M${width / 2} 27v5`} />
        </g>
      )}
    </svg>
  );
}
