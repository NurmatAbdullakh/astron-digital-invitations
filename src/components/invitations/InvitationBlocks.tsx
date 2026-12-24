import Link from "next/link";
import type { DateParts } from "@/lib/invitations/content";
import { mapsSearchUrl, timePhrase } from "@/lib/invitations/content";
import type { InvitationLocale } from "@/lib/invitations/draft";
import type { InvitationCopy } from "@/lib/invitations/invitation-copy";
import type { InvitationTemplateId } from "@/lib/invitations/templates";
import { ClosingMark, FooterMark, MessageMark, SectionMark } from "./TemplateOrnaments";

// Blocks 2–7 of every template (spec §1.1). Written once; restyled only by tokens and [data-template] CSS.

type BlockBase = { template: InvitationTemplateId; index: number };

function PinIcon() {
  return (
    <svg className="tpl-pin" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <circle cx="12" cy="10" r="2.6" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

export function MessageBlock({ template, index, text, copy }: BlockBase & { text: string; copy: InvitationCopy }) {
  return (
    <section className="tpl-block tpl-message" aria-labelledby="tpl-message-title" data-index={index}>
      <h2 id="tpl-message-title" className="sr-only">{copy.messageTitle}</h2>
      <MessageMark template={template} position="before" />
      {/* Long messages get the editorial drop cap; a one-line note would look broken with it. */}
      <p className="tpl-message-text" data-long={text.length > 70 || undefined}>{text}</p>
      <MessageMark template={template} position="after" />
    </section>
  );
}

export function DateBlock({ template, index, date, time, locale, copy }: BlockBase & { date: DateParts; time: string; locale: InvitationLocale; copy: InvitationCopy }) {
  return (
    <section className="tpl-block tpl-date" aria-labelledby="tpl-date-title" data-index={index}>
      <header className="tpl-head"><SectionMark template={template} index={index} /><h2 id="tpl-date-title">{copy.dateTitle}</h2></header>
      <div className="tpl-card tpl-date-card">
        {/* A composed date (weekday | day + month | year); botanical shows it, others hide it. */}
        <p className="tpl-date-compose" aria-hidden="true">
          <span>{date.weekday}</span><span><b>{date.day}</b><small>{date.monthName}</small></span><span>{date.year}</span>
        </p>
        <div className="tpl-date-day">
          <span className="tpl-date-label">{copy.labels.date}</span>
          <p className="tpl-date-full">{date.full}</p>
          <p className="tpl-date-weekday">{date.weekday}</p>
        </div>
        {time && (
          <div className="tpl-date-time">
            <span className="tpl-date-label">{copy.labels.time}</span>
            <p className="tpl-date-clock"><span className="tpl-date-phrase">{timePhrase(time, locale)}</span><span className="tpl-date-value">{time}</span></p>
          </div>
        )}
      </div>
    </section>
  );
}

export function PlaceBlock({ template, index, venue, address, copy }: BlockBase & { venue: string; address: string; copy: InvitationCopy }) {
  return (
    <section className="tpl-block tpl-place" aria-labelledby="tpl-place-title" data-index={index}>
      <header className="tpl-head"><SectionMark template={template} index={index} /><h2 id="tpl-place-title">{copy.placeTitle}</h2></header>
      <div className="tpl-card tpl-place-card">
        {venue && <p className="tpl-place-venue">{venue}</p>}
        {address && <p className="tpl-place-address">{address}</p>}
        {address && (
          <a className="tpl-map" href={mapsSearchUrl(venue, address)} target="_blank" rel="noopener noreferrer">
            <PinIcon /><span>{copy.mapLink}</span><span className="sr-only"> ({copy.newTab})</span>
            <span className="tpl-map-arrow" aria-hidden="true">→</span>
          </a>
        )}
      </div>
    </section>
  );
}

export function ClosingBlock({ template, index, hosts, line }: BlockBase & { hosts: string; line: string }) {
  return (
    <div className="tpl-block tpl-closing" data-index={index}>
      <p className="tpl-closing-line">{line}</p>
      {hosts && <p className="tpl-signature">{hosts}</p>}
      <ClosingMark template={template} hosts={hosts} />
    </div>
  );
}

export function TemplateFooter({ template, locale, copy }: { template: InvitationTemplateId; locale: InvitationLocale; copy: InvitationCopy }) {
  return (
    <footer className="tpl-footer">
      <div className="tpl-footer-inner">
        <FooterMark template={template} />
        <p className="tpl-footer-brand">Astron<span className="tpl-footer-sep" aria-hidden="true" /> Digital invitations</p>
        <Link className="tpl-footer-link" href={`/${locale}/templates`}>{copy.back} <span aria-hidden="true">↗</span></Link>
      </div>
    </footer>
  );
}
