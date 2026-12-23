import { isInvitationTemplateId, type InvitationTemplateId } from "./templates";

// Shared draft contract: the builder uses it before sending, the API uses it
// as the authoritative validation before anything reaches PostgreSQL.

export const invitationLocales = ["uz", "ru", "en"] as const;
export type InvitationLocale = (typeof invitationLocales)[number];

export const invitationEventTypes = ["wedding", "birthday", "family", "corporate", "graduation"] as const;
export type InvitationEventType = (typeof invitationEventTypes)[number];

export const invitationDetailLimits = { title: 90, hosts: 70, venue: 80, address: 140, message: 220, mapUrl: 300, scheduleLabel: 60, scheduleItems: 6, giftHolder: 60, giftLink: 300, giftNote: 160 } as const;

/** Background music is generated in the browser (no recordings, no licences): one of these moods, or none. */
export const invitationMusicThemes = ["tender", "waltz", "silk"] as const;
export type InvitationMusicTheme = (typeof invitationMusicThemes)[number];

export type ScheduleItem = { time: string; label: string };

export type InvitationDetails = {
  title: string;
  hosts: string;
  date: string;
  time: string;
  venue: string;
  address: string;
  message: string;
  /** Optional link to the venue on a map service; empty means "build a search link from the address". */
  mapUrl: string;
  /** Programme of the day, in the order the hosts entered it. */
  schedule: ScheduleItem[];
  /** Guests can answer whether they come. Missing in invitations saved before this field existed: off. */
  rsvp: boolean;
  /** Background music mood; empty means no music. */
  music: InvitationMusicTheme | "";
  /** Guests can leave public wishes on the invitation. */
  guestbook: boolean;
  /** Card for gifts: digits only, 16–19 of them, or empty for no gift section. */
  giftCard: string;
  giftHolder: string;
  /** Optional payment link (Click, Payme, a bank's transfer page); shown as a button and a QR code. */
  giftLink: string;
  giftNote: string;
};

// Map links open in the guest's browser, so only well-known map services are accepted.
const mapHosts = [
  /^(www\.)?google\.(com|ru|uz|co\.uz|kz)$/, /^maps\.google\.(com|ru|uz|co\.uz|kz)$/, /^maps\.app\.goo\.gl$/, /^goo\.gl$/,
  /^(www\.)?yandex\.(ru|uz|com|kz)$/, /^yandex\.(ru|uz|com|kz)$/, /^(www\.)?2gis\.(uz|ru|com|kz)$/, /^go\.2gis\.com$/,
];

export function isAllowedMapUrl(value: string) {
  let url: URL;
  try { url = new URL(value); } catch { return false; }
  if (url.protocol !== "https:" || url.username || url.password || url.port) return false;
  const host = url.hostname.toLowerCase();
  if (!mapHosts.some((pattern) => pattern.test(host))) return false;
  // google.* and yandex.* serve many products; only their map pages count.
  if (/google\./.test(host) && !host.startsWith("maps.") && !url.pathname.startsWith("/maps")) return false;
  if (/yandex\./.test(host) && !url.pathname.startsWith("/maps")) return false;
  if (host === "goo.gl" && !url.pathname.startsWith("/maps")) return false;
  return true;
}

// Gift links open a payment page, so only payment services and banks of Uzbekistan are accepted.
const giftHosts = ["click.uz", "payme.uz", "paycom.uz", "uzum.uz", "uzumbank.uz", "tbcbank.uz", "kapitalbank.uz", "anorbank.uz", "hamkorbank.uz", "ipakyulibank.uz", "aloqabank.uz", "xb.uz", "paynet.uz"];

export function isAllowedGiftUrl(value: string) {
  let url: URL;
  try { url = new URL(value); } catch { return false; }
  if (url.protocol !== "https:" || url.username || url.password || url.port) return false;
  const host = url.hostname.toLowerCase();
  return giftHosts.some((allowed) => host === allowed || host.endsWith(`.${allowed}`));
}

/** Card numbers are kept as digits; guests see them in groups of four. */
export function normalizeCardNumber(value: string) {
  return value.replace(/[\s-]/g, "");
}

export function isValidCardNumber(value: string) {
  return /^\d{16,19}$/.test(value);
}

