import type { CSSProperties } from "react";
import { timePhrase } from "@/lib/invitations/content";
import { FourPointStar, Kicker, Names, type HeroView } from "./shared";

// Glints on the gold and pearls: [left %, top %, size, delay s]. Fixed values, so server and client agree.
const glints: readonly [number, number, number, number][] = [
  [27, 14, 12, 0], [72, 12, 9, 1.4], [13, 34, 8, 2.6], [87, 41, 11, 0.8], [18, 79, 10, 3.2], [81, 76, 8, 2],
];

/**
 * Nikoh «Ivory lace» (spec §10.14). A bridal lace edging hangs from the top, two gold rings
 * sit above the names, jasmine trails climb the sides and a white peony garland lies below.
 * The art is original SVG in public/templates/nikoh, painted as CSS backgrounds
 * (decorative, loaded only here).
 */
export default function NikohHero({ view }: { view: HeroView }) {
  const { date } = view;
  const time = timePhrase(view.time, view.locale);
  return (
    <div className="nk-stage">
      <div className="nk-lace" aria-hidden="true" />
      <div className="nk-trail nk-trail--l" data-depth="0.1" aria-hidden="true" />
      <div className="nk-trail nk-trail--r" data-depth="0.16" aria-hidden="true" />
      <div className="nk-content">
        <span className="nk-rings" aria-hidden="true" />
        <Kicker view={view} />
        <Names view={view} />
        {view.title && <p className="nk-title">{view.title}</p>}
        {date && (
          <p className="nk-date">
            <span className="nk-date-month">{date.monthName}</span>
            <span className="nk-date-day"><b>{date.day}</b></span>
            <span className="nk-date-week">{date.weekday} · {date.year}</span>
          </p>
        )}
        {(time || view.venue) && (
          <p className="nk-meta">
            {time && <span className="nk-time">{time}</span>}
            {view.venue && <span className="nk-venue">{view.venue}</span>}
          </p>
        )}
      </div>
      <div className="nk-flowers" aria-hidden="true">
        <div className="nk-corner nk-corner--l" />
        <div className="nk-corner nk-corner--r" />
        <div className="nk-garland" data-depth="-0.07" />
      </div>
      {view.mode === "page" && (
        <div className="nk-glints" aria-hidden="true">
          {glints.map(([left, top, size, delay], index) => (
            <i key={index} style={{ left: `${left}%`, top: `${top}%`, "--delay": `${delay}s` } as CSSProperties}><FourPointStar size={size} /></i>
          ))}
        </div>
      )}
    </div>
  );
}
