import type { CSSProperties } from "react";
import Link from "next/link";
import { TemplateThumb } from "@/components/invitations/TemplateHero";
import type { InvitationEventType, InvitationLocale } from "@/lib/invitations/draft";
import { eventTypeNames, sampleDetails } from "@/lib/invitations/invitation-copy";
import type { InvitationTemplateEntry } from "@/lib/invitations/templates";

export const catalogCopy = {
  uz: { catalog: "Katalog", how: "Qanday ishlaydi", choose: "Shablonni tanlash", pick: "Tanlash", view: "Ko‘rib chiqish", previous: "Orqaga", next: "Oldinga",
    carousel: "Tanlangan dizaynlar", slide: "Slayd", pause: "Aylanishni to‘xtatish", play: "Aylanishni davom ettirish",
    rows: { wedding: "To‘y uchun", birthday: "Tug‘ilgan kun uchun", family: "Oilaviy bayram uchun", corporate: "Korporativ tadbir uchun", graduation: "Bitiruv uchun" } },
  ru: { catalog: "Каталог", how: "Как это работает", choose: "Выбрать шаблон", pick: "Выбрать", view: "Посмотреть", previous: "Назад", next: "Вперёд",
    carousel: "Избранные дизайны", slide: "Слайд", pause: "Остановить прокрутку", play: "Продолжить прокрутку",
    rows: { wedding: "Для свадьбы", birthday: "Для дня рождения", family: "Для семейного праздника", corporate: "Для корпоратива", graduation: "Для выпускного" } },
  en: { catalog: "Catalogue", how: "How it works", choose: "Choose template", pick: "Choose", view: "Preview", previous: "Previous", next: "Next",
    carousel: "Featured designs", slide: "Slide", pause: "Pause slideshow", play: "Resume slideshow",
    rows: { wedding: "For weddings", birthday: "For birthdays", family: "For family celebrations", corporate: "For company events", graduation: "For graduations" } },
} as const;

export const previewHref = (locale: InvitationLocale, id: string, type: InvitationEventType) => `/${locale}/templates/${id}?category=${type}`;
export const createHref = (locale: InvitationLocale, id: string, type: InvitationEventType) => `/${locale}/create?type=${type}&template=${id}`;

/** The template's own palette, used for the glow around its art. */
export const glow = (template: InvitationTemplateEntry) => ({ "--g1": template.tokens.deco[0], "--g2": template.tokens.accent }) as CSSProperties;

function Art({ template, locale, type }: { template: InvitationTemplateEntry; locale: InvitationLocale; type: InvitationEventType }) {
  return <TemplateThumb className="tpl-thumb" decorative template={template} locale={locale} eventType={type} details={sampleDetails(type, locale)} />;
}

export function Poster({ template, locale, type }: { template: InvitationTemplateEntry; locale: InvitationLocale; type: InvitationEventType }) {
  const t = catalogCopy[locale];
  const name = template.name[locale];
  return (
    <li className="cine-card" style={glow(template)}>
      <div className="cine-poster">
        <Art template={template} locale={locale} type={type} />
        {template.id === "botanical" && <span className="cine-premium">Premium</span>}
        <Link className="cine-poster-link" href={previewHref(locale, template.id, type)} aria-label={`${t.view}: ${name}`} />
        <div className="cine-actions">
          <Link className="cine-btn cine-btn--main" href={createHref(locale, template.id, type)} aria-label={`${t.pick}: ${name}`}>{t.pick}</Link>
          <Link className="cine-btn" href={previewHref(locale, template.id, type)} tabIndex={-1} aria-hidden="true">{t.view}</Link>
        </div>
      </div>
      <h3>{name}</h3>
      <p>{template.description[locale]}</p>
      <span className="cine-tag">{eventTypeNames[locale][type]}</span>
    </li>
  );
}

export function Slide({ template, locale, type, eager }: { template: InvitationTemplateEntry; locale: InvitationLocale; type: InvitationEventType; eager: boolean }) {
  const t = catalogCopy[locale];
  return (
    <article className="cine-slide" data-slide={template.id} data-eager={eager || undefined} style={glow(template)}>
      <div className="cine-slide-art"><Art template={template} locale={locale} type={type} /></div>
      <div className="cine-slide-copy">
        {template.id === "botanical" && <span className="cine-premium">Premium</span>}
        <h2>{template.name[locale]}</h2>
        <p>{template.description[locale]}</p>
        <p className="cine-types">{template.recommendedFor.map((item) => eventTypeNames[locale][item]).join(" · ")}</p>
        <div className="cine-cta">
          <Link className="cine-btn cine-btn--main" href={createHref(locale, template.id, type)}>{t.choose}</Link>
          <Link className="cine-btn" href={previewHref(locale, template.id, type)}>{t.view}</Link>
        </div>
      </div>
    </article>
  );
}

export function CatalogHeader({ locale, path }: { locale: InvitationLocale; path: string }) {
  const t = catalogCopy[locale];
  return (
    <header className="cine-header">
      <Link className="brand" href={`/${locale}`}><span className="brand-mark">a.</span><span>astron</span></Link>
      <nav className="cine-nav" aria-label="Main navigation">
        <Link href={`/${locale}/templates`} aria-current={path === "templates" ? "page" : undefined}>{t.catalog}</Link>
        <Link href={`/${locale}/templates#how`}>{t.how}</Link>
      </nav>
      <div className="cine-locales" aria-label="Language">
        {(["uz", "ru", "en"] as const).map((code) => <Link key={code} href={`/${code}/${path}`} aria-current={locale === code ? "page" : undefined}>{code.toUpperCase()}</Link>)}
      </div>
    </header>
  );
}
