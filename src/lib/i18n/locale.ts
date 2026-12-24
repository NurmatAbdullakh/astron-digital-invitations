// Which language the visitor gets when the URL does not say (only `/` asks).

export const LOCALES = ["uz", "ru", "en"] as const;
export type Locale = (typeof LOCALES)[number];

export const localeNames: Record<Locale, string> = { uz: "O‘zbekcha", ru: "Русский", en: "English" };

export const LOCALE_KEY = "astron.locale";

export function toLocale(value: unknown): Locale | undefined {
  return LOCALES.find((locale) => locale === value);
}

/** Telegram / BCP 47 language code: the first two letters decide. */
export function localeFromLanguageCode(code: unknown) {
  return typeof code === "string" ? toLocale(code.slice(0, 2).toLowerCase()) : undefined;
}

/** First match wins: saved choice, Telegram start_param, Telegram language_code. Undefined means "ask". */
export function resolveLocale(input: { saved?: unknown; startParam?: unknown; languageCode?: unknown }) {
  return toLocale(input.saved) ?? toLocale(input.startParam) ?? localeFromLanguageCode(input.languageCode);
}

export type EntryTarget = "templates" | "my";

/** `/?next=` accepts nothing else, so it can never redirect off the site. */
export function entryTarget(next: unknown): EntryTarget {
  return next === "my" ? "my" : "templates";
}

/** The same page and query in another language. */
export function swapLocale(pathname: string, search: string, locale: Locale) {
  return `${pathname.replace(/^\/(uz|ru|en)(?=\/|$)/, `/${locale}`)}${search}`;
}

export function readSavedLocale() {
  try { return toLocale(window.localStorage.getItem(LOCALE_KEY)); } catch { return undefined; }
}

/** Only an explicit tap calls this. Blocked storage: the visitor is asked again next time. */
export function saveLocale(locale: Locale) {
  try { window.localStorage.setItem(LOCALE_KEY, locale); } catch { /* storage blocked */ }
}
