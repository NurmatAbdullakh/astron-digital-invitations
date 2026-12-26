import { timePhrase } from "@/lib/invitations/content";
import { joinParts, Kicker, Names, type HeroView } from "./shared";

/**
 * Balloons «The big reveal» (spec §10.16). An organic balloon garland, pink on the left and blue
 * on the right, a giant pearl balloon with a gold question mark in a burst of confetti, then the
 * parents, the date and two balloon clusters. The art is original SVG in public/templates/balloons,
 * painted as CSS backgrounds (decorative, loaded only here).
 */
export default function BalloonsHero({ view }: { view: HeroView }) {
  const { date, venue } = view;
  const time = timePhrase(view.time, view.locale);
  // Without hosts (builder only) the title takes the names' place.
  const main = view.hosts ? view : { ...view, hosts: view.title, split: { single: view.title }, nameLength: view.titleLength, scale: view.titleScale, title: "" };
  return (
    <div className="bl-stage">
      <div className="bl-garland" data-depth="0.12" aria-hidden="true" />
      <div className="bl-content">
        <Kicker view={view} />
        <div className="bl-reveal" data-depth="0.06" aria-hidden="true"><i /><b /></div>
        <Names view={main} />
        {main.title && <p className="bl-title">{main.title}</p>}
        {date && (
          <p className="bl-date">
            <b aria-hidden="true">{date.day}</b>
            <span aria-hidden="true"><em>{date.monthName}</em><small>{joinParts([date.weekday, String(date.year)])}</small></span>
            <span className="sr-only">{date.full}</span>
          </p>
        )}
        {(time || venue) && (
          <p className="bl-meta">
            {time && <span className="bl-time">{time}</span>}
            {venue && <span className="bl-venue">{venue}</span>}
          </p>
        )}
      </div>
      <div className="bl-floor" aria-hidden="true">
        <i className="bl-cluster bl-cluster--l" data-depth="-0.06" />
        <i className="bl-cluster bl-cluster--r" data-depth="-0.1" />
      </div>
    </div>
  );
}
