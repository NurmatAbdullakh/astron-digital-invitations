import { timePhrase } from "@/lib/invitations/content";
import { Medallion, PatternStrip } from "../TemplateOrnaments";
import { joinParts, Kicker, Names, type HeroView } from "./shared";

/** Heritage: pomegranate band with geometric star borders and a rosette medallion; cream lower half (spec §4.5). */
export default function HeritageHero({ view }: { view: HeroView }) {
  const { date } = view;
  const meta = joinParts([date?.weekday ?? "", timePhrase(view.time, view.locale)]);
  return (
    <div className="he-layout">
      <div className="he-band">
        <PatternStrip className="he-strip--top" />
        <Medallion />
        <Kicker view={view} />
        <Names view={view} />
        <PatternStrip className="he-strip--bottom" />
      </div>
      <div className="he-scallop" aria-hidden="true" />
      <div className="he-lower">
        {view.title && <p className="he-title">{view.title}</p>}
        {date && <p className="he-date">{date.full}</p>}
        {meta && <p className="he-meta">{meta}</p>}
        {view.venue && <p className="he-venue">{view.venue}</p>}
      </div>
    </div>
  );
}
