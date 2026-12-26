import { timePhrase } from "@/lib/invitations/content";
import { Kicker, Names, type HeroView } from "./shared";

/**
 * Atlas «Margilan silk» (spec §10.14): a length of khan-atlas fills the hero and an ivory card
 * with gold hairlines is woven into it, its edges running out into threads; two silk tassels hang
 * below. The art is original SVG in public/templates/atlas, painted as CSS backgrounds
 * (decorative, loaded only here).
 */
export default function AtlasHero({ view }: { view: HeroView }) {
  const { date } = view;
  const time = timePhrase(view.time, view.locale);
  return (
    <div className="at-stage">
      <div className="at-silk" data-depth="0.18" aria-hidden="true" />
      <div className="at-sheen" aria-hidden="true" />
      <div className="at-card">
        <span className="at-crest" aria-hidden="true" />
        <div className="at-content">
          <Kicker view={view} />
          <Names view={view} />
          {view.title && <p className="at-title">{view.title}</p>}
          {date && (
            <p className="at-date">
              <span className="at-date-side">{date.weekday}</span>
              <span className="at-date-main"><b>{date.day}</b><small>{date.monthName}</small></span>
              <span className="at-date-side">{date.year}</span>
            </p>
          )}
          {(time || view.venue) && (
            <p className="at-meta">
              {time && <span className="at-time">{time}</span>}
              {view.venue && <span className="at-venue">{view.venue}</span>}
            </p>
          )}
        </div>
        <span className="at-tassel at-tassel--l" aria-hidden="true" />
        <span className="at-tassel at-tassel--r" aria-hidden="true" />
      </div>
    </div>
  );
}
