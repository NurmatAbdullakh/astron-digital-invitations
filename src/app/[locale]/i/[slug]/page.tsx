import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import TemplatePage from "@/components/invitations/TemplatePage";
import { invitationLocales, type InvitationLocale } from "@/lib/invitations/draft";
import { getInvitationTemplate } from "@/lib/invitations/templates";
import { getPublishedInvitation } from "@/server/invitations/service";

export const dynamic = "force-dynamic";

// Published invitations carry names, dates and venues. They stay out of search
// until the Product Owner decides otherwise (Issue #6, F: SEO policy).
export const metadata: Metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" };

// One database read per request, shared by the viewport colour and the page.
const loadInvitation = cache(async (slug: string) => {
  try {
    return await getPublishedInvitation(slug);
  } catch {
    // Storage unavailable: show the standard not-found page rather than an error stack.
    return null;
  }
});

export async function generateViewport({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Viewport> {
  const { slug } = await params;
  const invitation = await loadInvitation(slug);
  if (!invitation) return {};
  return { themeColor: getInvitationTemplate(invitation.templateId).tokens.heroBg };
}

/** Permanent public invitation, served from PostgreSQL by its opaque slug. */
export default async function PublishedInvitationPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  if (!invitationLocales.includes(locale as InvitationLocale)) notFound();
  const invitation = await loadInvitation(slug);
  if (!invitation) notFound();

  return (
    <TemplatePage template={getInvitationTemplate(invitation.templateId)} locale={locale as InvitationLocale}
      eventType={invitation.eventType} details={invitation.details} mode="page" envelope />
  );
}
