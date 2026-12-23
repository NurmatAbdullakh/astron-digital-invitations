import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import EnvelopeIntro from "@/components/invitations/EnvelopeIntro";
import InvitationArtwork from "@/components/invitations/InvitationArtwork";
import InvitationExtras from "@/components/invitations/InvitationExtras";
import { invitationLocales, type InvitationLocale } from "@/lib/invitations/draft";
import { sealText } from "@/lib/invitations/initials";
import { getInvitationTemplate } from "@/lib/invitations/templates";
import { getPublishedInvitation } from "@/server/invitations/service";

export const dynamic = "force-dynamic";

// Published invitations carry names, dates and venues. They stay out of search
// until the Product Owner decides otherwise (Issue #6, F: SEO policy).
export const metadata: Metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" };

const translations = {
  uz: { invite: "SIZNI TAKLIF ETAMIZ", date: "TADBIR SANASI", place: "MANZIL", note: "Sizni kutib qolamiz", back: "Siz ham taklifnoma yarating", open: "Taklifnomani ochish" },
  ru: { invite: "ПРИГЛАШАЕМ ВАС", date: "ДАТА СОБЫТИЯ", place: "МЕСТО ПРОВЕДЕНИЯ", note: "Будем рады вас видеть", back: "Создайте своё приглашение", open: "Открыть приглашение" },
  en: { invite: "YOU ARE INVITED", date: "EVENT DATE", place: "LOCATION", note: "We look forward to seeing you", back: "Create your own invitation", open: "Open invitation" },
} as const;

const dateLocales: Record<InvitationLocale, string> = { uz: "uz-UZ", ru: "ru-RU", en: "en-US" };

/** Permanent public invitation, served from PostgreSQL by its opaque slug. */
export default async function PublishedInvitationPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  if (!invitationLocales.includes(locale as InvitationLocale)) notFound();

  let invitation;
  try {
    invitation = await getPublishedInvitation(slug);
  } catch {
    // Storage unavailable: show the standard not-found page rather than an error stack.
    notFound();
  }
  if (!invitation) notFound();

  const t = translations[locale as InvitationLocale];
  const { details } = invitation;
  const formattedDate = details.date
    ? new Intl.DateTimeFormat(dateLocales[invitation.locale], { day: "numeric", month: "long", year: "numeric" }).format(new Date(`${details.date}T12:00:00`))
    : "";
  const template = getInvitationTemplate(invitation.templateId);

  return (
    <main className="public-invitation-page">
      <EnvelopeIntro openLabel={t.open} initials={sealText(details.hosts || details.title)}>
        <InvitationArtwork template={template.id} theme={template.theme} invitationLabel={t.invite}
          dateCaption={t.date} hosts={details.hosts || details.title} title={details.title}
          date={formattedDate} time={details.time} locationLabel={t.place} venue={details.venue}
          address={details.address} message={details.message || t.note} />
        <InvitationExtras slug={slug} locale={locale as InvitationLocale} template={template.id} details={details} />
      </EnvelopeIntro>
      <footer className="public-invite-footer"><span>Astron · Digital invitations</span><Link href={`/${locale}/templates`}>{t.back} ↗</Link></footer>
    </main>
  );
}
