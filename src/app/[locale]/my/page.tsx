import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { CatalogHeader, catalogCopy } from "@/components/catalog/parts";
import { invitationLocales, type InvitationLocale } from "@/lib/invitations/draft";
import TabBar from "@/components/mobile/TabBar";
import MyInvitations from "./MyInvitations";

const notes = {
  uz: "Ro‘yxat faqat shu qurilma va brauzerda saqlanadi.",
  ru: "Список хранится только на этом устройстве и в этом браузере.",
  en: "This list is kept only on this device, in this browser.",
} as const;

export const viewport: Viewport = { themeColor: "#0d0b0a", viewportFit: "cover" };

export function generateStaticParams() {
  return invitationLocales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: catalogCopy[locale as InvitationLocale]?.mine, robots: { index: false, follow: false } };
}

export default async function MyInvitationsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!invitationLocales.includes(locale as InvitationLocale)) notFound();
  const lang = locale as InvitationLocale;
  return (
    <main className="cine">
      <CatalogHeader locale={lang} path="my" />
      <div className="cine-mine">
        <h1 className="cine-title">{catalogCopy[lang].mine}</h1>
        <p className="cine-note">{notes[lang]}</p>
        <MyInvitations locale={lang} />
      </div>
      <TabBar locale={lang} active="mine" />
    </main>
  );
}
