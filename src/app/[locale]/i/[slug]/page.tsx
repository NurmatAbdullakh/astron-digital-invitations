import type { Viewport } from "next";
import { notFound } from "next/navigation";
import PublishedInvitation, { invitationViewport, loadInvitation, publishedInvitationMetadata } from "@/components/invitations/PublishedInvitation";
import { invitationLocales, type InvitationLocale } from "@/lib/invitations/draft";

export const dynamic = "force-dynamic";
export const metadata = publishedInvitationMetadata;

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
