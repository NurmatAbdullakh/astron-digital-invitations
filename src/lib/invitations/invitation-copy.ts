import type { InvitationDetails, InvitationEventType, InvitationLocale } from "./draft";

// Copy of the invitation page in uz / ru / en (spec §5.2) and the sample content
// of the catalogue and preview pages (spec §7). One place, equal quality in all three.

export type InvitationCopy = {
  invite: string; messageTitle: string; dateTitle: string; countdownTitle: string; countdownToday: string;
  placeTitle: string; mapLink: string; newTab: string; closing: string; closingShort: string; note: string;
  sampleFrame: string; open: string; back: string;
  labels: { event: string; date: string; time: string; venue: string; address: string };
  units: { days: readonly string[]; hours: readonly string[]; minutes: readonly string[]; seconds: readonly string[] };
};

export const invitationCopy: Record<InvitationLocale, InvitationCopy> = {
  uz: {
    invite: "SIZNI TAKLIF ETAMIZ", messageTitle: "Taklifnoma", dateTitle: "Sana va vaqt",
    countdownTitle: "Bayramgacha qoldi", countdownToday: "Bugun — bayram kuni!", placeTitle: "Manzil",
    mapLink: "Xaritada ochish", newTab: "yangi oynada ochiladi", closing: "Sizni kutib qolamiz!", closingShort: "Ko‘rishguncha!",
    note: "Sizni kutib qolamiz", sampleFrame: "Taklifnoma namunasi", open: "Taklifnomani ochish",
    back: "Siz ham taklifnoma yarating",
    labels: { event: "Tadbir", date: "Sana", time: "Vaqt", venue: "Joy", address: "Manzil" },
    // Uzbek nouns do not change after numbers.
    units: { days: ["kun"], hours: ["soat"], minutes: ["daqiqa"], seconds: ["soniya"] },
  },
  ru: {
    invite: "ПРИГЛАШАЕМ ВАС", messageTitle: "Приглашение", dateTitle: "Дата и время",
    countdownTitle: "До праздника осталось", countdownToday: "Сегодня — тот самый день!", placeTitle: "Место проведения",
    mapLink: "Открыть на карте", newTab: "откроется в новой вкладке", closing: "Ждём вас!", closingShort: "До встречи!",
    note: "Будем рады вас видеть", sampleFrame: "Пример приглашения", open: "Открыть приглашение",
    back: "Создайте своё приглашение",
    labels: { event: "Событие", date: "Дата", time: "Время", venue: "Место", address: "Адрес" },
    // one | few | many (Intl.PluralRules "ru").
    units: { days: ["день", "дня", "дней"], hours: ["час", "часа", "часов"], minutes: ["минута", "минуты", "минут"], seconds: ["секунда", "секунды", "секунд"] },
  },
  en: {
    invite: "YOU ARE INVITED", messageTitle: "Invitation", dateTitle: "Date and time",
    countdownTitle: "Time until the celebration", countdownToday: "Today is the day!", placeTitle: "Venue",
    mapLink: "Open in maps", newTab: "opens in a new tab", closing: "We look forward to seeing you!", closingShort: "See you there!",
    note: "We look forward to seeing you", sampleFrame: "Sample invitation", open: "Open invitation",
    back: "Create your own invitation",
    labels: { event: "Event", date: "Date", time: "Time", venue: "Venue", address: "Address" },
    units: { days: ["day", "days"], hours: ["hour", "hours"], minutes: ["minute", "minutes"], seconds: ["second", "seconds"] },
  },
};

export const eventTypeNames: Record<InvitationLocale, Record<InvitationEventType, string>> = {
  uz: { wedding: "To‘y", birthday: "Tug‘ilgan kun", family: "Oilaviy bayram", corporate: "Korporativ", graduation: "Bitiruv", newyear: "Yangi yil" },
  ru: { wedding: "Свадьба", birthday: "День рождения", family: "Семейный праздник", corporate: "Корпоратив", graduation: "Выпускной", newyear: "Новый год" },
  en: { wedding: "Wedding", birthday: "Birthday", family: "Family celebration", corporate: "Corporate", graduation: "Graduation", newyear: "New Year" },
};

