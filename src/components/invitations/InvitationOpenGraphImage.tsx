import { ImageResponse } from "next/og";
import { notFound } from "next/navigation";
import { getInvitationTemplate } from "@/lib/invitations/templates";
import { loadInvitation } from "./PublishedInvitation";

const eventLabels = {
  uz: { wedding: "To‘y", birthday: "Tug‘ilgan kun", family: "Oilaviy bayram", corporate: "Korporativ tadbir", graduation: "Bitiruv" },
  ru: { wedding: "Свадьба", birthday: "День рождения", family: "Семейный праздник", corporate: "Корпоративное событие", graduation: "Выпускной" },
  en: { wedding: "Wedding", birthday: "Birthday", family: "Family celebration", corporate: "Corporate event", graduation: "Graduation" },
} as const;

const inviteLabels = { uz: "TAKLIFNOMA", ru: "ПРИГЛАШЕНИЕ", en: "INVITATION" } as const;

function formatDate(value: string, locale: string) {
  if (!value) return "";
  const date = new Date(`${value}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(date);
}

export async function invitationOpenGraphImage(slug: string) {
  const invitation = await loadInvitation(slug);
  if (!invitation) notFound();

  const template = getInvitationTemplate(invitation.templateId);
  const { details, locale, eventType } = invitation;
  const title = details.title.trim() || eventLabels[locale][eventType];
  const hosts = details.hosts.trim() || title;
  const date = formatDate(details.date, locale);
  const venue = details.venue.trim();

  return new ImageResponse(
    <div style={{
      width: "100%", height: "100%", display: "flex", position: "relative",
      backgroundColor: template.tokens.heroBg, color: template.tokens.heroInk,
      padding: "54px", fontFamily: "Georgia, serif",
    }}>
      <div style={{
        display: "flex", flexDirection: "column", justifyContent: "space-between",
        width: "100%", height: "100%", border: `1px solid ${template.tokens.line}`,
        padding: "34px 42px", position: "relative",
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px", fontFamily: "Arial, sans-serif", fontSize: 19, letterSpacing: "5px" }}>
            <span style={{ color: template.tokens.heroAccent }}>✦</span>
            <span>MAKTUB BY ASTRON</span>
          </div>
          <div style={{ display: "flex", color: template.tokens.heroAccent, fontFamily: "Arial, sans-serif", fontSize: 16, letterSpacing: "3px" }}>{inviteLabels[locale]}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "14px", maxWidth: "100%" }}>
          <div style={{ display: "flex", color: template.tokens.heroAccent, fontFamily: "Arial, sans-serif", fontSize: 18, letterSpacing: "4px" }}>{eventLabels[locale][eventType].toLocaleUpperCase(locale)}</div>
          <div style={{ display: "flex", fontSize: hosts.length > 28 ? 54 : 68, lineHeight: 1.08, maxWidth: "100%", overflow: "hidden" }}>{hosts}</div>
          <div style={{ display: "flex", fontFamily: "Arial, sans-serif", fontSize: 25, color: template.tokens.heroAccent }}>{title !== hosts ? title : ""}</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: "28px", fontFamily: "Arial, sans-serif" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: "8px", fontSize: 22 }}>
            {date && <div style={{ display: "flex" }}>{date}{details.time ? ` · ${details.time}` : ""}</div>}
            {venue && <div style={{ display: "flex", color: template.tokens.heroAccent }}>{venue}</div>}
          </div>
          <div style={{ display: "flex", color: template.tokens.heroAccent, fontSize: 16, letterSpacing: "3px" }}>YOU ARE INVITED</div>
        </div>
      </div>
      <div style={{ display: "flex", position: "absolute", right: 22, top: 22, width: 16, height: 16, borderRadius: 16, backgroundColor: template.tokens.heroAccent }} />
      <div style={{ display: "flex", position: "absolute", left: 22, bottom: 22, width: 16, height: 16, borderRadius: 16, backgroundColor: template.tokens.heroAccent }} />
    </div>,
    { width: 1200, height: 630 },
  );
}
