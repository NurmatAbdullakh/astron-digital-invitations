import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import BackToQuestion from "@/components/catalog/BackToQuestion";
import Chips from "@/components/catalog/Chips";
import OccasionArt from "@/components/catalog/OccasionArt";
import OfferLine from "@/components/catalog/OfferLine";
import { Art, CatalogHeader, catalogCopy, createHref, glow, Poster, previewHref } from "@/components/catalog/parts";
import SearchView from "@/components/catalog/SearchView";
import TabBar from "@/components/mobile/TabBar";
import { offeredEventTypes } from "@/lib/invitations/draft";
import { newYearOpen, occasionKey, occasionName, occasions, occasionTemplates, weddingSides, type Occasion } from "@/lib/invitations/occasions";
import { queryString, toEventType, toSourceCode, toSubtype } from "@/lib/invitations/entry-link";
import { designCount, eventTypeNames } from "@/lib/invitations/invitation-copy";
import { catalogueOrder, getInvitationTemplate, isInvitationTemplateId } from "@/lib/invitations/templates";

const copy = {
  uz: {
    title: "Taklifnomalar katalogi", description: "Bayramingizga mos raqamli taklifnoma dizaynini tanlang.",
    question: "Qanday tadbir?", sideQuestion: "Qaysi marosim?", badge: "Tavsiya etamiz",
    start: "Shu dizayn bilan boshlash", allDesigns: "Barcha dizaynlar", all: "Barchasi", back: "Tadbir turini o‘zgartirish",
    stepsTitle: "Qanday ishlaydi", steps: [["Dizaynni tanlang", "Tadbir turini ayting va tavsiya qilingan dizaynlardan birini tanlang."], ["Ma’lumotlarni kiriting", "Ismlar, sana va manzil — jonli ko‘rinish bilan."], ["Kartaga o‘tkazing va ulashing", "Kartaga o‘tkazma qilib, chekni yuklaysiz. Tasdiqlangach, doimiy havola va QR-kod olasiz."]],
  },
  ru: {
    title: "Каталог приглашений", description: "Выберите дизайн цифрового приглашения для вашего события.",
    question: "Какое событие?", sideQuestion: "Какое торжество?", badge: "Рекомендуем",
    start: "Начать с этим дизайном", allDesigns: "Все дизайны", all: "Все", back: "Изменить тип события",
    stepsTitle: "Как это работает", steps: [["Выберите дизайн", "Назовите событие и выберите один из рекомендованных дизайнов."], ["Заполните детали", "Имена, дата и место — с живым предпросмотром."], ["Переведите на карту и поделитесь", "Переведите оплату на карту и загрузите чек. После подтверждения вы получите постоянную ссылку и QR-код."]],
  },
  en: {
    title: "Invitation catalogue", description: "Choose a digital invitation design for your celebration.",
    question: "What’s the event?", sideQuestion: "Which celebration?", badge: "We recommend",
    start: "Start with this design", allDesigns: "All designs", all: "All", back: "Change event type",
    stepsTitle: "How it works", steps: [["Choose a design", "Tell us the event and pick one of the recommended designs."], ["Add your details", "Names, date and venue, with a live preview."], ["Transfer and share", "Pay by card transfer and upload the receipt. Once it is confirmed you get a permanent link and a QR code."]],
  },
} as const;

const locales = ["uz", "ru", "en"] as const;
type Locale = keyof typeof copy;

export const viewport: Viewport = { themeColor: "#0d0b0a", viewportFit: "cover" };

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!locales.includes(locale as Locale)) return {};
  const t = copy[locale as Locale];
  return {
    title: t.title,
    description: t.description,
    alternates: { canonical: `/${locale}/templates`, languages: { uz: "/uz/templates", ru: "/ru/templates", en: "/en/templates" } },
    openGraph: { title: t.title, description: t.description, type: "website" }
  };
}

type Query = { type?: string; subtype?: string; category?: string; view?: string; pick?: string; src?: string; q?: string | string[] };

