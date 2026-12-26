import { timePhrase } from "@/lib/invitations/content";
import { FourPointStar, Kicker, Names, type HeroView } from "./shared";

// Twinkles: [left %, top %, size, delay s]. Fixed values, so server and client agree.
const twinkles: readonly [number, number, number, number][] = [
  [9, 22, 12, 0], [88, 27, 10, 1.3], [78, 7, 8, 2.4], [16, 46, 8, 0.7], [91, 55, 9, 3.1], [33, 4, 7, 1.9],
];

/**
 * Lullaby «Night nursery» (spec §10.16), the gender reveal. A stork crosses a crescent moon with a
 * blush-and-sky bundle, stars hang from the top and a cradle rocks on the clouds below.
 * Original SVG in public/templates/lullaby, painted as CSS backgrounds (decorative).
 */
export default function LullabyHero({ view }: { view: HeroView }) {
  const { date } = view;
  const time = timePhrase(view.time, view.locale);
  return (
    <div className="lu-stage">
      <div className="lu-mobile" data-depth="0.12" aria-hidden="true" />
      <div className="lu-sky" aria-hidden="true">
        <div className="lu-moon" data-depth="0.2" />
        <div className="lu-stork" data-depth="0.05" />
      </div>
      <div className="lu-content">
        <Kicker view={view} />
        <Names view={view} />
        {view.title && <p className="lu-title" data-scale={view.titleScale}>{view.title}</p>}
        {date && (
          <p className="lu-date">
            <span>{date.weekday}</span>
            <span className="lu-date-day"><b>{date.day}</b><small>{date.monthName}</small></span>
            <span>{date.year}</span>
          </p>
        )}
        {(time || view.venue) && (
          <p className="lu-meta">
            {time && <span className="lu-time">{time}</span>}
            {view.venue && <span className="lu-venue">{view.venue}</span>}
          </p>
        )}
      </div>
      <div className="lu-ground" aria-hidden="true">
        <div className="lu-clouds" />
        <div className="lu-cradle" />
      </div>
      <div className="lu-twinkles" aria-hidden="true">
        {twinkles.map(([left, top, size, delay], index) => (
          <i key={index} style={{ left: `${left}%`, top: `${top}%`, animationDelay: `${delay}s` }}><FourPointStar size={size} /></i>
        ))}
      </div>
    </div>
  );
}
