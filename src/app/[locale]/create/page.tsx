import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import InvitationBuilder from "./InvitationBuilder";
import { isInvitationTemplateId } from "@/lib/invitations/templates";

const locales = ["uz", "ru", "en"] as const;

const titles = { uz: "Taklifnoma yaratish", ru: "Создать приглашение", en: "Create invitation" } as const;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const title = titles[locale as (typeof locales)[number]] ?? titles.uz;
  return { title, robots: { index: false, follow: false } };
}

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function CreateInvitationPage({
  params,
  searchParams
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ type?: string; template?: string }>;
}) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  if (!locales.includes(locale as (typeof locales)[number])) notFound();
  if (!isInvitationTemplateId(query.template)) redirect(`/${locale}/templates`);
  return <InvitationBuilder locale={locale as (typeof locales)[number]} initialType={query.type ?? ""} initialTemplate={query.template} />;
}