/** Label of the recommended event-type chips (catalogue, preview page). */
export const recommendedLabel: Record<InvitationLocale, string> = { uz: "Mos tadbirlar", ru: "Подходит для", en: "Recommended for" };

/** "{n} designs" with the locale's plural rules. */
export function designCount(count: number, locale: InvitationLocale): string {
  if (locale === "uz") return `${count} ta dizayn`;
  if (locale === "en") return `${count} ${count === 1 ? "design" : "designs"}`;
  const rule = new Intl.PluralRules("ru").select(count);
  return `${count} ${rule === "one" ? "дизайн" : rule === "few" ? "дизайна" : "дизайнов"}`;
}

/** Countdown unit word for a number, with the locale's plural rules. */
export function unitWord(forms: readonly string[], count: number, locale: InvitationLocale): string {
  if (forms.length === 1) return forms[0]!;
  const rule = new Intl.PluralRules(locale).select(count);
  if (locale === "ru") return forms[rule === "one" ? 0 : rule === "few" ? 1 : 2]!;
  return forms[rule === "one" ? 0 : 1]!;
}

const sampleHostsAndTitles: Record<InvitationEventType, Record<InvitationLocale, [string, string]>> = {
  wedding: { uz: ["Aziza va Mirjalol", "Nikoh to‘yi"], ru: ["Азиза и Мирджалол", "Свадьба"], en: ["Aziza & Mirjalol", "Wedding"] },
  birthday: { uz: ["Malika", "Malikaga 7 yosh"], ru: ["Малика", "Малике 7 лет"], en: ["Malika", "Malika turns 7"] },
  family: { uz: ["Karimovlar oilasi", "Beshik to‘yi"], ru: ["Семья Каримовых", "Бешик-той"], en: ["The Karimov family", "Beshik celebration"] },
  corporate: { uz: ["Jamoamiz", "Yil yakunlari 2027"], ru: ["Наша команда", "Итоги года 2027"], en: ["Our team", "Year in review 2027"] },
  graduation: { uz: ["11-B sinfi", "Bitiruv kechasi"], ru: ["11 «Б» класс", "Выпускной вечер"], en: ["Class 11B", "Graduation night"] },
  newyear: { uz: ["Karimovlar oilasi", "Yangi yil kechasi"], ru: ["Семья Каримовых", "Новогодний вечер"], en: ["The Karimov family", "New Year’s Eve"] },
};

const sampleAddress: Record<InvitationLocale, string> = {
  uz: "Toshkent, Amir Temur ko‘chasi", ru: "Ташкент, улица Амира Темура", en: "Tashkent, Amir Temur street",
};

const sampleAdultBirthday: Record<InvitationLocale, [string, string]> = {
  uz: ["Aziza", "Aziza 30 yoshda!"], ru: ["Азиза", "Азиза — 30 лет!"], en: ["Aziza", "Aziza turns 30!"],
};

/** Sample invitation for the catalogue, the preview page and QA (spec §7). */
export function sampleDetails(eventType: InvitationEventType, locale: InvitationLocale, subtype?: string): InvitationDetails {
  const adult = eventType === "birthday" && subtype === "adult";
  const [hosts, title] = adult ? sampleAdultBirthday[locale] : sampleHostsAndTitles[eventType][locale];
  return {
    hosts, title, date: eventType === "newyear" ? "2027-12-31" : "2027-06-12", time: "18:00",
    venue: "Villa Garden", address: sampleAddress[locale], message: invitationCopy[locale].note,
    ...(eventType === "birthday" ? { age: adult ? "30" : "7" } : {}),
  };
}
