import type { Metadata, Viewport } from "next";
import { entryTarget } from "@/lib/i18n/locale";
import LanguagePicker from "./LanguagePicker";

export const viewport: Viewport = { themeColor: "#0d0b0a", viewportFit: "cover" };
export const metadata: Metadata = { alternates: { canonical: "/", languages: { uz: "/uz/templates", ru: "/ru/templates", en: "/en/templates" } } };

export default async function HomePage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  return <LanguagePicker target={entryTarget((await searchParams).next)} />;
}
