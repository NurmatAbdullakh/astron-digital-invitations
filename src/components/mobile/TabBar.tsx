"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { catalogCopy } from "@/components/catalog/parts";
import { useKeyboardViewport } from "@/components/mobile/useKeyboardViewport";
import { LOCALES, localeNames, saveLocale, swapLocale, type Locale } from "@/lib/i18n/locale";
import { pushBackHandler } from "@/lib/telegram/webapp";

export type Tab = "catalog" | "search" | "mine";

const copy = {
  uz: { nav: "Asosiy menyu", mine: "Taklifnomalarim", language: "Til", title: "Tilni tanlang", close: "Yopish" },
  ru: { nav: "Главное меню", mine: "Мои", language: "Язык", title: "Выберите язык", close: "Закрыть" },
  en: { nav: "Main menu", mine: "Mine", language: "Language", title: "Choose a language", close: "Close" },
} as const;

const icons = {
  catalog: <path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" />,
  search: <><circle cx="11" cy="11" r="7" /><path d="m16.5 16.5 4 4" /></>,
  mine: <path d="M3 6h18v12H3zm0 0 9 7 9-7" />,
  language: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18" /></>,
};
const Icon = ({ name }: { name: keyof typeof icons }) => <svg viewBox="0 0 24 24" aria-hidden="true">{icons[name]}</svg>;

/** Phone navigation (≤640px); desktop keeps the header links. */
export default function TabBar({ locale, active }: { locale: Locale; active: Tab }) {
  const t = copy[locale];
  const ui = catalogCopy[locale];
  const router = useRouter();
  const keyboard = useKeyboardViewport();
  const sheet = useRef<HTMLDialogElement>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  useEffect(() => {
    if (!sheetOpen) return;
    return pushBackHandler(() => sheet.current?.close());
  }, [sheetOpen]);

  function retap(event: MouseEvent, tab: Tab) {
    if (tab !== active) return;
    event.preventDefault();
    if (tab === "search") document.getElementById("template-search")?.focus();
    else window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function choose(code: Locale) {
    saveLocale(code);
    sheet.current?.close();
    if (code !== locale) router.replace(swapLocale(window.location.pathname, window.location.search, code));
  }

  const tabs = [
    { tab: "catalog", href: `/${locale}/templates`, label: ui.catalog, aria: undefined },
    { tab: "search", href: `/${locale}/templates?q=`, label: ui.search, aria: undefined },
    { tab: "mine", href: `/${locale}/my`, label: t.mine, aria: ui.mine },
  ] as const;

  return (
    <>
      <nav className="tabbar" aria-label={t.nav} data-hidden={keyboard || undefined}>
        {tabs.map(({ tab, href, label, aria }) => (
          <Link key={tab} href={href} replace aria-label={aria} aria-current={tab === active ? "page" : undefined} onClick={(event) => retap(event, tab)}>
            <Icon name={tab} /><span>{label}</span>
          </Link>
        ))}
        <button type="button" aria-haspopup="dialog" aria-expanded={sheetOpen} onClick={() => { sheet.current?.showModal(); setSheetOpen(true); }}>
          <Icon name="language" /><span>{t.language}</span>
        </button>
      </nav>
      <dialog className="lang-sheet" ref={sheet} aria-labelledby="lang-sheet-title" onClose={() => setSheetOpen(false)}
        onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
        <div className="lang-sheet-body">
          <h2 id="lang-sheet-title">{t.title}</h2>
          {LOCALES.map((code) => (
            <button key={code} type="button" lang={code} aria-current={code === locale ? "true" : undefined} onClick={() => choose(code)}>
              {localeNames[code]}{code === locale && <span aria-hidden="true">✓</span>}
            </button>
          ))}
          <button type="button" className="lang-sheet-close" onClick={() => sheet.current?.close()}>{t.close}</button>
        </div>
      </dialog>
    </>
  );
}
