import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CatalogHeader, catalogCopy, Poster } from "@/components/catalog/parts";
import Rail from "@/components/catalog/Rail";
import type { InvitationLocale } from "@/lib/invitations/draft";
import { templatesFor } from "@/lib/invitations/templates";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
const content = {
  wedding: {
    uz: ["To‘y taklifnomalari", "Eng muhim kuningizni yaqinlaringiz bilan chiroyli raqamli taklifnoma orqali baham ko‘ring.", "Nikoh oqshomingiz uchun nafis dizaynlar, tadbir sanasi, manzil va mehmonlar uchun barcha kerakli ma’lumotlar."],
    ru: ["Свадебные приглашения", "Поделитесь самым важным днём с близкими с помощью красивого цифрового приглашения.", "Элегантные дизайны, дата, место проведения и вся важная информация для гостей."],
    en: ["Wedding invitations", "Share your special day with the people you love through a beautiful digital invitation.", "Elegant designs, event date, venue details and everything your guests need to know."]
  },
  birthday: {
    uz: ["Tug‘ilgan kun taklifnomalari", "Yangi yoshingizni o‘zgacha uslubdagi taklifnoma bilan nishonlang.", "Quvnoq va zamonaviy dizaynlar orqali mehmonlaringizga bayram kayfiyatini ulashing."],
    ru: ["Приглашения на день рождения", "Отметьте новый год жизни с приглашением в особенном стиле.", "Яркие и современные дизайны, которые помогут передать настроение вашего праздника."],
    en: ["Birthday invitations", "Celebrate another year with an invitation that feels uniquely yours.", "Fresh, modern designs to share the excitement of your celebration with guests."]
  }
} as const;

const locales = ["uz", "ru", "en"] as const;
const categories = Object.keys(content) as (keyof typeof content)[];

export const viewport: Viewport = { themeColor: "#0d0b0a" };

export function generateStaticParams() {
  return locales.flatMap((locale) => categories.map((category) => ({ locale, category })));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; category: string }> }): Promise<Metadata> {
  const { locale, category } = await params;
  if (!locales.includes(locale as (typeof locales)[number]) || !categories.includes(category as keyof typeof content)) return {};
  const item = content[category as keyof typeof content][locale as keyof typeof content.wedding];
  return {
    title: item[0],
    description: item[1],
    alternates: {
      canonical: `/${locale}/${category}`,
      languages: Object.fromEntries(locales.map((lang) => [lang, `/${lang}/${category}`]))
    },
    openGraph: { title: item[0], description: item[1], url: `/${locale}/${category}`, type: "website" }
  };
}

export default async function EventCategoryPage({ params }: { params: Promise<{ locale: string; category: string }> }) {
  const { locale, category } = await params;
  // Occasions that are no longer offered: old links and search results land in the catalogue.
  if (locales.includes(locale as (typeof locales)[number]) && ["family", "corporate", "graduation"].includes(category)) redirect(`/${locale}/templates`);
  if (!locales.includes(locale as (typeof locales)[number]) || !categories.includes(category as keyof typeof content)) notFound();
  const item = content[category as keyof typeof content][locale as keyof typeof content.wedding];
  const catalog = locale === "ru" ? "Создать приглашение" : locale === "en" ? "Create invitation" : "Taklifnoma yaratish";
  const lang = locale as InvitationLocale;
  const type = category as keyof typeof content;
  const ui = catalogCopy[lang];
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: item[0],
    description: item[1],
    provider: { "@type": "Organization", name: "Astron", url: siteUrl },
    areaServed: "UZ"
  };
  return (
    <main className="cine category-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
      <CatalogHeader locale={lang} path={category} />
      <section className="category-hero">
        <p className="eyebrow">ASTRON DIGITAL INVITATIONS</p><h1>{item[0]}</h1><p className="hero-description">{item[1]}</p><p className="category-detail">{item[2]}</p>
        <Link className="cine-btn cine-btn--main" href={`/${locale}/templates?type=${category}`}>{catalog}</Link>
      </section>
      <div className="cine-rows">
        <Rail id="row-category" title={ui.rows[type]} previous={ui.previous} next={ui.next}>
          {templatesFor(type).map((template) => <Poster key={template.id} template={template} locale={lang} type={type} chosen={type} />)}
        </Rail>
      </div>
      <footer className="cine-footer"><Link className="brand" href={`/${locale}`}><span className="brand-mark">a.</span><span>astron</span></Link><span>© {new Date().getFullYear()} Astron · Digital Invitations</span></footer>
    </main>
  );
}
