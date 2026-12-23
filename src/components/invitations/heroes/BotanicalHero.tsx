import type { CSSProperties } from "react";
import { timePhrase } from "@/lib/invitations/content";
import { Kicker, Names, type HeroView } from "./shared";

// Falling petals: [left %, size, fall seconds, delay seconds, sway px]. Fixed values, so server and client agree.
const petals: readonly [number, number, number, number, number][] = [
  [8, 16, 13, -2, 26], [22, 11, 16, -9, 18], [37, 14, 14, -5, 30], [54, 10, 18, -12, 16],
  [66, 15, 15, -1, 28], [79, 12, 17, -7, 22], [91, 14, 14, -11, 24], [47, 9, 19, -15, 14],
];

/**
 * Botanical v2 "Garden letter" (spec: v2 art direction). An arched paper letter held by
 * watercolour bouquets: a blurred foliage layer behind, the letter, then bouquets in front,
 * each a parallax layer (data-depth, TemplateMotion). The art is original SVG in
 * public/templates/botanical, painted as CSS backgrounds (decorative, loaded only here).
 */
export default function BotanicalHero({ view }: { view: HeroView }) {
  const { date } = view;
  const time = timePhrase(view.time, view.locale);
  return (
    <div className="bo-stage">
      <div className="bo-layer bo-wash" aria-hidden="true" />
      <div className="bo-layer bo-foliage" data-depth="0.14" aria-hidden="true" />
      <div className="bo-frame">
        <div className="bo-arch">
          <div className="bo-arch-inner">
            <span className="bo-crest" aria-hidden="true" />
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
            {(time || view.venue) && (
              <p className="bo-meta">
                {time && <span className="bo-time">{time}</span>}
                {view.venue && <span className="bo-venue">{view.venue}</span>}
              </p>
            )}
          </div>
        </div>
        <div className="bo-bouquet bo-bouquet--a" data-depth="-0.05" aria-hidden="true" />
        <div className="bo-bouquet bo-bouquet--c" data-depth="-0.08" aria-hidden="true" />
        <div className="bo-bouquet bo-bouquet--b" data-depth="-0.1" aria-hidden="true" />
        <div className="bo-bouquet bo-bouquet--d" data-depth="-0.04" aria-hidden="true" />
      </div>
      {view.mode === "page" && (
        <div className="bo-petals" aria-hidden="true">
          {petals.map(([left, size, fall, delay, sway], index) => (
            <i key={index} style={{ "--x": `${left}%`, "--s": size, "--fall": `${fall}s`, "--delay": `${delay}s`, "--sway": `${sway}px` } as CSSProperties}><b /></i>
          ))}
        </div>
      )}
    </div>
  );
}
