import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TemplateThumb } from "@/components/invitations/TemplateHero";
import TiltCard from "@/components/motion/TiltCard";
import { invitationEventTypes, type InvitationEventType } from "@/lib/invitations/draft";
import { designCount, eventTypeNames, recommendedLabel, sampleDetails } from "@/lib/invitations/invitation-copy";
import { templatesFor } from "@/lib/invitations/templates";

const copy = {
  uz: {
    nav: "Shablonlar", badges: ["3 tilda", "Telefon uchun", "Doimiy havola va QR-kod"],
    stepsTitle: "Qanday ishlaydi", steps: [["Dizaynni tanlang", "Katalogni ko‘ring va har bir shablonni oldindan to‘liq ko‘rib chiqing."], ["Ma’lumotlarni kiriting", "Ismlar, sana va manzil — bir vaqtda bitta savol, jonli ko‘rinish bilan."], ["To‘lang va ulashing", "Click yoki Payme orqali to‘lovdan so‘ng doimiy havola va QR-kod olasiz."]],
    title: "Taklifnomalar katalogi", description: "Bayramingizga mos raqamli taklifnoma dizaynini tanlang.",
    eyebrow: "ASTRON · DIGITAL INVITATIONS", heading: "Bayramingiz uchun o‘ziga xos taklifnoma",
    intro: "Avval dizaynlarni ko‘ring. Yoqtirganingizni tanlang — qolganini bir necha sodda qadamda tayyorlaymiz.",
    all: "Farqi yo‘q", eventTypeLabel: "Tadbir turi",
    preview: "Ko‘rib chiqish", chooseHint: "Har bir dizaynni avval ko‘rib chiqishingiz mumkin."
  },
  ru: {
    nav: "Шаблоны", badges: ["3 языка", "Удобно с телефона", "Постоянная ссылка и QR-код"],
    stepsTitle: "Как это работает", steps: [["Выберите дизайн", "Посмотрите каталог и откройте любой шаблон целиком, прежде чем выбрать."], ["Заполните детали", "Имена, дата и место — по одному вопросу за раз, с живым предпросмотром."], ["Оплатите и поделитесь", "После оплаты через Click или Payme вы получите постоянную ссылку и QR-код."]],
    title: "Каталог приглашений", description: "Выберите дизайн цифрового приглашения для вашего события.",
    eyebrow: "ASTRON · DIGITAL INVITATIONS", heading: "Приглашение для вашего особенного дня",
    intro: "Сначала посмотрите дизайны. Выберите понравившийся — остальное подготовим вместе за несколько простых шагов.",
    all: "Неважно", eventTypeLabel: "Тип события",
    preview: "Посмотреть", chooseHint: "Откройте любой дизайн, чтобы увидеть его подробнее."
  },
  en: {
    nav: "Templates", badges: ["3 languages", "Made for phones", "Permanent link and QR code"],
    stepsTitle: "How it works", steps: [["Choose a design", "Browse the catalogue and open any template in full before you choose."], ["Add your details", "Names, date and venue — one question at a time, with a live preview."], ["Pay and share", "After paying with Click or Payme you get a permanent link and a QR code."]],
    title: "Invitation catalogue", description: "Choose a digital invitation design for your celebration.",
    eyebrow: "ASTRON · DIGITAL INVITATIONS", heading: "A beautiful invitation for your special day",
    intro: "Explore the designs first. Choose your favourite and we’ll guide you through the rest in a few simple steps.",
    all: "Any event", eventTypeLabel: "Event type",
    preview: "Preview", chooseHint: "Open any design to see a full preview before choosing."
  }
} as const;

