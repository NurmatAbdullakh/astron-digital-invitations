import { FourPointStar, joinParts, Kicker, Names, type HeroView } from "./shared";

/**
 * Campus v2 (spec §10.13): a chalk board, caps in the air, an invented crest with the year on a
 * ribbon, and the facts written into a diploma. Art: public/templates/campus (CSS backgrounds).
 */
export default function CampusHero({ view }: { view: HeroView }) {
  const { date, time, venue, address } = view;
  const when = joinParts([date?.weekday ?? "", time]);
  return (
    <div className="ca-layout">
      <div className="ca-sky" aria-hidden="true">
        <i className="ca-cap ca-cap--a" data-depth="0.16" />
        <i className="ca-cap ca-cap--b" data-depth="0.28" />
        <i className="ca-cap ca-cap--c" data-depth="0.1" />
        <div className="ca-crest">
          <div className="ca-shield" />
          <p className="ca-year">{date?.year ?? <FourPointStar size={20} />}</p>
        </div>
      </div>
      <div className="ca-sheet">
        <div className="ca-text">
          <Kicker view={view} className="ca-kicker" />
          <Names view={view} />
          {view.title && <p className="ca-title">{view.title}</p>}
          {(date || time || venue || address) && (
            <div className="ca-facts">
              {date && <p className="ca-date">{date.full}</p>}
              {when && <p className="ca-when">{when}</p>}
              {(venue || address) && <p className="ca-venue">{venue || address}</p>}
            </div>
          )}
        </div>
        <i className="ca-medal" aria-hidden="true" />
      </div>
    </div>
  );
}
