import { timePhrase } from "@/lib/invitations/content";
import { FourPointStar, joinParts, Kicker, Names, type HeroView } from "./shared";

/**
 * Confetti v2 "Paper party" (spec §10.11): cut-paper bunting, balloon bunches, an age rosette,
 * a ticket with the facts and a three-tier cake on paper hills. The art is original SVG in
 * public/templates/confetti, painted as CSS backgrounds (decorative, loaded only here).
 */
export default function ConfettiHero({ view }: { view: HeroView }) {
  const { date, venue, age, enteredAge } = view;
  const when = joinParts([date?.weekday ?? "", timePhrase(view.time, view.locale)]);
  // Without hosts (builder only) the title takes the names' place.
  const main = view.hosts ? view : { ...view, hosts: view.title, split: { single: view.title }, nameLength: view.titleLength, scale: view.titleScale, title: "" };
  return (
    <div className="co-layout">
      <div className="co-sky" aria-hidden="true">
        <i className="co-scatter" />
        <i className="co-bunting" />
        <i className="co-balloons co-balloons--l" data-depth="0.14"><b /></i>
        <i className="co-balloons co-balloons--r" data-depth="0.24"><b /></i>
      </div>
      <div className="co-head">
        {/* The title normally says the age, so the rosette is decorative. */}
        {enteredAge !== null && !view.title.includes(String(enteredAge)) && <span className="sr-only">{enteredAge}</span>}
        <span className="co-medal" data-hero-age={enteredAge !== null || undefined} aria-hidden="true">
          {age === null ? <FourPointStar className="co-medal-star" /> : <b data-digits={String(age).length}>{age}</b>}
        </span>
        <Kicker view={view} className="co-kicker" />
        <Names view={main} />
        {main.title && <p className="co-title">{main.title}</p>}
      </div>
      {(date || when || venue) && (
        <div className="co-ticket">
          {date && (
            <p className="co-stub">
              <b aria-hidden="true">{date.day}</b>
              <small aria-hidden="true">{date.monthName}</small>
              <span className="sr-only">{date.full}</span>
            </p>
          )}
          {(when || venue) && (
            <div className="co-facts">
              {when && <p className="co-when">{when}</p>}
              {venue && <p className="co-venue">{venue}</p>}
            </div>
          )}
        </div>
      )}
      <div className="co-party" aria-hidden="true">
        <div className="co-cake">
          <i className="co-tier co-tier--1" /><i className="co-tier co-tier--2" /><i className="co-tier co-tier--3" /><i className="co-flames" />
        </div>
      </div>
    </div>
  );
}
