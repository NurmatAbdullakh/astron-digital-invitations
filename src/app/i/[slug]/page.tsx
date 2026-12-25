import type { Viewport } from "next";
import { notFound } from "next/navigation";
import PublishedInvitation, { invitationViewport, loadInvitation, publishedInvitationMetadata } from "@/components/invitations/PublishedInvitation";
import { invitationLocales } from "@/lib/invitations/draft";

export const dynamic = "force-dynamic";
export const metadata = publishedInvitationMetadata;

export async function generateViewport({ params }: { params: Promise<{ slug: string }> }): Promise<Viewport> {
  return invitationViewport((await params).slug);
}

/** Short share link: served directly (no redirect), in the invitation's own language. */
export default async function ShortInvitationPage({ params }: { params: Promise<{ slug: string }> }) {
  const invitation = await loadInvitation((await params).slug);
  if (!invitation) notFound();
  const locale = invitationLocales.includes(invitation.locale) ? invitation.locale : "uz";
  return <PublishedInvitation invitation={invitation} locale={locale} />;
}
