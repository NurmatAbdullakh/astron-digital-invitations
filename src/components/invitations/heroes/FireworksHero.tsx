import type { CSSProperties } from "react";
import { Kicker, Names, type HeroView } from "./shared";

/**
 * Fireworks «Midnight» (spec §10.22): the stroke of twelve over a city. A gold deco dial at 00:00
 * among bursting shells, the wish in gold foil, the sender's names and a lit skyline below.
 * A New Year greeting: hosts and title only. Art: public/templates/fireworks (CSS backgrounds).
 */
export default function FireworksHero({ view }: { view: HeroView }) {
  const wish = view.title || view.copy.closing;
  return (
    <div className="fw-stage">
      <div className="fw-glitter" data-depth="0.18" aria-hidden="true" />
      <div className="fw-sky" data-depth="0.1" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((n) => <i key={n} className={`fw-burst fw-burst--${n}`} />)}
      </div>
      <div className="fw-ribbons" aria-hidden="true"><i /><i /></div>
      <div className="fw-content">
        <div className="fw-clock" aria-hidden="true"><i /><span>00:00</span></div>
        <Kicker view={view} />
        <p className="fw-wish" data-scale={view.titleScale} style={{ "--wlen": Math.max(view.titleLength, 6) } as CSSProperties}>{wish}</p>
        <span className="fw-rule" aria-hidden="true" />
        <Names view={view} />
      </div>
      <div className="fw-city" data-depth="0.04" aria-hidden="true" />
    </div>
  );
}
