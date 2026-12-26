import { timePhrase } from "@/lib/invitations/content";
import { joinParts, Kicker, Names, type HeroView } from "./shared";

/**
 * Neon «Night sign» (spec §10.22): a mirror ball over a brick wall, the names as a neon sign, the
 * age (or two clinking cocktails) in a ring of bulbs, a marquee with the facts and a glossy floor.
 * The art is original SVG in public/templates/neon, painted as CSS backgrounds (decorative).
 */
export default function NeonHero({ view }: { view: HeroView }) {
  const { date, venue, age, enteredAge } = view;
  const when = joinParts([date?.weekday ?? "", timePhrase(view.time, view.locale)]);
  // Without hosts (builder only) the title takes the names' place.
  const main = view.hosts ? view : { ...view, hosts: view.title, split: { single: view.title }, nameLength: view.titleLength, scale: view.titleScale, title: "" };
  return (
    <div className="nn-layout">
      <i className="nn-beams" data-depth="0.12" aria-hidden="true" />
      <i className="nn-disco" aria-hidden="true" />
      <i className="nn-floor" aria-hidden="true" />
      <div className="nn-sign">
        <i className="nn-deco nn-deco--star" aria-hidden="true" />
        <i className="nn-deco nn-deco--note" aria-hidden="true" />
        <Kicker view={view} className="nn-kicker" />
        <Names view={main} />
        {main.title && <p className="nn-title">{main.title}</p>}
      </div>
      {/* The title normally says the age, so the big numeral is decorative. */}
      {enteredAge !== null && !view.title.includes(String(enteredAge)) && <span className="sr-only">{enteredAge}</span>}
      <div className="nn-centre" data-age={age === null ? undefined : String(age).length} aria-hidden="true">
        <i className="nn-deco nn-deco--bolt" />
        <i className="nn-deco nn-deco--heart" />
        {age === null ? <i className="nn-glasses" /> : <span className="nn-ring"><b>{age}</b></span>}
      </div>
      {(date || when || venue) && (
        <div className="nn-facts">
          {date && (
            <p className="nn-date">
              <span aria-hidden="true"><b>{date.day}</b> {date.monthName}</span>
              <span className="sr-only">{date.full}</span>
            </p>
          )}
          {when && <p className="nn-when">{when}</p>}
          {venue && <p className="nn-venue">{venue}</p>}
        </div>
      )}
    </div>
  );
}
