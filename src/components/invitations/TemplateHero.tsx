import type { CSSProperties, ComponentType } from "react";
import { withTurnedCommaFallback } from "@/lib/invitations/content";
import { templateStyle, type InvitationTemplateId } from "@/lib/invitations/templates";
import ArchaHero from "./heroes/ArchaHero";
import AtlasHero from "./heroes/AtlasHero";
import BalloonsHero from "./heroes/BalloonsHero";
import BotanicalHero from "./heroes/BotanicalHero";
import BowtieHero from "./heroes/BowtieHero";
import CloudletHero from "./heroes/CloudletHero";
import CakeHero from "./heroes/CakeHero";
import CarnivalHero from "./heroes/CarnivalHero";
import CampusHero from "./heroes/CampusHero";
import ConfettiHero from "./heroes/ConfettiHero";
import EditorialHero from "./heroes/EditorialHero";
import FireworksHero from "./heroes/FireworksHero";
import FrostHero from "./heroes/FrostHero";
import HeritageHero from "./heroes/HeritageHero";
import LullabyHero from "./heroes/LullabyHero";
import MinimalHero from "./heroes/MinimalHero";
import NeonHero from "./heroes/NeonHero";
import NightHero from "./heroes/NightHero";
import NikohHero from "./heroes/NikohHero";
import SnowglobeHero from "./heroes/SnowglobeHero";
import SummitHero from "./heroes/SummitHero";
import TeddyHero from "./heroes/TeddyHero";
import { heroView, type HeroProps, type HeroView } from "./heroes/shared";

const heroes: Record<InvitationTemplateId, ComponentType<{ view: HeroView }>> = {
  botanical: BotanicalHero, editorial: EditorialHero, minimal: MinimalHero, night: NightHero,
  heritage: HeritageHero, confetti: ConfettiHero, summit: SummitHero, campus: CampusHero,
  atlas: AtlasHero,
  nikoh: NikohHero,
  cloudlet: CloudletHero,
  balloons: BalloonsHero,
  lullaby: LullabyHero,
  frost: FrostHero,
  archa: ArchaHero,
  cake: CakeHero,
  neon: NeonHero,
  carnival: CarnivalHero,
  bowtie: BowtieHero,
  teddy: TeddyHero,
  fireworks: FireworksHero,
  snowglobe: SnowglobeHero,
};

/**
 * The template's hero. The only per-template React component (spec §3.5). `compact`
 * fills its frame (catalogue card, builder preview) with no motion and no 100svh.
 */
export default function TemplateHero(props: HeroProps) {
  // Heritage (El Messiri, Prata), night (Forum), confetti (Caveat) summit (Manrope) atlas (Oranienbaum), nikoh (Comforter, Oranienbaum) and balloons (Unbounded) have no U+02BB glyph; neither has the lullaby body face (Manrope).
  const view = heroView(props.template.id === "heritage" || props.template.id === "night" || props.template.id === "confetti" || props.template.id === "summit" || props.template.id === "atlas" || props.template.id === "nikoh" || props.template.id === "cake" || props.template.id === "carnival" || props.template.id === "neon" || props.template.id === "archa" || props.template.id === "frost" || props.template.id === "lullaby" || props.template.id === "balloons" || props.template.id === "cloudlet" || props.template.id === "snowglobe" || props.template.id === "teddy" || props.template.id === "bowtie" ? { ...props, details: withTurnedCommaFallback(props.details) } : props);
  const Hero = heroes[props.template.id];
  return (
    <header className={`tpl-hero tpl-hero--${props.template.id}`} data-mode={props.mode} data-scale={view.scale}>
      <Hero view={view} />
    </header>
  );
}

/**
 * A framed compact hero carrying the template tokens: catalogue thumbnail (`tpl-thumb`,
 * decorative) or the builder's live preview (`tpl-frame`).
 */
export function TemplateThumb({ className, decorative = false, ...props }: Omit<HeroProps, "mode"> & { className: string; decorative?: boolean }) {
  return (
    <div className={className} data-template={props.template.id} style={templateStyle(props.template) as CSSProperties} aria-hidden={decorative || undefined}>
      <TemplateHero {...props} mode="compact" headingLevel="p" />
    </div>
  );
}
