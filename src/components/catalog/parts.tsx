import type { CSSProperties } from "react";
import Link from "next/link";
import LocaleLinks from "@/components/catalog/LocaleLinks";
import { TemplateThumb } from "@/components/invitations/TemplateHero";
import type { InvitationEventType, InvitationLocale } from "@/lib/invitations/draft";
import { queryString, type SourceCode } from "@/lib/invitations/entry-link";
import { eventTypeNames, sampleDetails } from "@/lib/invitations/invitation-copy";
import type { InvitationTemplateEntry } from "@/lib/invitations/templates";

export const catalogCopy = {
  uz: { fresh: "Yangi", search: "Qidiruv", mine: "Mening taklifnomalarim", catalog: "Katalog", how: "Qanday ishlaydi", choose: "Shablonni tanlash", pick: "Tanlash", view: "Ko‘rib chiqish", previous: "Orqaga", next: "Oldinga",
    rows: { wedding: "To‘y uchun", birthday: "Tug‘ilgan kun uchun", family: "Oilaviy bayram uchun", corporate: "Korporativ tadbir uchun", graduation: "Bitiruv uchun", newyear: "Yangi yil tabrigi", genderparty: "Gender party" } },
  ru: { fresh: "Новинка", search: "Поиск", mine: "Мои приглашения", catalog: "Каталог", how: "Как это работает", choose: "Выбрать шаблон", pick: "Выбрать", view: "Посмотреть", previous: "Назад", next: "Вперёд",
    rows: { wedding: "Для свадьбы", birthday: "Для дня рождения", family: "Для семейного праздника", corporate: "Для корпоратива", graduation: "Для выпускного", newyear: "Новогоднее поздравление", genderparty: "Гендер-пати" } },
  en: { fresh: "New", search: "Search", mine: "My invitations", catalog: "Catalogue", how: "How it works", choose: "Choose template", pick: "Choose", view: "Preview", previous: "Previous", next: "Next",
    rows: { wedding: "For weddings", birthday: "For birthdays", family: "For family celebrations", corporate: "For company events", graduation: "For graduations", newyear: "New Year greeting", genderparty: "Gender reveal party" } },
} as const;

export const previewHref = (locale: InvitationLocale, id: string, type?: InvitationEventType, src?: SourceCode, subtype?: string) => `/${locale}/templates/${id}${queryString({ type, subtype, src })}`;
/** Without a chosen event the guest is asked first: a birthday must never get a wedding title. */
export const createHref = (locale: InvitationLocale, id: string, type?: InvitationEventType, src?: SourceCode, subtype?: string) =>
  // A wedding also needs to know whose side it is from.
  type && !(type === "wedding" && !subtype) ? `/${locale}/create${queryString({ type, subtype, template: id, src })}` : `/${locale}/templates${queryString({ type, pick: id, src })}`;

/** The template's own palette, used for the glow around its art. */
export const glow = (template: InvitationTemplateEntry) => ({ "--g1": template.tokens.deco[0], "--g2": template.tokens.accent }) as CSSProperties;

export function Art({ template, locale, type, subtype }: { template: InvitationTemplateEntry; locale: InvitationLocale; type: InvitationEventType; subtype?: string }) {
  return <TemplateThumb className="tpl-thumb" decorative template={template} locale={locale} eventType={type} details={sampleDetails(type, locale, subtype, template.id)} />;
}

/** `type` picks the sample; `chosen` is the event the guest asked for, carried into the links. */
export function Poster({ template, locale, type, chosen, src }: { template: InvitationTemplateEntry; locale: InvitationLocale; type: InvitationEventType; chosen?: InvitationEventType; src?: SourceCode }) {
  const t = catalogCopy[locale];
  const name = template.name[locale];
  return (
    <li className="cine-card" style={glow(template)}>
      <div className="cine-poster">
        <Art template={template} locale={locale} type={type} />
        {template.id === "botanical" && <span className="cine-new">{t.fresh}</span>}
        <Link className="cine-poster-link" href={previewHref(locale, template.id, chosen, src)} aria-label={`${t.view}: ${name}`} />
        <div className="cine-actions">
          <Link className="cine-btn cine-btn--main" href={createHref(locale, template.id, chosen, src)} aria-label={`${t.pick}: ${name}`}>{t.pick}</Link>
          <Link className="cine-btn" href={previewHref(locale, template.id, chosen, src)} tabIndex={-1} aria-hidden="true">{t.view}</Link>
        </div>
      </div>
      <h3>{name}</h3>
      <span className="cine-tag">{eventTypeNames[locale][type]}</span>
    </li>
  );
}

export function CatalogHeader({ locale, path, query = "" }: { locale: InvitationLocale; path: string; query?: string }) {
  const t = catalogCopy[locale];
  return (
    <header className="cine-header">
      <Link className="brand" href={`/${locale}`}><span className="brand-mark">a.</span><span>astron</span></Link>
      <nav className="cine-nav" aria-label="Main navigation">
        <Link href={`/${locale}/templates`} aria-current={path === "templates" ? "page" : undefined}>{t.catalog}</Link>
        <Link href={`/${locale}/templates?q=`} aria-current={path === "templates?q=" ? "page" : undefined}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m16.5 16.5 4 4" /></svg>{t.search}</Link>
        <Link href={`/${locale}/my`} aria-current={path === "my" ? "page" : undefined}>{t.mine}</Link>
        <Link className="cine-nav-how" href={`/${locale}/templates#how`}>{t.how}</Link>
      </nav>
      <LocaleLinks locale={locale} path={`${path}${query}`} />
    </header>
  );
}
