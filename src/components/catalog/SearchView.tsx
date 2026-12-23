"use client";

import { useState } from "react";
import { Poster } from "@/components/catalog/parts";
import type { InvitationLocale } from "@/lib/invitations/draft";
import { designCount } from "@/lib/invitations/invitation-copy";
import { searchTemplates } from "@/lib/invitations/search";

const copy = {
  uz: { label: "Nom, tavsif yoki tadbir turi bo‘yicha", placeholder: "Masalan: to‘y", emptyTitle: "Hech narsa topilmadi", emptyHelp: "Boshqa so‘z yozib ko‘ring yoki barcha dizaynlarni ko‘ring.", reset: "Qidiruvni tozalash" },
  ru: { label: "По названию, описанию или событию", placeholder: "Например: свадьба", emptyTitle: "Ничего не нашлось", emptyHelp: "Попробуйте другое слово или посмотрите все дизайны.", reset: "Сбросить поиск" },
  en: { label: "By name, description or event", placeholder: "For example: wedding", emptyTitle: "Nothing found", emptyHelp: "Try another word or browse all designs.", reset: "Reset search" },
} as const;

export default function SearchView({ locale, initial }: { locale: InvitationLocale; initial: string }) {
  const t = copy[locale];
  const [query, setQuery] = useState(initial);
  const hits = searchTemplates(query);

  function change(value: string) {
    setQuery(value);
    // Keeps the address shareable without a server round trip.
    window.history.replaceState(null, "", `?q=${encodeURIComponent(value)}`);
  }

  return (
    <>
      <form className="cine-search" role="search" onSubmit={(event) => { event.preventDefault(); (document.activeElement as HTMLElement | null)?.blur(); }}>
        <label htmlFor="template-search">{t.label}</label>
        <div className="cine-field">
          <input id="template-search" type="search" name="q" autoFocus autoComplete="off" maxLength={80} value={query} placeholder={t.placeholder} onChange={(event) => change(event.target.value)} />
          {query && <button type="button" className="cine-btn" aria-label={t.reset} onClick={() => { change(""); document.getElementById("template-search")?.focus(); }}>✕</button>}
        </div>
        <p className="cine-search-count" role="status">{designCount(hits.length, locale)}</p>
      </form>
      {hits.length > 0 ? (
        <ul className="cine-grid">{hits.map(({ template, type }) => <Poster key={template.id} template={template} locale={locale} type={type} />)}</ul>
      ) : (
        <div className="cine-empty">
          <h2>{t.emptyTitle}</h2>
          <p>{t.emptyHelp}</p>
          <button type="button" className="cine-btn cine-btn--main" onClick={() => change("")}>{t.reset}</button>
        </div>
      )}
    </>
  );
}
