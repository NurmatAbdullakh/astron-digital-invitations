import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { catalogCopy } from "@/components/catalog/parts";
import { invitationLocales, type InvitationLocale } from "@/lib/invitations/draft";
import TabBar from "@/components/mobile/TabBar";
import MyInvitations from "./MyInvitations";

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
      <div className="cine-mine pick--bare">
        <h1 className="cine-title">{catalogCopy[lang].mine}</h1>
        <MyInvitations locale={lang} />
      </div>
      <TabBar locale={lang} active="mine" />
    </main>
  );
}
