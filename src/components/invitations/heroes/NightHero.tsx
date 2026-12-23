import { useId } from "react";
import { FourPointStar, joinParts, Kicker, Names, type HeroView } from "./shared";
import { timePhrase } from "@/lib/invitations/content";

function Crescent() {
  const mask = `ni-moon-${useId().replace(/:/g, "")}`;
  return (
    <svg className="ni-moon" viewBox="0 0 44 44" aria-hidden="true" focusable="false">
      <defs>
        <mask id={mask}>
          <rect width="44" height="44" fill="#fff" />
          <circle cx="34" cy="16" r="17" fill="#000" />
        </mask>
      </defs>
      <circle cx="22" cy="22" r="20" fill="currentColor" mask={`url(#${mask})`} />
    </svg>
  );
}

/** Five stars joined by fine lines (desktop only). */
function Constellation({ className, points }: { className: string; points: readonly [number, number][] }) {
  return (
    <svg className={`ni-constellation ${className}`} viewBox="0 0 160 120" aria-hidden="true" focusable="false">
      <polyline points={points.map((point) => point.join(",")).join(" ")} fill="none" stroke="currentColor" strokeWidth=".5" opacity=".4" />
      {points.map(([x, y], index) => <circle key={index} cx={x} cy={y} r={index === 2 ? 2.2 : 1.5} fill="currentColor" />)}
    </svg>
  );
}

/** Starry Night: full-bleed midnight sky, CSS star field, gold crescent, centred gold names (spec §4.4). */
export default function NightHero({ view }: { view: HeroView }) {
  const { date } = view;
  const meta = joinParts([date?.weekday ?? "", timePhrase(view.time, view.locale)]);
  return (
    <div className="ni-layout">
      <Constellation className="ni-constellation--a" points={[[8, 30], [44, 12], [78, 40], [118, 22], [150, 64]]} />
      <Constellation className="ni-constellation--b" points={[[10, 96], [40, 70], [84, 84], [112, 50], [152, 70]]} />
      <Crescent />
      <Kicker view={view} />
      <Names view={view} />
      <p className="ni-rule" aria-hidden="true"><i /><FourPointStar size={12} /><i /></p>
      {view.title && <p className="ni-title">{view.title}</p>}
      {date && <p className="ni-date">{date.full}</p>}
      {meta && <p className="ni-meta">{meta}</p>}
      {view.venue && <p className="ni-venue">{view.venue}</p>}
    </div>
  );
}
