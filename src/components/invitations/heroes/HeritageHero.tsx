import type { CSSProperties } from "react";
import { timePhrase } from "@/lib/invitations/content";
import { Kicker, Names, type HeroView } from "./shared";

// Drifting almond blossoms: [left %, size, fall seconds, delay seconds, sway px]. Fixed, so server and client agree.
const blossoms: readonly [number, number, number, number, number][] = [
  [2, 15, 15, -3, 10], [5, 10, 19, -11, 8], [1, 9, 21, -6, 12], [92, 12, 17, -14, 8], [89, 16, 14, -1, 10], [94, 10, 18, -9, 6],
];

/**
 * Heritage v2 "The blue gate" (spec §10.7): a tiled peshtaq with a pointed arch on warm plaster,
 * a suzani medallion behind it and pomegranate sprays at its foot. The art is original SVG in
 * public/templates/heritage, painted as CSS backgrounds (decorative, loaded only here).
 */
export default function HeritageHero({ view }: { view: HeroView }) {
  const { date } = view;
  const time = timePhrase(view.time, view.locale);
  return (
    <div className="he-stage">
      <div className="he-sun" data-depth="0.16" aria-hidden="true" />
      <div className="he-portal">
        <div className="he-crown" aria-hidden="true" />
        <div className="he-niche">
          <div className="he-content">
            <span className="he-crest" aria-hidden="true" />
            <Kicker view={view} />
            <Names view={view} />
            {view.title && <p className="he-title">{view.title}</p>}
            {date && (
              <p className="he-date">
                <span className="he-date-side">{date.weekday}</span>
                <span className="he-date-main"><b>{date.day}</b><small>{date.monthName}</small></span>
                <span className="he-date-side">{date.year}</span>
              </p>
            )}
            {(time || view.venue) && (
              <p className="he-meta">
                {time && <span className="he-time">{time}</span>}
                {view.venue && <span className="he-venue">{view.venue}</span>}
              </p>
            )}
          </div>
        </div>
        <div className="he-sill" aria-hidden="true" />
        <div className="he-spray he-spray--l" data-depth="-0.06" aria-hidden="true" />
        <div className="he-spray he-spray--r" data-depth="-0.09" aria-hidden="true" />
      </div>
      {view.mode === "page" && (
        <div className="he-blossoms" aria-hidden="true">
          {blossoms.map(([left, size, fall, delay, sway], index) => (
            <i key={index} style={{ "--x": `${left}%`, "--s": size, "--fall": `${fall}s`, "--delay": `${delay}s`, "--sway": `${sway}px` } as CSSProperties}><b /></i>
          ))}
        </div>
      )}
    </div>
  );
}
