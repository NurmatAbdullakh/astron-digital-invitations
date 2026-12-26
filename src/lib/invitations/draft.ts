import { isInvitationTemplateId, type InvitationTemplateId } from "./templates";

// Shared draft contract: the builder uses it before sending, the API uses it
// as the authoritative validation before anything reaches PostgreSQL.

export const invitationLocales = ["uz", "ru", "en"] as const;
export type InvitationLocale = (typeof invitationLocales)[number];

export const invitationEventTypes = ["wedding", "birthday", "family", "corporate", "graduation", "newyear", "genderparty"] as const;
export type InvitationEventType = (typeof invitationEventTypes)[number];

/** What a new invitation can be. The other types stay valid: drafts and published invitations use them. */
export const offeredEventTypes = ["wedding", "birthday", "newyear", "genderparty"] as const satisfies readonly InvitationEventType[];
export const isOffered = (type: InvitationEventType) => (offeredEventTypes as readonly InvitationEventType[]).includes(type);

/** Optional finer choice inside an event. Kept in the details JSON; other events have none. */
export const eventSubtypes: Partial<Record<InvitationEventType, readonly string[]>> = {
  wedding: ["guests", "bride", "groom", "bridesmaids", "groomsmen"],
  newyear: ["family", "corporate"],
};

export const isSubtypeOf = (type: InvitationEventType, value: unknown): value is string =>
  typeof value === "string" && (eventSubtypes[type]?.includes(value) ?? false);

/** Whole years, 1–120, as typed; null for anything else. */
export function parseAge(value: unknown): number | null {
  if (typeof value !== "string" || !/^[1-9]\d{0,2}$/.test(value)) return null;
  const age = Number(value);
  return age <= 120 ? age : null;
}

export const invitationDetailLimits = { title: 90, hosts: 70, venue: 80, address: 140, message: 220 } as const;

export type InvitationDetails = {
  title: string;
  hosts: string;
  date: string;
  time: string;
  venue: string;
  address: string;
  message: string;
  /** See `eventSubtypes`; absent when not chosen. */
  subtype?: string;
  /** Birthdays only: the age being celebrated, digits. Absent when not given. */
  age?: string;
};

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
  const allowed = new Set(["title", "hosts", "date", "time", "venue", "address", "message", "subtype", "age"]);
  for (const key of Object.keys(source)) if (!allowed.has(key)) return { ok: false, field: `details.${key}` };

  const text = (key: keyof InvitationDetails) => {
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

  // A value left over from another event (the guest changed it) is dropped, a wrong one is an error.
  const eventType = input.eventType as InvitationEventType;
  const subtype = text("subtype");
  if (subtype === null || (subtype !== "" && eventSubtypes[eventType] && !isSubtypeOf(eventType, subtype))) return { ok: false, field: "details.subtype" };
  if (isSubtypeOf(eventType, subtype)) result.subtype = subtype;
  const age = text("age");
  if (age === null) return { ok: false, field: "details.age" };
  if (eventType === "birthday" && age !== "") {
    if (parseAge(age) === null) return { ok: false, field: "details.age" };
    result.age = age;
  }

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

/** Guests of these have to know where to come. */
export const needsVenue = (eventType?: string) => eventType === "wedding" || eventType === "genderparty";

/** A draft is ready to be ordered/published once the required fields are present. */
export function isInvitationComplete(details: InvitationDetails, eventType?: string) {
  return details.hosts.trim().length > 0 && isValidIsoDate(details.date) && (!needsVenue(eventType) || details.venue.trim().length > 0);
}
