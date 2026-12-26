import type { Metadata } from "next";
import { notFound } from "next/navigation";
import TemplatePage from "@/components/invitations/TemplatePage";
import { invitationDetailLimits, invitationEventTypes, invitationLocales, isValidIsoDate, isValidTime, type InvitationEventType, type InvitationLocale } from "@/lib/invitations/draft";
import { getInvitationTemplate } from "@/lib/invitations/templates";

export const metadata: Metadata = { title: "Digital invitation", robots: { index: false, follow: false }, referrer: "no-referrer" };

// The builder's free preview link: the invitation travels inside ?data=.
// Older links also carry `theme` (sage | rose | sand); it is accepted and ignored.
type SharedInvitation = {
  type: InvitationEventType; title: string; hosts: string; date: string; time: string;
  venue: string; address: string; message: string; template?: string; subtype?: string; age?: string;
};

const textFields = ["title", "hosts", "venue", "address", "message"] as const;

function isSharedInvitation(value: unknown): value is SharedInvitation {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const item = value as Record<string, unknown>;
  if (!["type", "date", "time", ...textFields].every((key) => typeof item[key] === "string")) return false;
  if (!invitationEventTypes.includes(item.type as InvitationEventType)) return false;
  if (["template", "subtype", "age"].some((key) => item[key] !== undefined && typeof item[key] !== "string")) return false;
  if (!textFields.every((key) => String(item[key]).length <= invitationDetailLimits[key])) return false;
  return String(item.hosts).trim().length > 0 && isValidIsoDate(String(item.date))
    && (item.time === "" || isValidTime(String(item.time)));
}

export default async function SharedInvitationPage({
  params, searchParams,
}: { params: Promise<{ locale: string }>; searchParams: Promise<{ data?: string }> }) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  if (!invitationLocales.includes(locale as InvitationLocale) || !query.data || query.data.length > 5000) notFound();
  let parsed: unknown;
  try { parsed = JSON.parse(query.data); } catch { notFound(); }
  if (!isSharedInvitation(parsed)) notFound();
  const { type, template, title, hosts, date, time, venue, address, message, subtype, age } = parsed;
  return (
    // Unknown or missing template ids fall back to botanical.
    <TemplatePage template={getInvitationTemplate(template)} locale={locale as InvitationLocale} eventType={type}
      details={{ title, hosts, date, time, venue, address, message, subtype, age }} mode="page" />
  );
}
