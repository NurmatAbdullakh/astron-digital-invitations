import type { InvitationLocale } from "./draft";

// Copy for the sections under the public invitation card (countdown, programme,
// directions, RSVP) and for the owner's RSVP summary.
export const extrasCopy = {
  uz: {
    countdownTitle: "Bayramgacha qoldi", days: "kun", hours: "soat", minutes: "daqiqa", seconds: "soniya", today: "Bugun — bayram kuni!",
    programTitle: "Kun dasturi", placeTitle: "Qanday borish mumkin", directions: "Yo‘nalishni ochish",
    rsvpTitle: "Kelasizmi?", rsvpTitleNamed: "{name}, kelasizmi?", to: "Kimga", rsvpHelp: "Iltimos, javobingizni bildiring — bu tayyorgarlikda juda yordam beradi.",
    name: "Ismingiz", namePlaceholder: "Masalan: Dilshod va Nigora", coming: "Boraman", notComing: "Bora olmayman",
    partySize: "Necha kishi bo‘lasiz (siz bilan)", note: "Tilak yoki izoh", notePlaceholder: "Ixtiyoriy", send: "Javobni yuborish", sending: "Yuborilmoqda…",
    thanksComing: "Rahmat! Sizni kutamiz", thanksDeclined: "Rahmat, javobingiz qabul qilindi", people: "kishi", change: "Javobni o‘zgartirish",
    errorName: "Ismingizni kiriting.", errorGeneric: "Javobni yuborib bo‘lmadi. Qayta urinib ko‘ring.", errorLimit: "Juda ko‘p urinish. Birozdan so‘ng qayta urinib ko‘ring.", closed: "Javoblar qabul qilinmayapti.",
    ownerTitle: "Mehmonlar javoblari", ownerEmpty: "Hozircha javob yo‘q. Havolani mehmonlarga yuboring.", ownerComing: "Keladi", ownerGuests: "Mehmonlar", ownerDeclined: "Kelmaydi", ownerOff: "Bu taklifnomada javob shakli o‘chirilgan.", ownerRefresh: "Yangilash",
    guestsTitle: "Mehmonlar ro‘yxati", guestsHelp: "Har bir mehmon o‘z ismi yozilgan shaxsiy havolani oladi, javobi esa ro‘yxatda ko‘rinadi.", guestsInput: "Mehmonlar — har biri yangi qatorda", guestsPlaceholder: "Dilshod va Nigora\nSardor aka oilasi bilan", guestsAdd: "Ro‘yxatga qo‘shish", guestsAdding: "Qo‘shilmoqda…",
    guestsCount: "Ro‘yxatda", guestsAnswered: "javob berdi", guestsWaiting: "Javob kutilmoqda", guestsComing: "Keladi", guestsDeclined: "Kelmaydi", guestsCopy: "Nusxalash", guestsCopied: "Nusxalandi", guestsShare: "Ulashish", guestsRemove: "O‘chirish", guestsRemoveConfirm: "{name} ro‘yxatdan o‘chirilsinmi?",
    guestsError: "Ro‘yxatni saqlab bo‘lmadi. Har bir ism 80 belgidan oshmasin, bir martada 200 tagacha.", guestsFull: "Ro‘yxat to‘lgan (1000 mehmon).", guestsMessage: "{name}, sizni bayramimizga taklif qilamiz!",
  },
  ru: {
    countdownTitle: "До праздника осталось", days: "день|дня|дней", hours: "час|часа|часов", minutes: "минута|минуты|минут", seconds: "секунда|секунды|секунд", today: "Сегодня — тот самый день!",
    programTitle: "Программа дня", placeTitle: "Как добраться", directions: "Построить маршрут",
    rsvpTitle: "Вы придёте?", rsvpTitleNamed: "{name}, вы придёте?", to: "Кому", rsvpHelp: "Пожалуйста, ответьте — это очень поможет нам подготовиться.",
    name: "Ваше имя", namePlaceholder: "Например: Дильшод и Нигора", coming: "Приду", notComing: "Не смогу",
    partySize: "Сколько вас будет (вместе с вами)", note: "Пожелание или комментарий", notePlaceholder: "Необязательно", send: "Отправить ответ", sending: "Отправляем…",
    thanksComing: "Спасибо! Ждём вас", thanksDeclined: "Спасибо, ваш ответ получен", people: "чел.", change: "Изменить ответ",
    errorName: "Введите ваше имя.", errorGeneric: "Не удалось отправить ответ. Попробуйте ещё раз.", errorLimit: "Слишком много попыток. Попробуйте чуть позже.", closed: "Ответы больше не принимаются.",
    ownerTitle: "Ответы гостей", ownerEmpty: "Ответов пока нет. Отправьте ссылку гостям.", ownerComing: "Придут", ownerGuests: "Гостей", ownerDeclined: "Не придут", ownerOff: "В этом приглашении форма ответа выключена.", ownerRefresh: "Обновить",
    guestsTitle: "Список гостей", guestsHelp: "Каждый гость получит личную ссылку со своим именем, а его ответ появится в списке.", guestsInput: "Гости — каждый с новой строки", guestsPlaceholder: "Дильшод и Нигора\nСемья Каримовых", guestsAdd: "Добавить в список", guestsAdding: "Добавляем…",
    guestsCount: "В списке", guestsAnswered: "ответили", guestsWaiting: "Ждём ответа", guestsComing: "Придут", guestsDeclined: "Не придут", guestsCopy: "Скопировать", guestsCopied: "Скопировано", guestsShare: "Отправить", guestsRemove: "Удалить", guestsRemoveConfirm: "Удалить {name} из списка?",
    guestsError: "Не удалось сохранить список. Каждое имя — до 80 символов, за раз — до 200 гостей.", guestsFull: "Список заполнен (1000 гостей).", guestsMessage: "{name}, приглашаем вас на наш праздник!",
  },
  en: {
    countdownTitle: "Counting down to the day", days: "day|days", hours: "hour|hours", minutes: "minute|minutes", seconds: "second|seconds", today: "Today is the day!",
    programTitle: "Programme", placeTitle: "Getting there", directions: "Get directions",
    rsvpTitle: "Will you join us?", rsvpTitleNamed: "{name}, will you join us?", to: "To", rsvpHelp: "Please let us know — it helps us prepare.",
    name: "Your name", namePlaceholder: "For example: Anna & Tom", coming: "I’ll be there", notComing: "Can’t make it",
    partySize: "How many of you (including you)", note: "Wishes or a note", notePlaceholder: "Optional", send: "Send reply", sending: "Sending…",
    thanksComing: "Thank you! See you there", thanksDeclined: "Thank you, we got your reply", people: "people", change: "Change reply",
    errorName: "Enter your name.", errorGeneric: "Could not send your reply. Please try again.", errorLimit: "Too many attempts. Please try again later.", closed: "Replies are closed.",
    ownerTitle: "Guest replies", ownerEmpty: "No replies yet. Send the link to your guests.", ownerComing: "Coming", ownerGuests: "Guests", ownerDeclined: "Not coming", ownerOff: "Replies are turned off for this invitation.", ownerRefresh: "Refresh",
    guestsTitle: "Guest list", guestsHelp: "Each guest gets a personal link with their name, and their reply shows up in this list.", guestsInput: "Guests — one per line", guestsPlaceholder: "Anna & Tom\nThe Karimov family", guestsAdd: "Add to list", guestsAdding: "Adding…",
    guestsCount: "On the list", guestsAnswered: "replied", guestsWaiting: "Waiting for reply", guestsComing: "Coming", guestsDeclined: "Not coming", guestsCopy: "Copy", guestsCopied: "Copied", guestsShare: "Send", guestsRemove: "Remove", guestsRemoveConfirm: "Remove {name} from the list?",
    guestsError: "Could not save the list. Each name up to 80 characters, up to 200 guests at a time.", guestsFull: "The list is full (1,000 guests).", guestsMessage: "{name}, you are invited to our celebration!",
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
