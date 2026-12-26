import { timePhrase } from "@/lib/invitations/content";
import { joinParts, Kicker, Names, type HeroView } from "./shared";

/**
 * Cake «Make a wish» (spec §10.21): raspberry frosting runs from the top of the page and a
 * four-tier cake stands under the names. An entered age stands on the cake as number candles;
 * without one, five striped candles burn. The art is original SVG in public/templates/cake,
 * painted as CSS backgrounds (decorative, loaded only here).
 */
export default function CakeHero({ view }: { view: HeroView }) {
  const { date, venue, age, enteredAge } = view;
  const when = joinParts([date?.weekday ?? "", timePhrase(view.time, view.locale)]);
  // Without hosts (builder only) the title takes the names' place.
  const main = view.hosts ? view : { ...view, hosts: view.title, split: { single: view.title }, nameLength: view.titleLength, scale: view.titleScale, title: "" };
  return (
    <div className="ck-layout">
      <i className="ck-sprinkles" aria-hidden="true" />
      <i className="ck-streamers ck-streamers--l" data-depth="0.18" aria-hidden="true" />
      <i className="ck-streamers ck-streamers--r" data-depth="0.26" aria-hidden="true" />
      <i className="ck-frosting" aria-hidden="true" />
      <div className="ck-head">
        {/* The title normally says the age, so the number candles are decorative. */}
        {enteredAge !== null && !view.title.includes(String(enteredAge)) && <span className="sr-only">{enteredAge}</span>}
        <Kicker view={view} className="ck-kicker" />
        <Names view={main} />
        {main.title && <p className="ck-title">{main.title}</p>}
      </div>
      <div className="ck-cake" aria-hidden="true">
        <i className="ck-tier ck-tier--1" /><i className="ck-tier ck-tier--2" /><i className="ck-tier ck-tier--3" /><i className="ck-tier ck-tier--4" />
        {age === null ? (
          <span className="ck-candles"><i className="ck-tier ck-sticks" /><i className="ck-tier ck-flames" /></span>
        ) : (
          <span className="ck-age" data-digits={String(age).length}>
            {[...String(age)].map((digit, index) => <b key={index}><i />{digit}</b>)}
          </span>
        )}
      </div>
      {(date || when || venue) && (
        <div className="ck-facts">
          {date && (
            <p className="ck-date">
              <span aria-hidden="true"><b>{date.day}</b> {date.monthName}</span>
              <span className="sr-only">{date.full}</span>
            </p>
          )}
          {when && <p className="ck-when">{when}</p>}
          {venue && <p className="ck-venue">{venue}</p>}
        </div>
      )}
    </div>
  );
}
