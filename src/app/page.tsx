import type { Metadata, Viewport } from "next";
import { entryTarget } from "@/lib/i18n/locale";
import { toEventType, toSourceCode, toSubtype } from "@/lib/invitations/entry-link";
import LanguagePicker from "./LanguagePicker";

export const viewport: Viewport = { themeColor: "#0d0b0a", viewportFit: "cover" };
export const metadata: Metadata = { alternates: { canonical: "/", languages: { uz: "/uz/templates", ru: "/ru/templates", en: "/en/templates" } } };

export default async function HomePage({ searchParams }: { searchParams: Promise<{ next?: string | string[]; type?: string; subtype?: string; src?: string }> }) {
  const query = await searchParams;
  const type = toEventType(query.type);
  return <LanguagePicker target={entryTarget(query.next)} type={type} subtype={toSubtype(type, query.subtype)} src={toSourceCode(query.src)} />;
}
