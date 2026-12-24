"use client";

import Link from "next/link";
import { LOCALES, saveLocale, type Locale } from "@/lib/i18n/locale";

/** Desktop header switcher; a tap is an explicit choice, so it is remembered. */
export default function LocaleLinks({ locale, path }: { locale: Locale; path: string }) {
  return (
    <div className="cine-locales" aria-label="Language">
      {LOCALES.map((code) => <Link key={code} href={`/${code}/${path}`} aria-current={locale === code ? "page" : undefined} onClick={() => saveLocale(code)}>{code.toUpperCase()}</Link>)}
    </div>
  );
}
