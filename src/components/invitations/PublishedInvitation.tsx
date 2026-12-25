import type { Metadata, Viewport } from "next";
import { cache } from "react";
import TemplatePage from "@/components/invitations/TemplatePage";
import type { InvitationLocale } from "@/lib/invitations/draft";
import { getInvitationTemplate } from "@/lib/invitations/templates";
import type { InvitationRecord } from "@/server/invitations/repository";
import { getPublishedInvitation } from "@/server/invitations/service";

// Shared by the short /i/<slug> page and the older /<locale>/i/<slug> page.

// Published invitations carry names, dates and venues. They stay out of search
// until the Product Owner decides otherwise (Issue #6, F: SEO policy).
export const publishedInvitationMetadata: Metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" };

// One database read per request, shared by the viewport colour and the page.
export const loadInvitation = cache(async (slug: string) => {
  try {
    return await getPublishedInvitation(slug);
  } catch {
    // Storage unavailable: show the standard not-found page rather than an error stack.
    return null;
  }
});

export async function invitationViewport(slug: string): Promise<Viewport> {
  const invitation = await loadInvitation(slug);
  if (!invitation) return {};
  return { themeColor: getInvitationTemplate(invitation.templateId).tokens.heroBg };
}

export default function PublishedInvitation({ invitation, locale }: { invitation: InvitationRecord; locale: InvitationLocale }) {
  return (
    <TemplatePage template={getInvitationTemplate(invitation.templateId)} locale={locale}
      eventType={invitation.eventType} details={invitation.details} mode="page" envelope />
  );
}
