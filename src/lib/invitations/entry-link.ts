import { toLocale, type Locale } from "../i18n/locale";
import { invitationEventTypes, isSubtypeOf, type InvitationEventType } from "./draft";

// Links that bring a guest straight to one event's designs (docs/marketing/DEEP-LINKS.md).

/** Where an ad or post was published. Anything else is dropped. */
export const sourceCodes = ["tg", "ig", "fb", "yt", "tt", "ads", "qr", "friend"] as const;
export type SourceCode = (typeof sourceCodes)[number];

export const toEventType = (value: unknown): InvitationEventType | undefined => invitationEventTypes.find((type) => type === value);
export const toSourceCode = (value: unknown): SourceCode | undefined => sourceCodes.find((code) => code === value);

export const toSubtype = (type: InvitationEventType | undefined, value: unknown) => (type && isSubtypeOf(type, value) ? value : undefined);

export type EntryLink = { type?: InvitationEventType; subtype?: string; locale?: Locale; src?: SourceCode };

/** Telegram `startapp` value: `_`-separated event type, subtype, language and source, e.g. `birthday_kids_ru_ig`. */
export function parseStartParam(value: unknown): EntryLink {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]{1,64}$/.test(value)) return {};
  const parts = value.toLowerCase().split("_");
  const first = <T,>(read: (part: string) => T | undefined) => parts.map(read).find(Boolean);
  // `family` and `corporate` are also New Year subtypes: next to `newyear` they mean that.
  const type = parts.includes("newyear") ? "newyear" : first(toEventType);
  const link: EntryLink = { type, subtype: first((part) => toSubtype(type, part)), locale: first(toLocale), src: first(toSourceCode) };
  // Absent parts are left out, not set to undefined.
  return Object.fromEntries(Object.entries(link).filter(([, part]) => part));
}

/** `?a=b&c=d` from the values that are set, or "". */
export function queryString(params: Record<string, string | undefined>) {
  const query = new URLSearchParams(Object.entries(params).filter((entry): entry is [string, string] => Boolean(entry[1]))).toString();
  return query ? `?${query}` : "";
}
