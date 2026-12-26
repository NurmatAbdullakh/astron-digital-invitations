import type { InvitationDetails, InvitationEventType, InvitationLocale } from "@/lib/invitations/draft";
import { dateParts } from "@/lib/invitations/content";
import { copyFor, eventTypeNames, visibleDetails } from "@/lib/invitations/invitation-copy";
import { summitLines } from "./heroes/SummitHero";

/** The face of the access badge in the Summit intro. Decorative: the same facts are in the page. */
export default function SummitBadge({ locale, eventType, details }: { locale: InvitationLocale; eventType: InvitationEventType; details: InvitationDetails }) {
  const date = dateParts(visibleDetails(eventType, details).date, locale);
  const { headline, sub } = summitLines({ eventType, hosts: details.hosts.trim(), title: details.title.trim() });
  return (
    <div className="su-badge" lang={locale}>
      <p className="su-badge-type">{eventTypeNames[locale][eventType]}</p>
      <div className="su-badge-art" />
      <p className="su-badge-title" data-long={headline.length > 24 || undefined}>{headline}</p>
      {sub && <p className="su-badge-sub">{sub}</p>}
      <p className="su-badge-foot"><span>{date ? date.full : copyFor(locale, eventType).invite}</span><i /></p>
    </div>
  );
}
