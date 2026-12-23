import type { InvitationLocale } from "./draft";

// Copy for the sections under the public invitation card (countdown, programme,
// directions, RSVP) and for the owner's RSVP summary.
export const extrasCopy = {
  uz: {
    countdownTitle: "Bayramgacha qoldi", days: "kun", hours: "soat", minutes: "daqiqa", seconds: "soniya", today: "Bugun — bayram kuni!",
    programTitle: "Kun dasturi", placeTitle: "Qanday borish mumkin", directions: "Yo‘nalishni ochish",
    rsvpTitle: "Kelasizmi?", rsvpHelp: "Iltimos, javobingizni bildiring — bu tayyorgarlikda juda yordam beradi.",
    name: "Ismingiz", namePlaceholder: "Masalan: Dilshod va Nigora", coming: "Boraman", notComing: "Bora olmayman",
    partySize: "Necha kishi bo‘lasiz (siz bilan)", note: "Tilak yoki izoh", notePlaceholder: "Ixtiyoriy", send: "Javobni yuborish", sending: "Yuborilmoqda…",
    thanksComing: "Rahmat! Sizni kutamiz", thanksDeclined: "Rahmat, javobingiz qabul qilindi", people: "kishi", change: "Javobni o‘zgartirish",
    errorName: "Ismingizni kiriting.", errorGeneric: "Javobni yuborib bo‘lmadi. Qayta urinib ko‘ring.", errorLimit: "Juda ko‘p urinish. Birozdan so‘ng qayta urinib ko‘ring.", closed: "Javoblar qabul qilinmayapti.",
    ownerTitle: "Mehmonlar javoblari", ownerEmpty: "Hozircha javob yo‘q. Havolani mehmonlarga yuboring.", ownerComing: "Keladi", ownerGuests: "Mehmonlar", ownerDeclined: "Kelmaydi", ownerOff: "Bu taklifnomada javob shakli o‘chirilgan.", ownerRefresh: "Yangilash",
  },
  ru: {
    countdownTitle: "До праздника осталось", days: "день|дня|дней", hours: "час|часа|часов", minutes: "минута|минуты|минут", seconds: "секунда|секунды|секунд", today: "Сегодня — тот самый день!",
    programTitle: "Программа дня", placeTitle: "Как добраться", directions: "Построить маршрут",
    rsvpTitle: "Вы придёте?", rsvpHelp: "Пожалуйста, ответьте — это очень поможет нам подготовиться.",
    name: "Ваше имя", namePlaceholder: "Например: Дильшод и Нигора", coming: "Приду", notComing: "Не смогу",
    partySize: "Сколько вас будет (вместе с вами)", note: "Пожелание или комментарий", notePlaceholder: "Необязательно", send: "Отправить ответ", sending: "Отправляем…",
    thanksComing: "Спасибо! Ждём вас", thanksDeclined: "Спасибо, ваш ответ получен", people: "чел.", change: "Изменить ответ",
    errorName: "Введите ваше имя.", errorGeneric: "Не удалось отправить ответ. Попробуйте ещё раз.", errorLimit: "Слишком много попыток. Попробуйте чуть позже.", closed: "Ответы больше не принимаются.",
    ownerTitle: "Ответы гостей", ownerEmpty: "Ответов пока нет. Отправьте ссылку гостям.", ownerComing: "Придут", ownerGuests: "Гостей", ownerDeclined: "Не придут", ownerOff: "В этом приглашении форма ответа выключена.", ownerRefresh: "Обновить",
  },
  en: {
    countdownTitle: "Counting down to the day", days: "day|days", hours: "hour|hours", minutes: "minute|minutes", seconds: "second|seconds", today: "Today is the day!",
    programTitle: "Programme", placeTitle: "Getting there", directions: "Get directions",
    rsvpTitle: "Will you join us?", rsvpHelp: "Please let us know — it helps us prepare.",
    name: "Your name", namePlaceholder: "For example: Anna & Tom", coming: "I’ll be there", notComing: "Can’t make it",
    partySize: "How many of you (including you)", note: "Wishes or a note", notePlaceholder: "Optional", send: "Send reply", sending: "Sending…",
    thanksComing: "Thank you! See you there", thanksDeclined: "Thank you, we got your reply", people: "people", change: "Change reply",
    errorName: "Enter your name.", errorGeneric: "Could not send your reply. Please try again.", errorLimit: "Too many attempts. Please try again later.", closed: "Replies are closed.",
    ownerTitle: "Guest replies", ownerEmpty: "No replies yet. Send the link to your guests.", ownerComing: "Coming", ownerGuests: "Guests", ownerDeclined: "Not coming", ownerOff: "Replies are turned off for this invitation.", ownerRefresh: "Refresh",
  },
} as const satisfies Record<InvitationLocale, Record<string, string>>;

/**
 * Picks the plural form for a count. Forms are "one|few|many" (ru), "one|other" (en)
 * or a single word (uz, which does not inflect after numbers).
 */
export function pluralize(forms: string, count: number, locale: InvitationLocale) {
  const list = forms.split("|");
  if (list.length === 1) return list[0];
  const category = new Intl.PluralRules(locale).select(count);
  if (list.length === 2) return category === "one" ? list[0] : list[1];
  return category === "one" ? list[0] : category === "few" ? list[1] : list[2];
}

export type ExtrasCopy = (typeof extrasCopy)[InvitationLocale];
