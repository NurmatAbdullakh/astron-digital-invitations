import { Kicker, Names, type HeroView } from "./shared";

/**
 * Snowglobe (spec §10.22): a glass globe with a tiny winter town and falling snow on a walnut base;
 * the sender is engraved on its brass plate. A New Year greeting: hosts and title only.
 * Art: public/templates/snowglobe (CSS backgrounds).
 */
export default function SnowglobeHero({ view }: { view: HeroView }) {
  return (
    <div className="sg-stage">
      <div className="sg-bokeh" data-depth="0.16" aria-hidden="true" />
      <div className="sg-content">
        <Kicker view={view} />
        {view.title && <p className="sg-title" data-scale={view.titleScale}>{view.title}</p>}
        <div className="sg-object">
          <div className="sg-globe" aria-hidden="true">
            <i className="sg-town" />
            <i className="sg-snow sg-snow--a" />
            <i className="sg-snow sg-snow--b" />
            <i className="sg-glass" />
          </div>
          <div className="sg-base">
            <div className="sg-plate"><Names view={view} /></div>
          </div>
        </div>
      </div>
      <div className="sg-drift" aria-hidden="true" />
      <div className="sg-fall" data-depth="0.08" aria-hidden="true" />
    </div>
  );
}
