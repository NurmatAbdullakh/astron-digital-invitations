import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import EnvelopeIntro from "@/components/invitations/EnvelopeIntro";
import InvitationArtwork from "@/components/invitations/InvitationArtwork";
import InvitationExtras from "@/components/invitations/InvitationExtras";
import MusicToggle from "@/components/invitations/MusicToggle";
import { hasGift, invitationLocales, type InvitationLocale } from "@/lib/invitations/draft";
import { sealText } from "@/lib/invitations/initials";
import { getInvitationTemplate } from "@/lib/invitations/templates";
import { getGuestForLink } from "@/server/guests/service";
import { getPublishedInvitation, hasTrialEnded } from "@/server/invitations/service";
import { getInvitationPhotos } from "@/server/photos/service";
import { getPublicWishes } from "@/server/wishes/service";
import { extrasCopy } from "@/lib/invitations/extras-copy";

export const dynamic = "force-dynamic";

// Published invitations carry names, dates and venues. They stay out of search
// until the Product Owner decides otherwise (Issue #6, F: SEO policy).
export const metadata: Metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" };

const translations = {
  uz: { invite: "SIZNI TAKLIF ETAMIZ", date: "TADBIR SANASI", place: "MANZIL", note: "Sizni kutib qolamiz", back: "Siz ham taklifnoma yarating", open: "Taklifnomani ochish", trial: "Taklifnomaning sinov versiyasi", pausedTitle: "Taklifnoma hozircha faol emas", pausedHelp: "Uni tez orada ochish mumkin bo‘ladi. Havolani sizga yuborgan kishiga murojaat qiling." },
  ru: { invite: "ПРИГЛАШАЕМ ВАС", date: "ДАТА СОБЫТИЯ", place: "МЕСТО ПРОВЕДЕНИЯ", note: "Будем рады вас видеть", back: "Создайте своё приглашение", open: "Открыть приглашение", trial: "Пробная версия приглашения", pausedTitle: "Приглашение пока не активно", pausedHelp: "Скоро его снова можно будет открыть. Если вопрос срочный — напишите тому, кто прислал ссылку." },
  en: { invite: "YOU ARE INVITED", date: "EVENT DATE", place: "LOCATION", note: "We look forward to seeing you", back: "Create your own invitation", open: "Open invitation", trial: "Trial version of this invitation", pausedTitle: "This invitation is not active yet", pausedHelp: "It will be available again soon. If it is urgent, ask the person who sent you the link." },
} as const;

const dateLocales: Record<InvitationLocale, string> = { uz: "uz-UZ", ru: "ru-RU", en: "en-US" };

/** Permanent public invitation, served from PostgreSQL by its opaque slug. */
export default async function PublishedInvitationPage({ params, searchParams }: { params: Promise<{ locale: string; slug: string }>; searchParams: Promise<{ g?: string | string[] }> }) {
  const [{ locale, slug }, query] = await Promise.all([params, searchParams]);
  if (!invitationLocales.includes(locale as InvitationLocale)) notFound();

  let invitation;
  try {
    invitation = await getPublishedInvitation(slug);
  } catch {
    // Storage unavailable: show the standard not-found page rather than an error stack.
    notFound();
  }
  const t = translations[locale as InvitationLocale];
  if (!invitation) {
    // A free trial that ended without payment: guests who got the link see a calm note, no details.
    if (await hasTrialEnded(slug).catch(() => false)) {
      return (
        <main className="public-invitation-page public-invitation-paused">
          <section><span aria-hidden="true">✉</span><h1>{t.pausedTitle}</h1><p>{t.pausedHelp}</p></section>
          <footer className="public-invite-footer"><span>Astron · Digital invitations</span><Link href={`/${locale}/templates`}>{t.back} ↗</Link></footer>
        </main>
      );
    }
    notFound();
  }

  // A personal link (?g=code) greets the guest by name; anything else shows the general invitation.
  const guestCode = typeof query.g === "string" ? query.g : undefined;
  const guestRow = await getGuestForLink(slug, guestCode).catch(() => null);
  const guest = guestRow && guestCode ? { code: guestCode, name: guestRow.name } : null;
  const { details } = invitation;
  // Optional sections: a storage hiccup hides them instead of failing the page.
  const [photos, wishes, giftQr] = await Promise.all([
    getInvitationPhotos(invitation.id).catch(() => []),
    details.guestbook ? getPublicWishes(invitation.id).catch(() => []) : Promise.resolve([]),
    hasGift(details)
      ? QRCode.toDataURL(details.giftLink || details.giftCard, { width: 336, margin: 1, errorCorrectionLevel: "M", color: { dark: "#1f2a1f", light: "#ffffff" } }).catch(() => "")
      : Promise.resolve(""),
  ]);
  const formattedDate = details.date
    ? new Intl.DateTimeFormat(dateLocales[invitation.locale], { day: "numeric", month: "long", year: "numeric" }).format(new Date(`${details.date}T12:00:00`))
    : "";
  const template = getInvitationTemplate(invitation.templateId);

  return (
    <main className="public-invitation-page">
      {invitation.status !== "published" && <p className="public-trial-ribbon">{t.trial} · Astron</p>}
      <EnvelopeIntro openLabel={t.open} initials={sealText(details.hosts || details.title)} addressee={guest ? { label: extrasCopy[locale as InvitationLocale].to, name: guest.name } : undefined}>
        <InvitationArtwork template={template.id} theme={template.theme} invitationLabel={t.invite}
          dateCaption={t.date} hosts={details.hosts || details.title} title={details.title}
          date={formattedDate} time={details.time} locationLabel={t.place} venue={details.venue}
          address={details.address} message={details.message || t.note} />
        <InvitationExtras slug={slug} locale={locale as InvitationLocale} template={template.id} details={details} guest={guest} photos={photos} wishes={wishes} giftQr={giftQr} />
      </EnvelopeIntro>
      {details.music && <MusicToggle theme={details.music} storageKey={`astron:music:${slug}`} labels={{ on: extrasCopy[locale as InvitationLocale].musicOn, off: extrasCopy[locale as InvitationLocale].musicOff }} />}
      <footer className="public-invite-footer"><span>Astron · Digital invitations</span><Link href={`/${locale}/templates`}>{t.back} ↗</Link></footer>
    </main>
  );
}
