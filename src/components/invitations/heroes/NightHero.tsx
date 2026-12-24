import { timePhrase } from "@/lib/invitations/content";
import Constellation from "./constellation";
import { Kicker, Names, type HeroView } from "./shared";

/**
 * Night v2 "Lantern sky" (spec §10.9): a gold-leaf crescent in an engraved sky, hanging lanterns,
 * the hosts' initials drawn as constellations and a garden horizon. The art is original SVG in
 * public/templates/night, painted as CSS backgrounds (decorative, loaded only here).
 */
export default function NightHero({ view }: { view: HeroView }) {
  const { date } = view;
  const time = timePhrase(view.time, view.locale);
  return (
    <div className="ni-stage">
      <div className="ni-sky" data-depth="0.2" aria-hidden="true" />
      <div className="ni-lanterns" data-depth="0.08" aria-hidden="true">
        {[1, 2, 3, 4, 5, 6].map((n) => <i key={n} className={`ni-lantern ni-lantern--${n}`}><b /></i>)}
      </div>
      <div className="ni-content">
        <div className="ni-moon" aria-hidden="true" />
        <Constellation name={view.hosts || view.title} />
        <Kicker view={view} />
        <Names view={view} />
        {view.title && <p className="ni-title">{view.title}</p>}
        {date && (
          <p className="ni-date">
            <span className="ni-date-side">{date.weekday}</span>
            <span className="ni-date-main"><b>{date.day}</b><small>{date.monthName}</small></span>
            <span className="ni-date-side">{date.year}</span>
          </p>
        )}
        {(time || view.venue) && (
          <p className="ni-meta">
            {time && <span className="ni-time">{time}</span>}
            {view.venue && <span className="ni-venue">{view.venue}</span>}
          </p>
        )}
      </div>
      <div className="ni-horizon" aria-hidden="true" />
    </div>
  );
}
