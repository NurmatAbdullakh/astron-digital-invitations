import { isOffered, isValidIsoDate, parseAge, type InvitationEventType, type InvitationLocale } from "./draft";
import { eventTypeNames } from "./invitation-copy";
import { getInvitationTemplate, recommendedTemplates, type InvitationTemplateEntry, type InvitationTemplateId } from "./templates";

// What the guest is asked first: an event type, and for a wedding whose side the invitation is from
// (docs/product/ROADMAP-OCCASIONS-SERVICE.md).

export type Occasion = { type: InvitationEventType; subtype?: string };

/** In the order of the "What's the event?" screen. */
export const occasions: readonly Occasion[] = [{ type: "wedding" }, { type: "birthday" }, { type: "newyear" }, { type: "genderparty" }];

/** The second question, asked only for weddings. */
export const weddingSides: readonly Occasion[] = ["guests", "bride", "groom", "bridesmaids", "groomsmen"]
  .map((subtype) => ({ type: "wedding", subtype }));

export const occasionKey = ({ type, subtype }: Occasion) => (subtype ? `${type}:${subtype}` : type);

// The ceremonies as people call them; the ids stay, so deep links do not change.
const sideNames: Record<InvitationLocale, Record<string, string>> = {
  uz: { guests: "Nikoh to‘yi", bride: "Qiz uzatish", groom: "Kelin tushirish", bridesmaids: "Qiz bazmi", groomsmen: "Jo‘ralar oshi" },
  ru: { guests: "Свадебный той", bride: "Проводы невесты", groom: "Встреча невесты", bridesmaids: "Девичник", groomsmen: "Плов для друзей жениха" },
  en: { guests: "Wedding", bride: "Bride’s farewell", groom: "Welcoming the bride", bridesmaids: "Bridesmaids’ party", groomsmen: "Groom’s plov" },
};

export function occasionName({ type, subtype }: Occasion, locale: InvitationLocale) {
  return (type === "wedding" && sideNames[locale][subtype ?? ""]) || eventTypeNames[locale][type];
}

export const newYearKindNames: Record<InvitationLocale, { family: string; corporate: string }> = {
  uz: { family: "Oiladan", corporate: "Kompaniyadan" },
  ru: { family: "От семьи", corporate: "От компании" },
  en: { family: "From a family", corporate: "From a company" },
};

const sideTemplates: Record<string, readonly InvitationTemplateId[]> = {
  guests: ["atlas", "botanical", "heritage"],
  bride: ["nikoh", "botanical", "atlas"],
  groom: ["heritage", "atlas", "night"],
  bridesmaids: ["botanical", "nikoh", "minimal"],
  groomsmen: ["heritage", "night", "minimal"],
};

/** The three designs for an occasion. */
export function occasionTemplates({ type, subtype }: Occasion): InvitationTemplateEntry[] {
  const side = type === "wedding" ? sideTemplates[subtype ?? ""] : undefined;
  return side ? side.map(getInvitationTemplate) : recommendedTemplates(type);
}

/** The occasion a design is shown as when the guest has not chosen one: never a hidden type. */
export function showcaseType(template: InvitationTemplateEntry): InvitationEventType {
  return (template.recommendedFor as readonly InvitationEventType[]).find(isOffered) ?? "birthday";
}

/** New Year's Eve of the year of `today` (`YYYY-MM-DD`): what a greeting is stored with. */
export const newYearDate = (today: string) => `${today.slice(0, 4)}-12-31`;

const defaultTitles: Record<InvitationLocale, Record<InvitationEventType, string>> = {
  uz: { wedding: "To‘yimiz", birthday: "Tug‘ilgan kun", family: "Oilaviy bayram", corporate: "Bayram tadbiri", graduation: "Bitiruv kechasi", newyear: "Yangi yil muborak!", genderparty: "Qiz yoki o‘g‘il?" },
  ru: { wedding: "Наша свадьба", birthday: "День рождения", family: "Семейный праздник", corporate: "Праздничное событие", graduation: "Выпускной вечер", newyear: "С Новым годом!", genderparty: "Девочка или мальчик?" },
  en: { wedding: "Our wedding", birthday: "Birthday celebration", family: "Family celebration", corporate: "Celebration", graduation: "Graduation party", newyear: "Happy New Year!", genderparty: "Girl or boy?" },
};

const sideTitles: Record<InvitationLocale, Record<string, string>> = {
  uz: { guests: "Nikoh to‘yi", bride: "Qiz uzatish to‘yi", groom: "Kelin tushirish to‘yi", bridesmaids: "Qiz bazmi", groomsmen: "Jo‘ralar oshi" },
  ru: { bride: "Проводы невесты", groom: "Встреча невесты", bridesmaids: "Девичник", groomsmen: "Плов для друзей жениха" },
  en: { bride: "Bride’s farewell party", groom: "Welcoming the bride", bridesmaids: "Bridesmaids’ party", groomsmen: "Groom’s plov gathering" },
};

/** "1 год", "22 года", "30 лет". */
function russianYears(age: number) {
  const rule = new Intl.PluralRules("ru").select(age);
  return `${age} ${rule === "one" ? "год" : rule === "few" ? "года" : "лет"}`;
}

function ageTitle(locale: InvitationLocale, age: number, name: string) {
  if (locale === "uz") return name ? `${name} ${age} yoshda!` : `${age} yoshga to‘lish bayrami`;
  // A dash keeps the name in the nominative: arbitrary names cannot be declined safely.
  if (locale === "ru") return name ? `${name} — ${russianYears(age)}!` : `Мне ${russianYears(age)}!`;
  if (name) return `${name} turns ${age}!`;
  const suffix = age % 100 >= 11 && age % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][age % 10] ?? "th";
  return `${age}${suffix} birthday party`;
}

type TitleSource = { subtype?: string; age?: string; hosts?: string };

/** The headline the builder writes until the guest types their own. */
export function autoTitle(type: InvitationEventType, locale: InvitationLocale, { subtype, age, hosts }: TitleSource = {}): string {
  const years = type === "birthday" ? parseAge(age) : null;
  if (years !== null) return ageTitle(locale, years, hosts?.trim() ?? "").slice(0, 90);
  return (type === "wedding" && sideTitles[locale][subtype ?? ""]) || defaultTitles[locale][type];
}

const NEWYEAR_UNTIL = "2027-01-07";

/** The New Year greeting is seasonal: offered up to and including `until`, by the Tashkent calendar. */
export function newYearOpen(now = new Date(), until = process.env.NEWYEAR_UNTIL) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tashkent" }).format(now);
  return today <= (until && isValidIsoDate(until) ? until : NEWYEAR_UNTIL);
}
