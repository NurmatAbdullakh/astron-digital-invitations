import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import OfferLine from "@/components/catalog/OfferLine";
import { CatalogHeader, createHref, glow } from "@/components/catalog/parts";
import TemplatePage from "@/components/invitations/TemplatePage";
import { invitationLocales, type InvitationEventType, type InvitationLocale } from "@/lib/invitations/draft";
import { queryString, toEventType, toSourceCode, toSubtype } from "@/lib/invitations/entry-link";
import { eventTypeNames, invitationCopy, recommendedLabel, sampleDetails } from "@/lib/invitations/invitation-copy";
import { getInvitationTemplate, invitationTemplates, isInvitationTemplateId } from "@/lib/invitations/templates";

const labels = {
  uz: { title: "Shablon ko‘rinishi", back: "Katalogga qaytish", use: "Shu shablonni tanlash", collection: "ASTRON SIGNATURE COLLECTION", helper: "Bu dizayn namunasi. Keyingi bosqichda o‘z ismlaringiz, sana va manzilni kiritasiz." },
  ru: { title: "Предпросмотр шаблона", back: "Вернуться в каталог", use: "Выбрать этот шаблон", collection: "ASTRON SIGNATURE COLLECTION", helper: "Это пример оформления. На следующем шаге вы добавите свои имена, дату и место проведения." },
  en: { title: "Template preview", back: "Back to catalogue", use: "Use this template", collection: "ASTRON SIGNATURE COLLECTION", helper: "This is a design sample. In the next step, you’ll add your names, date and venue." },
} as const;

export const viewport: Viewport = { themeColor: "#0d0b0a" };

const isLocale = (value: string): value is InvitationLocale => invitationLocales.includes(value as InvitationLocale);

export async function generateMetadata({ params }: { params: Promise<{ locale: string; template: string }> }): Promise<Metadata> {
  const { locale, template } = await params;
  if (!isLocale(locale) || !isInvitationTemplateId(template)) return {};
  const t = labels[locale];
  const selected = getInvitationTemplate(template);
  const title = `${selected.name[locale]} — ${t.title}`;
  return {
    title, description: selected.description[locale],
    alternates: { canonical: `/${locale}/templates/${template}`, languages: Object.fromEntries(invitationLocales.map((lang) => [lang, `/${lang}/templates/${template}`])) },
    openGraph: { title, description: selected.description[locale], type: "website" },
    robots: { index: true, follow: true },
  };
}

export function generateStaticParams() {
  return invitationLocales.flatMap((locale) => invitationTemplates.map((template) => ({ locale, template: template.id })));
}

export default async function TemplatePreviewPage({
  params, searchParams,
}: { params: Promise<{ locale: string; template: string }>; searchParams: Promise<{ type?: string; subtype?: string; category?: string; src?: string }> }) {
  const [{ locale, template }, query] = await Promise.all([params, searchParams]);
  if (!isLocale(locale) || !isInvitationTemplateId(template)) notFound();
  const t = labels[locale];
  const selected = getInvitationTemplate(template);
  const recommended = selected.recommendedFor as readonly InvitationEventType[];
  // The event the guest chose (`category` is the older name). Without one the sample uses the first recommended event.
  const chosen = toEventType(query.type ?? query.category);
  const category = chosen ?? recommended[0]!;
  const subtype = toSubtype(chosen, query.subtype);
  const src = toSourceCode(query.src);
  const back = `/${locale}/templates${queryString({ type: chosen, subtype, src, view: chosen ? undefined : "all" })}`;
  return (
    <main className="template-detail-page">
      <CatalogHeader locale={locale} path={`templates/${template}`} query={queryString({ type: chosen, subtype, src })} />
      <section className="template-detail-layout">
        <Link className="template-detail-back" href={back}>← {t.back}</Link>
        <div className="template-detail-artwork" style={glow(selected)}>
          <div className="tpl-phone" role="region" aria-label={invitationCopy[locale].sampleFrame} tabIndex={0}>
            <TemplatePage template={selected} locale={locale} eventType={category} details={sampleDetails(category, locale, subtype)} mode="page" embedded />
          </div>
        </div>
        <div className="template-detail-copy">
          <span className="catalog-card-index">{t.collection} · {String(selected.order).padStart(2, "0")}</span>
          <h1>{selected.name[locale]}</h1>
          <OfferLine locale={locale} />
          <p>{selected.description[locale]}</p>
          <ul className="template-chips" aria-label={recommendedLabel[locale]}>
            {recommended.map((type) => <li key={type} className={type === category ? "is-active" : undefined}>{eventTypeNames[locale][type]}</li>)}
          </ul>
          <p className="template-detail-helper">{t.helper}</p>
          <Link className="template-detail-cta btn-sheen" href={createHref(locale, template, chosen, src, subtype)}>{t.use} <span aria-hidden="true">↗</span></Link>
          <Link className="template-detail-secondary" href={back}>{t.back}</Link>
        </div>
      </section>
    </main>
  );
}
