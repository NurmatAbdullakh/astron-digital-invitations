import type { CSSProperties } from "react";
import type { HeroView } from "./shared";

/** Summit: dark hero with visible grid lines; the event title first, then a 2 × 2 facts grid (spec §4.7). */
export default function SummitHero({ view }: { view: HeroView }) {
  const { date, copy } = view;
  const Heading = view.nameTag;
  const headline = view.title || view.hosts;
  const facts = [
    { key: "date", label: copy.labels.date, value: date?.full ?? "" },
    { key: "time", label: copy.labels.time, value: view.time },
    { key: "venue", label: copy.labels.venue, value: view.venue },
    { key: "address", label: copy.labels.address, value: view.address },
  ].filter((fact) => fact.value);
  return (
    <div className="su-layout">
      <span className="su-grid" aria-hidden="true" />
      <div className="su-top">
        {view.title && view.hosts ? <p className="su-host">{view.hosts}</p> : <span />}
        <p className="tpl-kicker su-kicker">{copy.invite}</p>
      </div>
      <span className="su-bar" aria-hidden="true" />
      <Heading className="tpl-names su-title" data-scale={view.title ? view.titleScale : view.scale}
        style={{ "--len": view.title ? view.titleLength : view.nameLength } as CSSProperties}>{headline}</Heading>
      {facts.length > 0 && (
        <dl className={`su-facts ${facts.length % 2 === 1 ? "su-facts--odd" : ""}`}>
          {facts.map((fact) => <div key={fact.key} className={`su-fact su-fact--${fact.key}`}><dt>{fact.label}</dt><dd>{fact.value}</dd></div>)}
        </dl>
      )}
    </div>
  );
}
