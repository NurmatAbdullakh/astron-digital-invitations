import { timePhrase } from "@/lib/invitations/content";
import { joinParts, Kicker, Names, type HeroView } from "./shared";

/**
 * Teddy «Stitched with love» (spec §10.22). A yarn bunting with felt flags and pompoms, the
 * parents' names, a plush bear hugging a pink and a blue gift box marked "?", and the date on
 * a sewn-on fabric label. The art is original SVG in public/templates/teddy, painted as CSS
 * backgrounds (decorative, loaded only here).
 */
export default function TeddyHero({ view }: { view: HeroView }) {
  const { date, venue } = view;
  const time = timePhrase(view.time, view.locale);
  // Without hosts (builder only) the title takes the names' place.
  const main = view.hosts ? view : { ...view, hosts: view.title, split: { single: view.title }, nameLength: view.titleLength, scale: view.titleScale, title: "" };
  return (
    <div className="td-stage">
      <div className="td-bunting" data-depth="0.1" aria-hidden="true" />
      <div className="td-words">
        <Kicker view={view} />
        <Names view={main} />
        {main.title && <p className="td-title">{main.title}</p>}
      </div>
      <div className="td-bear" data-depth="0.04" aria-hidden="true"><i /></div>
      {(date || time || venue) && (
        <div className="td-label">
          {date && (
            <p className="td-date">
              <span aria-hidden="true">{date.day} {date.monthName}</span>
              <span className="sr-only">{date.full}</span>
            </p>
          )}
          {(date || time) && <p className="td-when">{joinParts([date?.weekday ?? "", time])}</p>}
          {venue && <p className="td-venue">{venue}</p>}
        </div>
      )}
    </div>
  );
}
