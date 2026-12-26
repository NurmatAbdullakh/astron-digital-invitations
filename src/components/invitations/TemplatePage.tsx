import { Fragment, type CSSProperties, type ReactNode } from "react";
import { dateParts, startsAt, withTurnedCommaFallback } from "@/lib/invitations/content";
import type { InvitationDetails, InvitationEventType, InvitationLocale } from "@/lib/invitations/draft";
import { sealText } from "@/lib/invitations/initials";
import { copyFor, visibleDetails } from "@/lib/invitations/invitation-copy";
import { templateStyle, type InvitationTemplateEntry } from "@/lib/invitations/templates";
import Countdown from "./Countdown";
import EditorialCover from "./EditorialCover";
import EnvelopeIntro from "./EnvelopeIntro";
import { ClosingBlock, DateBlock, MessageBlock, PlaceBlock, TemplateFooter } from "./InvitationBlocks";
import SummitBadge from "./SummitBadge";
import TemplateHero from "./TemplateHero";
import TemplateMotion from "./TemplateMotion";
import { Divider, SectionMark } from "./TemplateOrnaments";

type Props = {
  template: InvitationTemplateEntry;
  locale: InvitationLocale;
  eventType: InvitationEventType;
  details: InvitationDetails;
  mode: "page";
  /** The public invitation opens from an envelope; previews do not. */
  envelope?: boolean;
  /** Inside another page (the template preview's phone frame): a div, and the names are not the h1. */
  embedded?: boolean;
  /** No scroll motion: the builder's preview changes while it is shown, so no block may start hidden. */
  still?: boolean;
};

/** The complete one-page invitation site: envelope, hero, blocks 2–6 and the footer (spec §1.1, §3.5). */
export default function TemplatePage({ template, locale, eventType, details: given, envelope = false, embedded = false, still = false }: Props) {
  const copy = copyFor(locale, eventType);
  const entered = visibleDetails(eventType, given);
  const id = template.id;
  const details = id === "heritage" || id === "night" || id === "confetti" || id === "summit" || id === "atlas" || id === "nikoh" || id === "cake" || id === "carnival" || id === "neon" || id === "archa" || id === "frost" || id === "lullaby" || id === "balloons" || id === "cloudlet" || id === "snowglobe" || id === "teddy" || id === "bowtie" ? withTurnedCommaFallback(entered) : entered;
  const date = dateParts(details.date, locale);
  const message = details.message.trim();
  const venue = details.venue.trim();
  const address = details.address.trim();

  // Blocks in page order; dividers go between the ones that are shown.
  const blocks: { key: string; render: (index: number, divider: ReactNode) => ReactNode }[] = [
    { key: "message", render: (index) => <MessageBlock template={id} index={index} text={message || copy.note} copy={copy} /> },
  ];
  if (date) {
    blocks.push({ key: "date", render: (index) => <DateBlock template={id} index={index} date={date} time={details.time} locale={locale} copy={copy} /> });
    // The countdown hides itself (with its divider) 24 h after the start.
    blocks.push({ key: "countdown", render: (index, divider) => (
      <Countdown startsAt={startsAt(details.date, details.time)} locale={locale} headingId="tpl-countdown-title" index={index}
        copy={{ countdownTitle: copy.countdownTitle, countdownToday: copy.countdownToday, units: copy.units }}
        mark={<SectionMark template={id} index={index} />} divider={divider} />
    ) });
  }
  if (venue || address) blocks.push({ key: "place", render: (index) => <PlaceBlock template={id} index={index} venue={venue} address={address} copy={copy} /> });
  // With the default message, "We look forward to seeing you!" would repeat it.
  blocks.push({ key: "closing", render: (index) => <ClosingBlock template={id} index={index} hosts={details.hosts.trim()} line={message ? copy.closing : copy.closingShort} /> });

  const content = (
    <div className="tpl-root">
      {/* v2 templates: scroll reveal, hero parallax and pausing the ambient motion off screen. */}
      {!still && (id === "botanical" || id === "heritage" || id === "editorial" || id === "night" || id === "minimal" || id === "confetti" || id === "summit" || id === "campus" || id === "atlas" || id === "nikoh" || id === "cake" || id === "carnival" || id === "archa" || id === "frost" || id === "lullaby" || id === "balloons" || id === "cloudlet" || id === "snowglobe" || id === "fireworks" || id === "teddy" || id === "bowtie" || id === "neon") && <TemplateMotion />}
      <TemplateHero template={template} locale={locale} eventType={eventType} details={details} mode="page" headingLevel={embedded ? "p" : "h1"} />
      <div className="tpl-body">
        {blocks.map((block, position) => {
          const divider = position > 0 ? <Divider template={id} /> : null;
          if (block.key === "countdown") return <Fragment key={block.key}>{block.render(position + 1, divider)}</Fragment>;
          return <Fragment key={block.key}>{divider}{block.render(position + 1, null)}</Fragment>;
        })}
      </div>
      <TemplateFooter template={id} locale={locale} copy={copy} />
    </div>
  );

  const Root = embedded ? "div" : "main";
  return (
    <Root className="tpl-page" data-template={id} lang={locale} style={templateStyle(template) as CSSProperties}>
      {envelope ? (
        <EnvelopeIntro openLabel={copy.open} initials={id === "cloudlet" || id === "bowtie" ? "?" : sealText(details.hosts || details.title)} pieces={id === "editorial" || id === "night" || id === "minimal" || id === "confetti" || id === "summit" || id === "campus" || id === "atlas" || id === "frost" || id === "balloons" || id === "snowglobe" ? 0 : id === "fireworks" ? 28 : id === "botanical" ? 22 : id === "heritage" || id === "nikoh" || id === "archa" || id === "lullaby" ? 18 : id === "cake" ? 26 : id === "carnival" ? 22 : id === "cloudlet" ? 30 : id === "teddy" ? 20 : id === "bowtie" ? 16 : id === "neon" ? 20 : 14} variant={id === "botanical" ? "leaves" : id === "heritage" ? "door" : id === "editorial" ? "cover" : id === "night" ? "lanterns" : id === "minimal" ? "vellum" : id === "confetti" ? "popper" : id === "summit" ? "badge" : id === "campus" ? "scroll" : id === "atlas" ? "loom" : id === "nikoh" ? "veil" : id === "cake" ? "cakebox" : id === "carnival" ? "carnival" : id === "neon" ? "neon" : id === "archa" ? "bauble" : id === "frost" ? "frost" : id === "lullaby" ? "moon" : id === "balloons" ? "pop" : id === "cloudlet" ? "clouds" : id === "snowglobe" ? "snowglobe" : id === "fireworks" ? "fireworks" : id === "teddy" ? "teddy" : id === "bowtie" ? "bowtie" : "envelope"}
          cover={id === "editorial" ? <EditorialCover locale={locale} eventType={eventType} details={details} />
            : id === "summit" ? <SummitBadge locale={locale} eventType={eventType} details={details} /> : undefined}>
          {content}
        </EnvelopeIntro>
      ) : content}
    </Root>
  );
}
