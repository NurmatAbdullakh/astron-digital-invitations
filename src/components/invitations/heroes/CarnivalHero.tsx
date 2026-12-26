import { timePhrase } from "@/lib/invitations/content";
import { joinParts, Kicker, Names, type HeroView } from "./shared";

/**
 * Carnival «The big top» (spec §10.22): a striped circus tent with bunting opens onto a carousel
 * horse, balloons and popcorn; the date is an admission ticket. An entered age sits on the rosette
 * badge (a star without one). The art is original SVG in public/templates/carnival, painted as CSS
 * backgrounds (decorative, loaded only here).
 */
export default function CarnivalHero({ view }: { view: HeroView }) {
  const { date, venue, age, enteredAge } = view;
  const when = joinParts([date?.weekday ?? "", timePhrase(view.time, view.locale)]);
  // Without hosts (builder only) the title takes the names' place.
  const main = view.hosts ? view : { ...view, hosts: view.title, split: { single: view.title }, nameLength: view.titleLength, scale: view.titleScale, title: "" };
  return (
    <div className="kn-layout">
      <i className="kn-curtain kn-curtain--l" aria-hidden="true" />
      <i className="kn-curtain kn-curtain--r" aria-hidden="true" />
      <i className="kn-canopy" aria-hidden="true" />
      <i className="kn-bunting" data-depth="0.12" aria-hidden="true" />
      <i className="kn-valance" aria-hidden="true" />
      <div className="kn-head">
        <Kicker view={view} className="kn-kicker" />
        <Names view={main} />
        {main.title && <p className="kn-title">{main.title}</p>}
      </div>
      <div className="kn-stage">
        {/* The title normally says the age, so the badge is decorative. */}
        {enteredAge !== null && !view.title.includes(String(enteredAge)) && <span className="sr-only">{enteredAge}</span>}
        <i className="kn-balloons" aria-hidden="true" />
        <i className="kn-horse" aria-hidden="true" />
        <i className="kn-corn" aria-hidden="true" />
        <span className="kn-badge" data-star={age === null || undefined} data-digits={age === null ? undefined : String(age).length} aria-hidden="true"><b>{age ?? "★"}</b></span>
      </div>
      {(date || when || venue) && (
        <div className="kn-ticket">
          {date && (
            <p className="kn-date">
              <span aria-hidden="true"><b>{date.day}</b> {date.monthName}</span>
              <span className="sr-only">{date.full}</span>
            </p>
          )}
          {when && <p className="kn-when">{when}</p>}
          {venue && <p className="kn-venue">{venue}</p>}
        </div>
      )}
    </div>
  );
}
