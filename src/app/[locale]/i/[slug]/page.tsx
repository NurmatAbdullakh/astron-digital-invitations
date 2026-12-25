import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import PublishedInvitation, { invitationViewport, loadInvitation } from "@/components/invitations/PublishedInvitation";
import { invitationSocialMetadata } from "@/lib/invitations/social-metadata";
import { invitationLocales, type InvitationLocale } from "@/lib/invitations/draft";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!invitationLocales.includes(locale as InvitationLocale)) return { robots: { index: false, follow: false }, referrer: "no-referrer" };
  const invitation = await loadInvitation(slug);
  if (!invitation) return { robots: { index: false, follow: false }, referrer: "no-referrer" };
  return invitationSocialMetadata(invitation, slug, `/${locale}/i/${slug}`);
}

export async function generateViewport({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Viewport> {
  return invitationViewport((await params).slug);
}

/** Localized public address; links shared before /i/<slug> keep opening here. */
export default async function PublishedInvitationPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  if (!invitationLocales.includes(locale as InvitationLocale)) notFound();
  const invitation = await loadInvitation(slug);
  if (!invitation) notFound();
  return <PublishedInvitation invitation={invitation} locale={locale as InvitationLocale} />;
}
