import type { Metadata } from "next";
import type { InvitationRecord } from "@/server/invitations/repository";
import { publicInvitationUrl } from "./share-url";

const eventLabels = {
  uz: { wedding: "To‘y", birthday: "Tug‘ilgan kun", family: "Oilaviy bayram", corporate: "Korporativ tadbir", graduation: "Bitiruv" },
  ru: { wedding: "Свадьба", birthday: "День рождения", family: "Семейный праздник", corporate: "Корпоративное событие", graduation: "Выпускной" },
  en: { wedding: "Wedding", birthday: "Birthday", family: "Family celebration", corporate: "Corporate event", graduation: "Graduation" },
} as const;

const inviteCopy = {
  uz: "Sizni quvonchli kunimizga taklif qilamiz.",
  ru: "Приглашаем вас разделить с нами этот особенный день.",
  en: "You are invited to celebrate this special day with us.",
} as const;

function dateLabel(value: string, locale: string) {
  if (!value) return "";
  const date = new Date(`${value}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(date);
}

export function invitationSocialMetadata(invitation: InvitationRecord, slug: string, pathname: string): Metadata {
  const { locale, eventType, details } = invitation;
  const title = details.title.trim() || details.hosts.trim() || eventLabels[locale][eventType];
  const description = [
    details.hosts.trim(),
    dateLabel(details.date, locale),
    details.venue.trim(),
  ].filter(Boolean).join(" · ") || inviteCopy[locale];
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const url = publicInvitationUrl(slug, siteUrl);
  const image = `${siteUrl.replace(/\\/+$/, "")}${pathname}/opengraph-image`;

  return {
    title,
    description,
    robots: { index: false, follow: false },
    referrer: "no-referrer",
    openGraph: {
      type: "website",
      siteName: "Maktub by Astron",
      title,
      description,
      url,
      images: [{ url: image, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}
