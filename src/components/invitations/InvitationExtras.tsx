import { directionsUrl, eventStart, visibleSchedule, type InvitationDetails, type InvitationLocale } from "@/lib/invitations/draft";
import { extrasCopy } from "@/lib/invitations/extras-copy";
import type { InvitationTemplateId } from "@/lib/invitations/templates";
import Countdown from "./Countdown";
import RsvpForm from "./RsvpForm";

/** Sections under the published invitation card: countdown, programme, directions and the reply form. */
export default function InvitationExtras({ slug, locale, template, details, guest }: { slug: string; locale: InvitationLocale; template: InvitationTemplateId; details: InvitationDetails; guest?: { code: string; name: string } | null }) {
  const t = extrasCopy[locale];
  const start = eventStart(details);
  const schedule = visibleSchedule(details.schedule);
  const route = directionsUrl(details);

  return (
    <div className={`invitation-extras invitation-extras--${template}`}>
      {start && <Countdown startsAt={start.toISOString()} labels={{ title: t.countdownTitle, days: t.days, hours: t.hours, minutes: t.minutes, seconds: t.seconds, today: t.today }} locale={locale} />}
      {schedule.length > 0 && <section className="extras-card extras-program scroll-reveal" aria-labelledby="program-title">
        <h2 id="program-title">{t.programTitle}</h2>
        <ol>{schedule.map((item, index) => <li key={index}><time>{item.time || "·"}</time><span>{item.label}</span></li>)}</ol>
      </section>}
      {route && <section className="extras-card extras-place scroll-reveal" aria-labelledby="place-title">
        <h2 id="place-title">{t.placeTitle}</h2>
        {details.venue && <strong>{details.venue}</strong>}
        {details.address && <p>{details.address}</p>}
        <a className="extras-route btn-sheen" href={route} target="_blank" rel="noopener noreferrer">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z" /><circle cx="12" cy="10" r="2.6" /></svg>
          {t.directions}
        </a>
      </section>}
      {details.rsvp && <RsvpForm slug={slug} t={t} guest={guest ?? null} />}
    </div>
  );
}
