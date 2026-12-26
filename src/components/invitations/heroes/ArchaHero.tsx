import type { CSSProperties } from "react";
import { FourPointStar, Kicker, Names, type HeroView } from "./shared";

/**
 * Archa «New Year by the fir» (spec §10.16). A fir swag with glass baubles and garland lights
 * hangs above the wish; boughs, gifts and more lights rest below it. A greeting card: the wish
 * (title) is the headline and the sender's names sign it. The art is original SVG in
 * public/templates/archa, painted as CSS backgrounds (decorative, loaded only here).
 */
export default function ArchaHero({ view }: { view: HeroView }) {
  const wish = view.title || view.copy.closing;
  return (
    <div className="ar-stage">
      <div className="ar-snow" data-depth="0.18" aria-hidden="true" />
      <div className="ar-swag" aria-hidden="true"><i className="ar-glow ar-glow--a" /><i className="ar-glow ar-glow--b" /></div>
      <div className="ar-content">
        <span className="ar-star" aria-hidden="true"><FourPointStar size={18} /></span>
        <Kicker view={view} />
        <p className="ar-wish" data-scale={view.titleScale} style={{ "--wlen": Math.max(view.titleLength, 6) } as CSSProperties}>{wish}</p>
        <span className="ar-rule" aria-hidden="true" />
        <Names view={view} />
      </div>
      <div className="ar-hearth" aria-hidden="true">
        <i className="ar-corner ar-corner--l" />
        <i className="ar-corner ar-corner--r" />
        <div className="ar-bed"><i className="ar-glow ar-glow--hearth" /></div>
      </div>
    </div>
  );
}