export default async function TemplatesPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Query> }) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  if (!locales.includes(locale as Locale)) notFound();
  const lang = locale as Locale;
  const t = copy[lang];
  const ui = catalogCopy[lang];
  const eventNames = eventTypeNames[lang];
  // `category` is the name older links use.
  // Out of season a New Year link opens the first screen.
  const seasonal = newYearOpen();
  const asked = toEventType(query.type ?? query.category);
  const type = asked === "newyear" && !seasonal ? undefined : asked;
  const subtype = toSubtype(type, query.subtype);
  const src = toSourceCode(query.src);
  const showAll = query.view === "all";
  const pick = isInvitationTemplateId(query.pick) ? query.pick : undefined;
  const shownTypes = offeredEventTypes.filter((item) => seasonal || item !== "newyear");
  const link = (params: Record<string, string | undefined>) => `/${lang}/templates${queryString({ ...params, src })}`;

  const askSide = type === "wedding" && !subtype;
  /** A tile goes on to the next question, or straight to the builder once the design is already picked. */
  const tile = (item: Occasion) => (
    <li key={occasionKey(item)}>
      <Link data-occasion={occasionKey(item)} href={pick && !(item.type === "wedding" && !item.subtype)
        ? createHref(lang, pick, item.type, src, item.subtype) : link({ type: item.type, subtype: item.subtype, pick })}>
        <OccasionArt occasion={occasionKey(item)} /><span>{occasionName(item, lang)}</span>
      </Link>
    </li>
  );

  if (query.q !== undefined) {
    return (
      <main className="cine">
        <CatalogHeader locale={lang} path="templates" query="?q=" />
        <h1 className="cine-title">{ui.search}</h1>
        <SearchView locale={lang} initial={String(query.q).slice(0, 80)} />
        <TabBar locale={lang} />
      </main>
    );
  }

  return (
    <main className="cine">
      <CatalogHeader locale={lang} path="templates" query={queryString({ type, subtype, view: showAll ? "all" : undefined, pick, src })} />

      {showAll ? (
        <section className="cine-filtered" aria-labelledby="all-title">
          <BackToQuestion href={link({})} label={t.back} />
          <div className="cine-row-head"><h1 id="all-title" className="pick-title">{t.allDesigns}</h1><span>{designCount((type ? [type] : shownTypes).reduce((sum, item) => sum + catalogueOrder(item).length, 0), lang)}</span></div>
          <OfferLine locale={lang} />
          <Chips label={t.question} active={type ?? "all"}>
            <Link href={link({ view: "all" })} replace scroll={false} aria-current={type ? undefined : "page"}>{t.all}</Link>
            {shownTypes.map((item) => (
              <Link key={item} href={link({ view: "all", type: item })} replace scroll={false} aria-current={type === item ? "page" : undefined}>{eventNames[item]}</Link>
            ))}
          </Chips>
          {/* Every event has its own designs: one list per event, never mixed (PO 2026-12-26). */}
          {(type ? [type] : shownTypes).map((item) => (
            <section key={item} className="cine-occasion" aria-label={eventNames[item]}>
              {type ? null : <h2 className="cine-occasion-title">{eventNames[item]}</h2>}
              <ul className="cine-grid">{catalogueOrder(item).map((template) => <Poster key={template.id} template={template} locale={lang} type={item} chosen={item} src={src} />)}</ul>
            </section>
          ))}
        </section>
      ) : askSide ? (
        <section className="pick" aria-labelledby="pick-title">
          <BackToQuestion href={link({ pick })} label={t.back} />
          <h1 id="pick-title" className="pick-title">{t.sideQuestion}</h1>
          <OfferLine locale={lang} />
          <ul className="pick-events">{weddingSides.map(tile)}</ul>
        </section>
      ) : type && !pick ? (
        <section className="pick" aria-labelledby="pick-title">
          <BackToQuestion href={link(type === "wedding" ? { type } : {})} label={t.back} />
          <p className="pick-badge">{t.badge}</p>
          <h1 id="pick-title" className="pick-title">{type === "wedding" ? occasionName({ type, subtype }, lang) : ui.rows[type]}</h1>
          <OfferLine locale={lang} />
          <ul className="pick-list">
            {occasionTemplates({ type, subtype }).map((template) => (
              <li key={template.id} className="pick-card" style={glow(template)}>
                <Link className="cine-poster pick-poster" href={previewHref(lang, template.id, type, src, subtype)} aria-label={`${ui.view}: ${template.name[lang]}`}>
                  <Art template={template} locale={lang} type={type} subtype={subtype} />
                </Link>
                <div className="pick-copy">
                  <h2>{template.name[lang]}</h2>
                  <Link className="pick-preview" href={previewHref(lang, template.id, type, src, subtype)}>{ui.view} →</Link>
                </div>
                <Link className="pick-start" href={createHref(lang, template.id, type, src, subtype)}>{t.start}</Link>
              </li>
            ))}
          </ul>
          <Link className="pick-all" href={link({ view: "all", type })}>{t.allDesigns} →</Link>
        </section>
      ) : (
        <>
          <section className="pick" aria-labelledby="pick-title">
            <h1 id="pick-title" className="pick-title">{t.question}</h1>
            <OfferLine locale={lang} />
            <ul className="pick-events">{occasions.filter((item) => (seasonal || item.type !== "newyear") && (!pick || getInvitationTemplate(pick).occasion === item.type)).map(tile)}</ul>
            <Link className="pick-all" href={link({ view: "all" })}>{t.allDesigns} →</Link>
          </section>
          <section className="cine-steps" id="how" aria-labelledby="catalog-steps-title">
            <h2 id="catalog-steps-title">{t.stepsTitle}</h2>
            <ol>{t.steps.map(([title, text]) => <li key={title}><h3>{title}</h3><p>{text}</p></li>)}</ol>
          </section>
        </>
      )}

      <footer className="cine-footer"><Link className="brand" href={`/${locale}`}><span className="brand-mark">a.</span><span>astron</span></Link><span>© {new Date().getFullYear()} Astron · Digital Invitations</span></footer>
      <TabBar locale={lang} active="catalog" />
    </main>
  );
}
