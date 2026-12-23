import { Kicker, Names, type HeroView } from "./shared";

/** Minimal: date-led — giant thin numerals, the names small beneath, left-aligned (spec §4.3). */
export default function MinimalHero({ view }: { view: HeroView }) {
  const { date, copy } = view;
  const items = [
    { label: copy.labels.event, value: view.title },
    { label: copy.labels.time, value: view.time },
    { label: copy.labels.venue, value: view.venue },
  ].filter((item) => item.value);
  return (
    <div className="mi-layout">
      <Kicker view={view} />
      <div className="mi-body">
        {date && (
          <p className="mi-date">
            <span className="mi-day" aria-hidden="true">{date.dayMonth}</span>
            <span className="mi-year" aria-hidden="true">{date.year}<i /></span>
            <span className="sr-only">{date.full}</span>
          </p>
        )}
        <div className="mi-side">
          <span className="mi-rule" aria-hidden="true" />
          <Names view={view} className={date ? "" : "mi-names--giant"} />
          {items.length > 0 && (
            <dl className="mi-details">
              {items.map((item) => <div key={item.label}><dt>{item.label}</dt><dd>{item.value}</dd></div>)}
            </dl>
          )}
        </div>
      </div>
    </div>
  );
}
