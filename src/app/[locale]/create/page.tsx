import { newYearOpen } from "@/lib/invitations/occasions";
import type { Metadata, Viewport } from "next";
import { notFound, redirect } from "next/navigation";
import InvitationBuilder from "./InvitationBuilder";
import { invitationEventTypes, isOffered } from "@/lib/invitations/draft";
import { queryString, toSourceCode, toSubtype } from "@/lib/invitations/entry-link";
import { getInvitationTemplate, isInvitationTemplateId } from "@/lib/invitations/templates";

const locales = ["uz", "ru", "en"] as const;

const titles = { uz: "Taklifnoma yaratish", ru: "Создать приглашение", en: "Create invitation" } as const;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const title = titles[locale as (typeof locales)[number]] ?? titles.uz;
  return { title, robots: { index: false, follow: false } };
}

// Android shrinks the page for the keyboard; iOS is handled in the builder.
export const viewport: Viewport = { interactiveWidget: "resizes-content", viewportFit: "cover" };

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function CreateInvitationPage({
  params,
  searchParams
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ type?: string; subtype?: string; template?: string; src?: string }>;
}) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  if (!locales.includes(locale as (typeof locales)[number])) notFound();
  // Any type: a draft of one that is no longer offered can still be finished.
  const type = invitationEventTypes.find((item) => item === query.type);
  const src = toSourceCode(query.src);
  if (!isInvitationTemplateId(query.template)) redirect(`/${locale}/templates${queryString({ type, src })}`);
  // No event in the link: ask, instead of guessing the headline.
  if (!type) redirect(`/${locale}/templates${queryString({ pick: query.template, src })}`);
  // A design belongs to one event: an offered event with another event's design goes back to its own designs.
  if (isOffered(type) && getInvitationTemplate(query.template).occasion !== type) redirect(`/${locale}/templates${queryString({ type, subtype: query.subtype, src })}`);
  return <InvitationBuilder newYear={newYearOpen()} locale={locale as (typeof locales)[number]} initialType={type} initialSubtype={toSubtype(type, query.subtype)} initialTemplate={query.template} />;
}
