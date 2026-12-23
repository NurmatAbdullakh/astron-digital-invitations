import { Kicker, Names, type HeroView } from "./shared";

// Alternating almond leaves along the stem: [x, y, rotation].
const leaves: readonly [number, number, number][] = [
  [47, 372, -38], [41, 326, -142], [47, 280, -38], [43, 232, -142], [40, 186, -38], [36, 138, -142], [40, 92, -38],
];

/** One climbing branch, drawn as line art (original geometry). The right one is mirrored in CSS. */
function Branch({ side }: { side: "left" | "right" }) {
  return (
    <svg className={`bo-branch bo-branch--${side}`} viewBox="0 0 80 420" aria-hidden="true" focusable="false">
      <path className="bo-stem" pathLength={1} d="M50 420C30 360 56 312 46 262S34 190 40 140 44 60 40 40" />
      {leaves.map(([x, y, rotate], index) => (
        <path key={index} className="bo-leaf" style={{ animationDelay: `${900 + index * 60}ms` }}
          transform={`translate(${x} ${y}) rotate(${rotate})`} d="M0 0C6 -9 18 -9 24 0C18 9 6 9 0 0Z" />
      ))}
      <circle className="bo-bud" cx="40" cy="36" r="2.4" />
    </svg>
  );
}

/** Botanical: a centred arched window with line-drawn branches climbing its sides (spec §4.1). */
export default function BotanicalHero({ view }: { view: HeroView }) {
  const { date } = view;
  return (
    <div className="bo-stage">
      <div className="bo-arch">
        <Branch side="left" />
        <Branch side="right" />
        <div className="bo-arch-inner">
          <Kicker view={view} />
          <Names view={view} />
          {view.title && <p className="bo-title">{view.title}</p>}
          {date && (
            <p className="bo-date">
              <span className="bo-date-side">{date.weekday}</span>
              <span className="bo-date-main"><b>{date.day}</b><small>{date.monthName}</small></span>
              <span className="bo-date-side">{date.year}</span>
            </p>
          )}
          {view.venue && <p className="bo-venue">{view.venue}</p>}
        </div>
      </div>
    </div>
  );
}
