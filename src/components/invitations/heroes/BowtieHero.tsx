import type { InvitationLocale } from "@/lib/invitations/draft";
import { timePhrase } from "@/lib/invitations/content";
import { Kicker, Names, type HeroView } from "./shared";

// The two sides of the theme, set as fashion-card captions under the bow and the bow tie.
const sides: Record<InvitationLocale, readonly [string, string]> = {
  uz: ["Bantik", "Kapalak galstuk"],
  ru: ["Бантик", "Бабочка"],
  en: ["Bows", "Bow ties"],
};

/**
 * Bowtie «Fashion card» (spec §10.22). Blush on the left, powder blue on the right; a satin bow
 * faces a silk bow tie across a gold "?", then gold foil names, the question and a split date.
 * The art is original SVG in public/templates/bowtie, painted as CSS backgrounds (decorative).
 */
export default function BowtieHero({ view }: { view: HeroView }) {
  const { date, venue } = view;
  const time = timePhrase(view.time, view.locale);
  const [bow, tie] = sides[view.locale];
  // Without hosts (builder only) the title takes the names' place.
  const main = view.hosts ? view : { ...view, hosts: view.title, split: { single: view.title }, nameLength: view.titleLength, scale: view.titleScale, title: "" };
  return (
    <div className="bt-stage">
      <div className="bt-swag" data-depth="0.1" aria-hidden="true" />
      <div className="bt-duo">
        <p className="bt-side bt-side--bow"><i data-depth="0.05" aria-hidden="true" /><span>{bow}</span></p>
        <em className="bt-question" aria-hidden="true">?</em>
        <p className="bt-side bt-side--tie"><i data-depth="0.05" aria-hidden="true" /><span>{tie}</span></p>
      </div>
      <div className="bt-content">
        <Kicker view={view} />
        <Names view={main} />
        {main.title && <p className="bt-title">{main.title}</p>}
        {date && (
          <p className="bt-date">
            <span aria-hidden="true">{date.monthName}</span>
            <b aria-hidden="true">{date.day}</b>
            <span aria-hidden="true">{date.weekday}<small>{date.year}</small></span>
            <span className="sr-only">{date.full}</span>
          </p>
        )}
        {(time || venue) && (
          <p className="bt-meta">
            {time && <span className="bt-time">{time}</span>}
            {venue && <span className="bt-venue">{venue}</span>}
          </p>
        )}
      </div>
    </div>
  );
}
