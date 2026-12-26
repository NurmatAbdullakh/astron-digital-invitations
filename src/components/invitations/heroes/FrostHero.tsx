import { Kicker, Names, type HeroView } from "./shared";

/**
 * Frost «First frost» (spec §10.16): a winter window. A great silver crystal in a pale ice sky,
 * hoarfrost growing from the corners, flakes on silver threads and frosted firs in the snow.
 * A New Year greeting: hosts and title only. Art: public/templates/frost (CSS backgrounds).
 */
export default function FrostHero({ view }: { view: HeroView }) {
  return (
    <div className="fr-stage">
      <div className="fr-snow" data-depth="0.18" aria-hidden="true" />
      <div className="fr-pane" aria-hidden="true" />
      <div className="fr-threads" data-depth="0.08" aria-hidden="true">
        {[1, 2, 3, 4].map((n) => <i key={n} className={`fr-thread fr-thread--${n}`} />)}
      </div>
      <div className="fr-content">
        <div className="fr-crystal" aria-hidden="true"><i /></div>
        <Kicker view={view} />
        <Names view={view} />
        {view.title && <p className="fr-title">{view.title}</p>}
      </div>
      <div className="fr-drifts" aria-hidden="true" />
      <div className="fr-fall" aria-hidden="true">
        {[1, 2, 3, 4, 5, 6, 7].map((n) => <i key={n} className={`fr-flake fr-flake--${n}`} />)}
      </div>
    </div>
  );
}
