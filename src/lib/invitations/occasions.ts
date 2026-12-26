import { isSubtypeOf, parseAge, type InvitationEventType, type InvitationLocale } from "./draft";
import { eventTypeNames } from "./invitation-copy";
import { getInvitationTemplate, recommendedTemplates, type InvitationTemplateEntry } from "./templates";

// What the guest is asked first: an event type, sometimes with a subtype (docs/product/ROADMAP-OCCASIONS-SERVICE.md).

export type Occasion = { type: InvitationEventType; subtype?: string };

/** In the order of the "What's the event?" screen. */
export const occasions: readonly Occasion[] = [
  { type: "wedding" },
  { type: "birthday", subtype: "kids" },
  { type: "birthday", subtype: "adult" },
  { type: "newyear" },
  { type: "family" },
  { type: "corporate" },
  { type: "graduation" },
];

export const occasionKey = ({ type, subtype }: Occasion) => (subtype ? `${type}:${subtype}` : type);

const birthdayNames: Record<InvitationLocale, Record<string, string>> = {
  uz: { kids: "Bolalar tug‘ilgan kuni", adult: "Yubiley / Tug‘ilgan kun" },
  ru: { kids: "Детский день рождения", adult: "Юбилей / День рождения" },
  en: { kids: "Kids’ birthday", adult: "Birthday / Jubilee" },
};

export function occasionName({ type, subtype }: Occasion, locale: InvitationLocale) {
  return (type === "birthday" && birthdayNames[locale][subtype ?? ""]) || eventTypeNames[locale][type];
}

export const newYearKindNames: Record<InvitationLocale, { family: string; corporate: string }> = {
  uz: { family: "Oilaviy", corporate: "Korporativ" },
  ru: { family: "Семейный", corporate: "Корпоративный" },
  en: { family: "Family", corporate: "Company" },
};

/** The three designs for an occasion; adults' birthdays lead with the calmer covers. */
export function occasionTemplates({ type, subtype }: Occasion): InvitationTemplateEntry[] {
  if (type === "birthday" && subtype === "adult") return (["editorial", "night", "confetti"] as const).map(getInvitationTemplate);
  return recommendedTemplates(type);
}

const defaultTitles: Record<InvitationLocale, Record<InvitationEventType, string>> = {
  uz: { wedding: "To‘yimiz", birthday: "Tug‘ilgan kun", family: "Oilaviy bayram", corporate: "Bayram tadbiri", graduation: "Bitiruv kechasi", newyear: "Yangi yil kechasi" },
  ru: { wedding: "Наша свадьба", birthday: "День рождения", family: "Семейный праздник", corporate: "Праздничное событие", graduation: "Выпускной вечер", newyear: "Новогодний вечер" },
  en: { wedding: "Our wedding", birthday: "Birthday celebration", family: "Family celebration", corporate: "Celebration", graduation: "Graduation party", newyear: "New Year’s Eve" },
};

const corporateNewYear: Record<InvitationLocale, string> = {
  uz: "Yangi yil korporativi", ru: "Новогодний корпоратив", en: "Company New Year party",
};

/** "1 год", "22 года", "30 лет". */
function russianYears(age: number) {
  const rule = new Intl.PluralRules("ru").select(age);
  return `${age} ${rule === "one" ? "год" : rule === "few" ? "года" : "лет"}`;
}

function ageTitle(locale: InvitationLocale, age: number, name: string) {
  if (locale === "uz") return name ? `${name} ${age} yoshda!` : `${age} yoshga to‘lish bayrami`;
  // A dash keeps the name in the nominative: arbitrary names cannot be declined safely.
  if (locale === "ru") return name ? `${name} — ${russianYears(age)}!` : `Нам ${russianYears(age)}!`;
  if (name) return `${name} turns ${age}!`;
  const suffix = age % 100 >= 11 && age % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][age % 10] ?? "th";
  return `${age}${suffix} birthday party`;
}

type TitleSource = { subtype?: string; age?: string; hosts?: string };

/** The headline the builder writes until the guest types their own. */
export function autoTitle(type: InvitationEventType, locale: InvitationLocale, { subtype, age, hosts }: TitleSource = {}): string {
  const years = type === "birthday" ? parseAge(age) : null;
  if (years !== null) return ageTitle(locale, years, hosts?.trim() ?? "").slice(0, 90);
  if (type === "newyear" && isSubtypeOf(type, subtype) && subtype === "corporate") return corporateNewYear[locale];
  return defaultTitles[locale][type];
}