const locales = ["uz", "ru", "en"] as const;
type Locale = keyof typeof copy;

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
  searchParams: Promise<{ category?: string }>;
}) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  if (!locales.includes(locale as Locale)) notFound();
  const lang = locale as Locale;
  const t = copy[lang];
  const category: InvitationEventType | "all" = invitationEventTypes.find((type) => type === query.category) ?? "all";
  const shown = templatesFor(category);
  // Cards and links show the selected event, or each template's own first recommended event.
  const eventFor = (recommended: readonly InvitationEventType[]) => (category === "all" ? recommended[0]! : category);
  const eventNames = eventTypeNames[lang];
  return (
    <main className="catalog-page">
      <header className="site-header catalog-header">
        <Link className="brand" href={`/${locale}`}><span className="brand-mark">a.</span><span>astron</span></Link>
        <nav className="main-nav" aria-label="Main navigation">
          <Link href={`/${locale}/templates`} aria-current="page">{t.nav}</Link>
        </nav>
        <div className="locale-switch" aria-label="Language">
          {(["uz", "ru", "en"] as const).map((code) => <Link key={code} href={`/${code}/templates`} aria-current={lang === code ? "page" : undefined}>{code.toUpperCase()}</Link>)}
        </div>
      </header>

      <section className="catalog-hero">
        <div className="hero-aurora" aria-hidden="true"><span /><span /></div>
        <div className="catalog-intro">
          <p className="catalog-eyebrow reveal-up">{t.eyebrow}</p>
          <h1 className="reveal-up" style={{ "--d": 1 } as React.CSSProperties}>{t.heading}</h1>
          <p className="catalog-lead reveal-up" style={{ "--d": 2 } as React.CSSProperties}>{t.intro}</p>
          <ul className="hero-badges reveal-up" style={{ "--d": 3 } as React.CSSProperties}>{t.badges.map((badge) => <li key={badge}>{badge}</li>)}</ul>
        </div>
        <div className="hero-fan" aria-hidden="true">
          {shown.slice(0, 3).map((template) => (
            <div className="hero-fan-card" key={template.id}>
              <div>
                <TemplateThumb className="tpl-thumb" decorative template={template} locale={lang} eventType={eventFor(template.recommendedFor)} details={sampleDetails(eventFor(template.recommendedFor), lang)} />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="catalog-content" aria-label={t.title}>
        <div className="catalog-toolbar">
          <div className="catalog-filter-group">
            <span className="catalog-filter-label">{t.eventTypeLabel}</span>
            <div className="catalog-filters" aria-label={t.eventTypeLabel}>
              <Link className={category === "all" ? "catalog-filter is-active" : "catalog-filter"} href={`/${locale}/templates`} aria-current={category === "all" ? "page" : undefined}>{t.all}</Link>
              {invitationEventTypes.map((type) => (
                <Link key={type} className={category === type ? "catalog-filter is-active" : "catalog-filter"}
                  href={`/${locale}/templates?category=${type}`} aria-current={category === type ? "page" : undefined}>{eventNames[type]}</Link>
              ))}
            </div>
          </div>
          <span className="catalog-count">{designCount(shown.length, lang)}</span>
        </div>

        <div className="catalog-grid">
          {shown.map((template) => {
            const event = eventFor(template.recommendedFor);
            const href = `/${locale}/templates/${template.id}?category=${event}`;
            const name = template.name[lang];
            return (
              <article className="catalog-card scroll-reveal" key={template.id}>
                <Link className="catalog-art-link" href={href} aria-label={`${t.preview}: ${name}`}>
                  <TiltCard className="catalog-art-frame">
                    <TemplateThumb className="tpl-thumb" decorative template={template} locale={lang} eventType={event} details={sampleDetails(event, lang)} />
                  </TiltCard>
                  <span className="catalog-preview-overlay" aria-hidden="true">{t.preview} <span>↗</span></span>
                </Link>
                <div className="catalog-card-body">
                  <div className="catalog-card-copy">
                    <span className="catalog-card-index">{String(template.order).padStart(2, "0")} / SIGNATURE</span>
                    <h2>{name}</h2>
                    <p>{template.description[lang]}</p>
                    <ul className="template-chips" aria-label={recommendedLabel[lang]}>
                      {template.recommendedFor.map((type) => <li key={type} className={type === category ? "is-active" : undefined}>{eventNames[type]}</li>)}
                    </ul>
                  </div>
                  <Link className="catalog-use-link" href={href}>{t.preview} <span aria-hidden="true">→</span></Link>
                </div>
              </article>
            );
          })}
        </div>
        <p className="catalog-help">{t.chooseHint}</p>
      </section>

      <section className="catalog-steps" aria-labelledby="catalog-steps-title">
        <h2 id="catalog-steps-title" className="scroll-reveal">{t.stepsTitle}</h2>
        <ol>{t.steps.map(([title, text]) => <li key={title} className="scroll-reveal"><h3>{title}</h3><p>{text}</p></li>)}</ol>
      </section>

      <footer className="catalog-footer"><Link className="brand" href={`/${locale}`}><span className="brand-mark">a.</span><span>astron</span></Link><span>© {new Date().getFullYear()} Astron · Digital Invitations</span></footer>
    </main>
  );
}
