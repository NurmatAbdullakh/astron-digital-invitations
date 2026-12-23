import type { CSSProperties } from "react";
import { timePhrase } from "@/lib/invitations/content";
import { joinParts, Kicker, Names, type HeroView } from "./shared";

type Bit = { kind: "dot" | "tri" | "bar" | "wave"; x: number; y: number; color: 1 | 2 | 3 | 4; rotate: number; size: number };

// 14 shapes around the edges, away from the text (positions in % of the hero).
const bits: readonly Bit[] = [
  { kind: "dot", x: 6, y: 7, color: 1, rotate: 0, size: 14 },
  { kind: "bar", x: 22, y: 4, color: 2, rotate: 25, size: 22 },
  { kind: "tri", x: 74, y: 5, color: 3, rotate: -12, size: 16 },
  { kind: "wave", x: 86, y: 13, color: 4, rotate: -8, size: 30 },
  { kind: "dot", x: 93, y: 31, color: 2, rotate: 0, size: 12 },
  { kind: "bar", x: 4, y: 27, color: 4, rotate: -25, size: 22 },
  { kind: "tri", x: 3, y: 52, color: 1, rotate: 18, size: 16 },
  { kind: "dot", x: 95, y: 56, color: 3, rotate: 0, size: 16 },
  { kind: "bar", x: 92, y: 76, color: 1, rotate: 25, size: 22 },
  { kind: "wave", x: 5, y: 80, color: 2, rotate: 6, size: 30 },
  { kind: "dot", x: 18, y: 93, color: 4, rotate: 0, size: 12 },
  { kind: "tri", x: 46, y: 95, color: 2, rotate: -20, size: 16 },
  { kind: "bar", x: 70, y: 92, color: 3, rotate: -25, size: 22 },
  { kind: "dot", x: 84, y: 95, color: 1, rotate: 0, size: 14 },
];

/** 12-point starburst, radii 48 / 38, centred in a 100 × 100 box. */
const starburst = Array.from({ length: 24 }, (_, index) => {
  const angle = (Math.PI / 12) * index - Math.PI / 2;
  const radius = index % 2 === 0 ? 48 : 38;
  return `${(50 + radius * Math.cos(angle)).toFixed(2)},${(50 + radius * Math.sin(angle)).toFixed(2)}`;
}).join(" ");

function Badge({ age }: { age: number | null }) {
  return (
    <span className={`co-badge ${age === null ? "co-badge--plain" : ""}`} aria-hidden="true">
      <svg viewBox="0 0 100 100" focusable="false"><polygon points={starburst} fill="#FFB020" stroke="var(--t-ink)" strokeWidth="2" strokeLinejoin="round" /></svg>
      {age === null
        ? <svg className="co-badge-star" viewBox="0 0 24 24" focusable="false"><path d="M12 0L14 10 24 12 14 14 12 24 10 14 0 12 10 10Z" fill="var(--t-ink)" /></svg>
        : <b data-digits={String(age).length}>{age}</b>}
    </span>
  );
}

/** Confetti: a tilted sticker card with a hard shadow on butter yellow, confetti shapes and an age badge (spec §4.6). */
export default function ConfettiHero({ view }: { view: HeroView }) {
  const { date } = view;
  const chips = [
    { key: "date", value: date?.full ?? "", color: "#FFB020" },
    { key: "when", value: joinParts([date?.weekday ?? "", timePhrase(view.time, view.locale)]), color: "#5BA3FF" },
    { key: "venue", value: view.venue, color: "#14A38B" },
  ].filter((chip) => chip.value);
  return (
    <div className="co-layout">
      <div className="co-bits" aria-hidden="true">
        {bits.map((bit, index) => (
          <i key={index} className={`co-bit co-bit--${bit.kind}`}
            style={{ left: `${bit.x}%`, top: `${bit.y}%`, "--c": `var(--t-deco-${bit.color})`, "--r": `${bit.rotate}deg`, "--s": bit.size, "--k": index } as CSSProperties}>
            {bit.kind === "wave" && <svg viewBox="0 0 30 12" focusable="false"><path d="M0 6Q5 0 10 6T20 6T30 6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>}
          </i>
        ))}
      </div>
      <div className="co-card">
        <Badge age={view.age} />
        <Kicker view={view} className="co-kicker" />
        <Names view={view} />
        {view.title && <p className="co-title">{view.title}</p>}
      </div>
      {chips.length > 0 && (
        <ul className="co-chips">
          {chips.map((chip) => <li key={chip.key} style={{ "--c": chip.color } as CSSProperties}>{chip.value}</li>)}
        </ul>
      )}
    </div>
  );
}
