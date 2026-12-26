import type { InvitationLocale } from "./draft";
import { joinerWords } from "./initials";

// Pure content helpers for the invitation templates (spec §5.1). Deterministic:
// own month and weekday tables instead of Intl, so server and browser agree.

export type HostSplit = { first: string; joiner: string; second: string } | { single: string };

const joinerPattern = new RegExp(
  `^(.+?)\\s+(${joinerWords.map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})\\s+(.+)$`,
  "iu",
);

/** Splits "Aziza va Mirjalol" on the first standalone connector; the joiner is kept as typed. */
export function splitHosts(hosts: string): HostSplit {
  const value = hosts.trim().replace(/\s+/g, " ");
  const match = joinerPattern.exec(value);
  if (!match) return { single: value };
  return { first: match[1]!.trim(), joiner: match[2]!, second: match[3]!.trim() };
}

/** The display lines of the hosts: two names, or one line. */
export function hostLines(split: HostSplit): string[] {
  return "single" in split ? [split.single] : [split.first, split.second];
}

const length = (value: string) => Array.from(value).length;

/** Name-length bucket: s ≤ 10 characters, m ≤ 16, l otherwise (longest line). */
export function nameScale(lines: readonly string[]): "s" | "m" | "l" {
  const longest = Math.max(0, ...lines.map(length));
  return longest <= 10 ? "s" : longest <= 16 ? "m" : "l";
}

/** The longest word, in characters: display type is sized so that it never has to break inside a word. */
export function longestWord(value: string): number {
  return Math.max(1, ...value.split(/\s+/).filter(Boolean).map(length));
}

const months: Record<InvitationLocale, readonly string[]> = {
  ru: ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"],
  uz: ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"],
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
};
// Sunday first, as Date#getUTCDay.
const weekdays: Record<InvitationLocale, readonly string[]> = {
  ru: ["воскресенье", "понедельник", "вторник", "среда", "четверг", "пятница", "суббота"],
  uz: ["yakshanba", "dushanba", "seshanba", "chorshanba", "payshanba", "juma", "shanba"],
  en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
};

export type DateParts = {
  day: string; monthName: string; monthNumber: string; year: string;
  weekday: string; full: string; numeric: string; dayMonth: string;
};

/** Date pieces for "2027-06-12", or null when the value is not a valid ISO date. */
export function dateParts(iso: string, locale: InvitationLocale): DateParts | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  // Noon in Tashkent: the same calendar day in every time zone the server may run in.
  const value = new Date(`${iso}T12:00:00+05:00`);
  if (Number.isNaN(value.getTime()) || value.toISOString().slice(0, 10) !== iso) return null;
  const [, year, monthNumber, dayPadded] = match as unknown as [string, string, string, string];
  const day = String(Number(dayPadded));
  const monthName = months[locale][Number(monthNumber) - 1]!;
  const weekday = weekdays[locale][value.getUTCDay()]!;
  const full = locale === "ru" ? `${day} ${monthName} ${year}`
    : locale === "uz" ? `${day}-${monthName} ${year}-yil`
    : `${monthName} ${day}, ${year}`;
  return { day, monthName, monthNumber, year, weekday, full, numeric: `${dayPadded}.${monthNumber}.${year}`, dayMonth: `${dayPadded}.${monthNumber}` };
}

/** "в 18:00" / "soat 18:00 da" / "at 18:00"; empty without a time. */
export function timePhrase(time: string, locale: InvitationLocale): string {
  if (!time) return "";
  return locale === "ru" ? `в ${time}` : locale === "uz" ? `soat ${time} da` : `at ${time}`;
}

/** Start of the event in Tashkent time (UTC+05:00, no DST); midnight when there is no time. */
export function startsAt(date: string, time: string): string {
  return `${date}T${time || "00:00"}:00+05:00`;
}

/** A plain maps search for the venue and address (spec §3.6, PO decision §9 Q4). */
export function mapsSearchUrl(venue: string, address: string): string {
  const query = [venue.trim(), address.trim()].filter(Boolean).join(", ");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

/** The age for the confetti badge: the first standalone number 1–120 in the title. */
export function ageFromTitle(title: string): number | null {
  const match = /(?:^|\s)(\d{1,3})(?=\D|$)/.exec(title);
  if (!match) return null;
  const value = Number(match[1]);
  return value >= 1 && value <= 120 ? value : null;
}

/** For fonts without the Uzbek turned comma U+02BB (heritage: El Messiri, Prata): show the identical-looking U+2018. */
export function withTurnedCommaFallback<T extends Record<string, string>>(details: T): T {
  // Older /invite links may leave optional fields (subtype, age) out: keep them as they are.
  return Object.fromEntries(Object.entries(details).map(([key, value]) => [key, typeof value === "string" ? value.replaceAll("\u02bb", "\u2018") : value])) as T;
}