export function formatCardNumber(value: string) {
  return value.replace(/(\d{4})(?=\d)/g, "$1 ");
}

export type InvitationDraftInput = {
  locale: InvitationLocale;
  eventType: InvitationEventType;
  templateId: InvitationTemplateId;
  details: InvitationDetails;
};

export type DraftValidationResult = { ok: true; value: InvitationDraftInput } | { ok: false; field: string };

export function isValidIsoDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function isValidTime(value: string) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

// Control characters other than line breaks have no place in invitation text.
const controlCharacters = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;

/**
 * Validates a draft. Drafts may be incomplete (no names or date yet); the
 * stricter completeness check belongs to checkout/publishing.
 */
export function validateInvitationDraft(raw: unknown): DraftValidationResult {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { ok: false, field: "body" };
  const input = raw as Record<string, unknown>;

  if (!invitationLocales.includes(input.locale as InvitationLocale)) return { ok: false, field: "locale" };
  if (!invitationEventTypes.includes(input.eventType as InvitationEventType)) return { ok: false, field: "eventType" };
  if (!isInvitationTemplateId(input.templateId)) return { ok: false, field: "templateId" };

  const details = input.details;
  if (!details || typeof details !== "object" || Array.isArray(details)) return { ok: false, field: "details" };
  const source = details as Record<string, unknown>;
  const allowed = new Set(["title", "hosts", "date", "time", "venue", "address", "message", "mapUrl", "schedule", "rsvp", "music", "guestbook", "giftCard", "giftHolder", "giftLink", "giftNote"]);
  for (const key of Object.keys(source)) if (!allowed.has(key)) return { ok: false, field: `details.${key}` };

  const text = (key: "title" | "hosts" | "date" | "time" | "venue" | "address" | "message" | "mapUrl" | "music" | "giftCard" | "giftHolder" | "giftLink" | "giftNote") => {
    const value = source[key] ?? "";
    return typeof value === "string" ? value : null;
  };
  const result = {} as InvitationDetails;
  for (const key of ["title", "hosts", "venue", "address", "message"] as const) {
    const value = text(key);
    if (value === null || value.length > invitationDetailLimits[key] || controlCharacters.test(value)) {
      return { ok: false, field: `details.${key}` };
    }
    result[key] = value;
  }
  const date = text("date");
  if (date === null || (date !== "" && !isValidIsoDate(date))) return { ok: false, field: "details.date" };
  const time = text("time");
  if (time === null || (time !== "" && !isValidTime(time))) return { ok: false, field: "details.time" };
  result.date = date;
  result.time = time;

  const mapUrl = text("mapUrl");
  if (mapUrl === null || mapUrl.length > invitationDetailLimits.mapUrl || (mapUrl.trim() !== "" && !isAllowedMapUrl(mapUrl.trim()))) {
    return { ok: false, field: "details.mapUrl" };
  }
  result.mapUrl = mapUrl.trim();

  const schedule = source.schedule ?? [];
  if (!Array.isArray(schedule) || schedule.length > invitationDetailLimits.scheduleItems) return { ok: false, field: "details.schedule" };
  result.schedule = [];
  for (const item of schedule) {
    if (!item || typeof item !== "object" || Array.isArray(item)) return { ok: false, field: "details.schedule" };
    const entry = item as Record<string, unknown>;
    if (Object.keys(entry).some((key) => key !== "time" && key !== "label")) return { ok: false, field: "details.schedule" };
    const itemTime = entry.time ?? "";
    const label = entry.label ?? "";
    if (typeof itemTime !== "string" || (itemTime !== "" && !isValidTime(itemTime))) return { ok: false, field: "details.schedule" };
    if (typeof label !== "string" || label.length > invitationDetailLimits.scheduleLabel || controlCharacters.test(label) || /[\r\n]/.test(label)) {
      return { ok: false, field: "details.schedule" };
    }
    result.schedule.push({ time: itemTime, label });
  }

  const rsvp = source.rsvp ?? false;
  if (typeof rsvp !== "boolean") return { ok: false, field: "details.rsvp" };
  result.rsvp = rsvp;

  const music = text("music");
  if (music === null || (music !== "" && !invitationMusicThemes.includes(music as InvitationMusicTheme))) return { ok: false, field: "details.music" };
  result.music = music as InvitationMusicTheme | "";

  const guestbook = source.guestbook ?? false;
  if (typeof guestbook !== "boolean") return { ok: false, field: "details.guestbook" };
  result.guestbook = guestbook;

  const giftCard = text("giftCard");
  if (giftCard === null || (giftCard !== "" && !isValidCardNumber(giftCard))) return { ok: false, field: "details.giftCard" };
  result.giftCard = giftCard;
  for (const key of ["giftHolder", "giftNote"] as const) {
    const value = text(key);
    if (value === null || value.length > invitationDetailLimits[key] || controlCharacters.test(value) || (key === "giftHolder" && /[\r\n]/.test(value))) {
      return { ok: false, field: `details.${key}` };
    }
    result[key] = value;
  }
  const giftLink = text("giftLink");
  if (giftLink === null || giftLink.length > invitationDetailLimits.giftLink || (giftLink.trim() !== "" && !isAllowedGiftUrl(giftLink.trim()))) {
    return { ok: false, field: "details.giftLink" };
  }
  result.giftLink = giftLink.trim();

  return {
    ok: true,
    value: {
      locale: input.locale as InvitationLocale,
      eventType: input.eventType as InvitationEventType,
      templateId: input.templateId,
      details: result,
    },
  };
}

