import type { CSSProperties } from "react";
import { timePhrase } from "@/lib/invitations/content";
import { FourPointStar, Kicker, Names, type HeroView } from "./shared";

// Twinkles in the sky: [left %, top %, size, delay s]. Fixed values, so server and client agree.
const twinkles: readonly [number, number, number, number][] = [
  [13, 21, 13, 0], [85, 17, 10, 1.5], [9, 47, 9, 2.7], [90, 43, 12, 0.7], [17, 70, 10, 3.3], [83, 68, 8, 2.1],
];

/**
 * Cloudlet «Two skies» (spec §10.16), gender reveal. A nursery mobile hangs from the top, a
 * pink-and-blue balloon carries the "?" and the text floats above a bank of pink and blue clouds.
 * The art is original SVG in public/templates/cloudlet, painted as CSS backgrounds
 * (decorative, loaded only here).
 */
export default function CloudletHero({ view }: { view: HeroView }) {
  const { date } = view;
  const time = timePhrase(view.time, view.locale);
  return (
    <div className="cl-stage">
      <div className="cl-mobile" aria-hidden="true" />
      <div className="cl-drift cl-drift--l" data-depth="0.22" aria-hidden="true" />
      <div className="cl-drift cl-drift--r" data-depth="0.12" aria-hidden="true" />
      <div className="cl-content">
        <span className="cl-balloon" aria-hidden="true" />
        <Kicker view={view} />
        {view.title && <p className="cl-title" data-scale={view.titleScale}>{view.title}</p>}
        <Names view={view} />
        {date && (
          <p className="cl-date">
            <span className="cl-date-month">{date.monthName}</span>
            <b className="cl-date-day">{date.day}</b>
            <span className="cl-date-year">{date.year}</span>
          </p>
        )}
        {(date || time || view.venue) && (
          <p className="cl-meta">
            {(date || time) && <span className="cl-time">{[date?.weekday, time].filter(Boolean).join(" · ")}</span>}
            {view.venue && <span className="cl-venue">{view.venue}</span>}
          </p>
        )}
      </div>
      <div className="cl-floor" aria-hidden="true">
        <div className="cl-bank" data-depth="-0.06" />
      </div>
      {view.mode === "page" && (
        <div className="cl-twinkles" aria-hidden="true">
          {twinkles.map(([left, top, size, delay], index) => (
            <i key={index} style={{ left: `${left}%`, top: `${top}%`, "--delay": `${delay}s` } as CSSProperties}><FourPointStar size={size} /></i>
          ))}
        </div>
      )}
    </div>
  );
}
