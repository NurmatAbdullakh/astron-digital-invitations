import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Chips from "@/components/catalog/Chips";
import HeroCarousel from "@/components/catalog/HeroCarousel";
import { CatalogHeader, catalogCopy, Poster, Slide } from "@/components/catalog/parts";
import Rail from "@/components/catalog/Rail";
import SearchView from "@/components/catalog/SearchView";
import TabBar from "@/components/mobile/TabBar";
import { invitationEventTypes, type InvitationEventType } from "@/lib/invitations/draft";
import { designCount, eventTypeNames } from "@/lib/invitations/invitation-copy";
import { getInvitationTemplate, templatesFor } from "@/lib/invitations/templates";

const copy = {
  uz: {
    all: "Barchasi",
    stepsTitle: "Qanday ishlaydi", steps: [["Dizaynni tanlang", "Katalogni ko‘ring va har bir shablonni oldindan to‘liq ko‘rib chiqing."], ["Ma’lumotlarni kiriting", "Ismlar, sana va manzil — bir vaqtda bitta savol, jonli ko‘rinish bilan."], ["To‘lang va ulashing", "Click yoki Payme orqali to‘lovdan so‘ng doimiy havola va QR-kod olasiz."]],
    title: "Taklifnomalar katalogi", description: "Bayramingizga mos raqamli taklifnoma dizaynini tanlang.",
    heading: "Bayramingiz uchun o‘ziga xos taklifnoma",
  },
  ru: {
    all: "Все",
    stepsTitle: "Как это работает", steps: [["Выберите дизайн", "Посмотрите каталог и откройте любой шаблон целиком, прежде чем выбрать."], ["Заполните детали", "Имена, дата и место — по одному вопросу за раз, с живым предпросмотром."], ["Оплатите и поделитесь", "После оплаты через Click или Payme вы получите постоянную ссылку и QR-код."]],
    title: "Каталог приглашений", description: "Выберите дизайн цифрового приглашения для вашего события.",
    heading: "Приглашение для вашего особенного дня",
  },
  en: {
    all: "All",
    stepsTitle: "How it works", steps: [["Choose a design", "Browse the catalogue and open any template in full before you choose."], ["Add your details", "Names, date and venue — one question at a time, with a live preview."], ["Pay and share", "After paying with Click or Payme you get a permanent link and a QR code."]],
    title: "Invitation catalogue", description: "Choose a digital invitation design for your celebration.",
    heading: "A beautiful invitation for your special day",
  }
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

export default async function TemplatesPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ category?: string; q?: string | string[] }>;
}) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  if (!locales.includes(locale as Locale)) notFound();
  const lang = locale as Locale;
  const t = copy[lang];
  const ui = catalogCopy[lang];
  const category: InvitationEventType | "all" = invitationEventTypes.find((type) => type === query.category) ?? "all";
  const shown = templatesFor(category);
  const featured = category === "all"
    ? (["botanical", "night", "heritage", "editorial", "minimal"] as const).map(getInvitationTemplate)
    : shown.slice(0, 5);
  // Cards and links show the selected event, or each template's own first recommended event.
  const eventFor = (recommended: readonly InvitationEventType[]) => (category === "all" ? recommended[0]! : category);
  const eventNames = eventTypeNames[lang];
  if (query.q !== undefined) {
    return (
      <main className="cine">
        <CatalogHeader locale={lang} path="templates?q=" />
        <h1 className="cine-title">{ui.search}</h1>
        <SearchView locale={lang} initial={String(query.q).slice(0, 80)} />
        <TabBar locale={lang} active="search" />
      </main>
    );
  }
  return (
    <main className="cine">
      <CatalogHeader locale={lang} path="templates" />
      {/* Visually hidden (PO: no heading on the home screen); kept for screen readers and SEO. */}
      <h1 className="cine-title cine-title--hidden">{t.heading}</h1>

      <HeroCarousel key={category} labels={ui}>
        {featured.map((template, index) => <Slide key={template.id} template={template} locale={lang} type={eventFor(template.recommendedFor)} eager={index === 0} />)}
      </HeroCarousel>

      <Chips label={t.title} active={category}>
        <Link href={`/${locale}/templates`} scroll={false} aria-current={category === "all" ? "page" : undefined}>{t.all}</Link>
        {invitationEventTypes.map((type) => (
          <Link key={type} href={`/${locale}/templates?category=${type}`} scroll={false} aria-current={category === type ? "page" : undefined}>{eventNames[type]}</Link>
        ))}
      </Chips>

      {category === "all" ? (
        <div className="cine-rows">
          {invitationEventTypes.map((type) => (
            <Rail key={type} id={`row-${type}`} title={ui.rows[type]} previous={ui.previous} next={ui.next}>
              {templatesFor(type).map((template) => <Poster key={template.id} template={template} locale={lang} type={type} />)}
            </Rail>
          ))}
        </div>
      ) : (
        <section className="cine-row cine-filtered" aria-labelledby="row-selected">
          <div className="cine-row-head"><h2 id="row-selected">{ui.rows[category]}</h2><span>{designCount(shown.length, lang)}</span></div>
          <ul className="cine-grid">{shown.map((template) => <Poster key={template.id} template={template} locale={lang} type={category} />)}</ul>
        </section>
      )}

      <section className="cine-steps" id="how" aria-labelledby="catalog-steps-title">
        <h2 id="catalog-steps-title">{t.stepsTitle}</h2>
        <ol>{t.steps.map(([title, text]) => <li key={title}><h3>{title}</h3><p>{text}</p></li>)}</ol>
      </section>

      <footer className="cine-footer"><Link className="brand" href={`/${locale}`}><span className="brand-mark">a.</span><span>astron</span></Link><span>© {new Date().getFullYear()} Astron · Digital Invitations</span></footer>
      <TabBar locale={lang} active="catalog" />
    </main>
  );
}
