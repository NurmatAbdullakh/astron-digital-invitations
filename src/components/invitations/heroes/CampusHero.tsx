import { Kicker, Names, joinParts, type HeroView } from "./shared";

function Mortarboard() {
  return (
    <svg className="ca-cap" viewBox="0 0 120 90" aria-hidden="true" focusable="false">
      <rect x="25" y="30" width="70" height="22" rx="3" fill="currentColor" opacity=".85" />
      <polygon points="0,22 60,0 120,22 60,44" fill="currentColor" />
      <path d="M60 22L100 30V60" fill="none" stroke="var(--t-hero-accent)" strokeWidth="2" strokeLinecap="round" />
      <rect x="97" y="58" width="6" height="14" rx="3" fill="var(--t-hero-accent)" />
      <circle cx="60" cy="22" r="3" fill="var(--t-hero-accent)" />
    </svg>
  );
}

/** Campus: a giant outlined class year, a mortarboard and a diagonal yellow ribbon with the facts (spec §4.8). */
export default function CampusHero({ view }: { view: HeroView }) {
  const { date } = view;
  const facts = [date?.full ?? "", view.time, view.venue].filter(Boolean);
  return (
    <div className="ca-layout">
      <div className="ca-top" aria-hidden="true">
        <span className="ca-year">{date?.year ?? "★"}</span>
        <Mortarboard />
      </div>
      <div className="ca-text">
        <Kicker view={view} />
        <Names view={view} />
        {view.title && <p className="ca-title">{view.title}</p>}
      </div>
      {facts.length > 0 && (
        <>
          <div className="ca-ribbon" aria-hidden="true"><span>{facts.join("  ✦  ")}</span></div>
          <p className="sr-only">{joinParts(facts)}</p>
        </>
      )}
    </div>
  );
}