/** A draft is ready to be ordered/published once the required fields are present. */
export function isInvitationComplete(details: InvitationDetails) {
  return details.hosts.trim().length > 0 && isValidIsoDate(details.date);
}

/**
 * Details as stored. Invitations saved before the map, schedule, RSVP, music, guest book and gift fields
 * existed lack them; readers get safe defaults instead of undefined.
 */
export function normalizeDetails(stored: Partial<InvitationDetails> | null | undefined): InvitationDetails {
  const value = stored ?? {};
  return {
    title: value.title ?? "",
    hosts: value.hosts ?? "",
    date: value.date ?? "",
    time: value.time ?? "",
    venue: value.venue ?? "",
    address: value.address ?? "",
    message: value.message ?? "",
    mapUrl: value.mapUrl ?? "",
    schedule: Array.isArray(value.schedule) ? value.schedule : [],
    rsvp: value.rsvp === true,
    music: invitationMusicThemes.includes(value.music as InvitationMusicTheme) ? (value.music as InvitationMusicTheme) : "",
    guestbook: value.guestbook === true,
    giftCard: typeof value.giftCard === "string" ? value.giftCard : "",
    giftHolder: typeof value.giftHolder === "string" ? value.giftHolder : "",
    giftLink: typeof value.giftLink === "string" ? value.giftLink : "",
    giftNote: typeof value.giftNote === "string" ? value.giftNote : "",
  };
}

/** The gift section shows when the hosts gave a card or a payment link. */
export function hasGift(details: Pick<InvitationDetails, "giftCard" | "giftLink">) {
  return Boolean(details.giftCard || details.giftLink);
}

/** Schedule rows the guest should see: rows with a label, ordered by time when every row has one. */
export function visibleSchedule(schedule: ScheduleItem[]) {
  const rows = schedule.filter((item) => item.label.trim());
  return rows.every((item) => item.time) ? [...rows].sort((a, b) => a.time.localeCompare(b.time)) : rows;
}

/** The link behind "Directions": the hosts' map link, or a map search for the venue and address. */
export function directionsUrl(details: Pick<InvitationDetails, "mapUrl" | "venue" | "address">) {
  if (details.mapUrl && isAllowedMapUrl(details.mapUrl)) return details.mapUrl;
  const query = [details.venue, details.address].map((part) => part.trim()).filter(Boolean).join(", ");
  return query ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}` : "";
}

/** Event start as an instant. Uzbekistan has no daylight saving: UTC+05:00 all year. */
export function eventStart(details: Pick<InvitationDetails, "date" | "time">): Date | null {
  if (!isValidIsoDate(details.date)) return null;
  const time = isValidTime(details.time) ? details.time : "00:00";
  return new Date(`${details.date}T${time}:00+05:00`);
}
