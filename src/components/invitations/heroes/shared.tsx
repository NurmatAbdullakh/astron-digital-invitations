import type { CSSProperties } from "react";
import { ageFromTitle, dateParts, hostLines, longestWord, nameScale, splitHosts, type DateParts, type HostSplit } from "@/lib/invitations/content";
import { parseAge, type InvitationDetails, type InvitationEventType, type InvitationLocale } from "@/lib/invitations/draft";
import { copyFor, visibleDetails, type InvitationCopy } from "@/lib/invitations/invitation-copy";
import type { InvitationTemplateEntry } from "@/lib/invitations/templates";

export type HeroMode = "page" | "compact";

export type HeroProps = {
  template: InvitationTemplateEntry;
  locale: InvitationLocale;
  eventType: InvitationEventType;
  details: Pick<InvitationDetails, "hosts" | "title" | "date" | "time" | "venue" | "address" | "age">;
  mode: HeroMode;
  /** The names are the page's h1 only on a standalone invitation page. */
  headingLevel?: "h1" | "p";
};

/** Everything a hero needs, derived once from the 6 hero fields. */
export type HeroView = {
  template: InvitationTemplateEntry; locale: InvitationLocale; eventType: InvitationEventType; mode: HeroMode;
  copy: InvitationCopy; nameTag: "h1" | "p";
  hosts: string; split: HostSplit; scale: "s" | "m" | "l"; nameLength: number;
  title: string; titleScale: "s" | "m" | "l"; titleLength: number;
  date: DateParts | null; time: string; venue: string; address: string;
  age: number | null;
  /** The age the host entered (birthdays): templates show it as the big numeral. */
  enteredAge: number | null;
};

export function heroView({ template, locale, eventType, details: entered, mode, headingLevel }: HeroProps): HeroView {
  const details = visibleDetails(eventType, entered);
  const hosts = details.hosts.trim();
  const title = details.title.trim();
  const split = splitHosts(hosts);
  const enteredAge = eventType === "birthday" ? parseAge(details.age) : null;
  return {
    template, locale, eventType, mode, copy: copyFor(locale, eventType), nameTag: headingLevel ?? (mode === "page" ? "h1" : "p"),
    hosts, split, scale: nameScale(hostLines(split)), nameLength: longestWord(hosts),
    title, titleScale: nameScale([title]), titleLength: longestWord(title),
    date: dateParts(details.date, locale), time: details.time,
    venue: details.venue.trim(), address: details.address.trim(), age: enteredAge ?? ageFromTitle(title), enteredAge,
  };
}

/** The hosts as display type: name, joiner, name. Sized to fit its longest word (templates.css). */
export function Names({ view, className = "" }: { view: HeroView; className?: string }) {
  const Tag = view.nameTag;
  const { split } = view;
  return (
    <Tag className={`tpl-names ${className}`} data-scale={view.scale} data-script={/\p{Script=Cyrillic}/u.test(view.hosts) ? "cyrl" : "latn"} style={{ "--len": view.nameLength } as CSSProperties}>
      {"single" in split ? <span className="tpl-name">{split.single}</span> : (
        <>
          <span className="tpl-name">{split.first}</span>{" "}
          <span className="tpl-line2"><span className="tpl-joiner">{split.joiner}</span>{" "}<span className="tpl-name">{split.second}</span></span>
        </>
      )}
    </Tag>
  );
}

export function Kicker({ view, className = "" }: { view: HeroView; className?: string }) {
  return <p className={`tpl-kicker ${className}`}>{view.copy.invite}</p>;
}

/** "суббота · в 18:00" with the separators only between parts that exist. */
export function joinParts(parts: readonly string[], separator = " · ") {
  return parts.filter(Boolean).join(separator);
}

/** 4-point star used by night, campus and the confetti badge. */
export function FourPointStar({ className, size = 12 }: { className?: string; size?: number }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M12 0L14 10 24 12 14 14 12 24 10 14 0 12 10 10Z" fill="currentColor" />
    </svg>
  );
}
