import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import PublishedInvitation, { invitationViewport, loadInvitation } from "@/components/invitations/PublishedInvitation";
import { invitationSocialMetadata } from "@/lib/invitations/social-metadata";
import { invitationLocales } from "@/lib/invitations/draft";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const invitation = await loadInvitation(slug);
  if (!invitation) return { robots: { index: false, follow: false }, referrer: "no-referrer" };
  return invitationSocialMetadata(invitation, slug, `/i/${slug}`);
}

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
