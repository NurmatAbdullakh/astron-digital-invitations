import { timePhrase } from "@/lib/invitations/content";
import { initialsOf } from "@/lib/invitations/initials";
import Monogram from "./Monogram";
import { Kicker, Names, type HeroView } from "./shared";

/**
 * Minimal v2 "Letterpress" (spec §10.10): a deckled cotton sheet on linen with a blind-embossed
 * monogram, one fine-line ginkgo branch, foil hairlines and a Swiss grid of facts. The art is
 * original SVG in public/templates/minimal, painted as CSS backgrounds (decorative, loaded only here).
 */
export default function MinimalHero({ view }: { view: HeroView }) {
  const { date, venue } = view;
  const time = timePhrase(view.time, view.locale);
  // Without hosts (builder only) the title takes the names' place.
  const main = view.hosts ? view : { ...view, hosts: view.title, split: { single: view.title }, nameLength: view.titleLength, scale: view.titleScale, title: "" };
  return (
    <div className="mi-sheet">
      <div className="mi-top">
        <Kicker view={view} />
        {date && <p className="mi-numeric" aria-hidden="true">{date.dayMonth.replace(".", " · ")}</p>}
      </div>
      <i className="mi-foil mi-foil--top" aria-hidden="true" />
      <div className="mi-art" aria-hidden="true">
        <div className="mi-press">
          <Monogram letters={initialsOf(view.hosts || view.title)} />
        </div>
        <div className="mi-branch" data-depth="0.07" />
      </div>
      <div className="mi-type">
        <Names view={main} />
        {main.title && <p className="mi-title">{main.title}</p>}
      </div>
      {(date || time || venue) && (
        <div className="mi-facts">
          <i className="mi-foil" aria-hidden="true" />
          <div className="mi-grid">
            {date && (
              <p className="mi-date">
                <span className="mi-day" aria-hidden="true">{date.day}</span>
                <span className="mi-month" aria-hidden="true">{date.monthName}<br />{date.year}</span>
                <span className="sr-only">{date.full}</span>
              </p>
            )}
            {(date || time || venue) && (
              <div className="mi-meta">
                {date && <p className="mi-weekday">{date.weekday}</p>}
                {time && <p className="mi-time">{time}</p>}
                {venue && <p className="mi-venue">{venue}</p>}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
