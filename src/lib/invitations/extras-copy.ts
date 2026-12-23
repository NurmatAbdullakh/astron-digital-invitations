import type { InvitationLocale } from "./draft";

// Copy for the sections under the public invitation card (countdown, programme,
// directions, RSVP, gallery, music, guest book, gifts) and for the owner's lists.
export const extrasCopy = {
  uz: {
    musicOn: "Musiqani yoqish", musicOff: "Musiqani o‘chirish",
    galleryTitle: "Bizning suratlar", photo: "Surat", close: "Yopish", previousPhoto: "Oldingi surat", nextPhoto: "Keyingi surat",
    wishesTitle: "Tilaklar kitobi", wishesHelp: "Tilagingizni qoldiring — uni barcha mehmonlar ko‘radi.", wishAuthor: "Ismingiz", wishMessage: "Tilagingiz", wishPlaceholder: "Baxtli bo‘linglar!", wishSend: "Tilak qoldirish", wishSending: "Yuborilmoqda…", wishThanks: "Rahmat! Tilagingiz qo‘shildi", wishesEmpty: "Birinchi bo‘lib tilak qoldiring.", wishError: "Tilakni yuborib bo‘lmadi. Qayta urinib ko‘ring.", wishFull: "Tilaklar kitobi to‘lgan.", wishesMore: "Yana ko‘rsatish",
    giftTitle: "Sovg‘a uchun", giftHelp: "Sovg‘angizni karta orqali yubormoqchi bo‘lsangiz:", giftShow: "Rekvizitlarni ko‘rsatish", giftCard: "Karta raqami", giftHolder: "Karta egasi", giftCopy: "Raqamni nusxalash", giftCopied: "Raqam nusxalandi", giftPay: "Onlayn o‘tkazish", giftQr: "Telefon kamerasi bilan skanerlang",
    wishesOwnerTitle: "Mehmonlar tilaklari", wishesOwnerEmpty: "Hozircha tilaklar yo‘q.", wishesOwnerOff: "Tilaklar kitobi bu taklifnomada o‘chirilgan.", wishRemove: "O‘chirish", wishRemoveConfirm: "Bu tilak o‘chirilsinmi? Uni hech kim ko‘rmaydi.",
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
    guestsError: "Ro‘yxatni saqlab bo‘lmadi. Har bir ism 80 belgidan oshmasin, bir martada 200 tagacha.", guestsFull: "Ro‘yxat to‘lgan: ko‘pi bilan {n} mehmon.", guestsMessage: "{name}, sizni bayramimizga taklif qilamiz!",
  },
  ru: {
    musicOn: "Включить музыку", musicOff: "Выключить музыку",
    galleryTitle: "Наши фото", photo: "Фото", close: "Закрыть", previousPhoto: "Предыдущее фото", nextPhoto: "Следующее фото",
    wishesTitle: "Книга пожеланий", wishesHelp: "Оставьте пожелание — его увидят все гости.", wishAuthor: "Ваше имя", wishMessage: "Пожелание", wishPlaceholder: "Счастья и любви!", wishSend: "Оставить пожелание", wishSending: "Отправляем…", wishThanks: "Спасибо! Пожелание добавлено", wishesEmpty: "Оставьте первое пожелание.", wishError: "Не удалось отправить пожелание. Попробуйте ещё раз.", wishFull: "Книга пожеланий заполнена.", wishesMore: "Показать ещё",
    giftTitle: "Для подарка", giftHelp: "Если хотите отправить подарок на карту:", giftShow: "Показать реквизиты", giftCard: "Номер карты", giftHolder: "Получатель", giftCopy: "Скопировать номер", giftCopied: "Номер скопирован", giftPay: "Перевести онлайн", giftQr: "Отсканируйте камерой телефона",
    wishesOwnerTitle: "Пожелания гостей", wishesOwnerEmpty: "Пожеланий пока нет.", wishesOwnerOff: "Книга пожеланий в этом приглашении выключена.", wishRemove: "Удалить", wishRemoveConfirm: "Удалить это пожелание? Его больше никто не увидит.",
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
    guestsError: "Не удалось сохранить список. Каждое имя — до 80 символов, за раз — до 200 гостей.", guestsFull: "Список заполнен: максимум {n} гостей.", guestsMessage: "{name}, приглашаем вас на наш праздник!",
  },
  en: {
    musicOn: "Play music", musicOff: "Stop music",
    galleryTitle: "Our photos", photo: "Photo", close: "Close", previousPhoto: "Previous photo", nextPhoto: "Next photo",
    wishesTitle: "Guest book", wishesHelp: "Leave a wish — every guest will see it.", wishAuthor: "Your name", wishMessage: "Your wish", wishPlaceholder: "Wishing you every happiness!", wishSend: "Leave a wish", wishSending: "Sending…", wishThanks: "Thank you! Your wish is in the book", wishesEmpty: "Be the first to leave a wish.", wishError: "Could not send your wish. Please try again.", wishFull: "The guest book is full.", wishesMore: "Show more",
    giftTitle: "Gifts", giftHelp: "If you would like to send a gift to a card:", giftShow: "Show card details", giftCard: "Card number", giftHolder: "Card holder", giftCopy: "Copy number", giftCopied: "Number copied", giftPay: "Transfer online", giftQr: "Scan with your phone camera",
    wishesOwnerTitle: "Guest wishes", wishesOwnerEmpty: "No wishes yet.", wishesOwnerOff: "The guest book is off for this invitation.", wishRemove: "Remove", wishRemoveConfirm: "Remove this wish? Nobody will see it any more.",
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
    guestsError: "Could not save the list. Each name up to 80 characters, up to 200 guests at a time.", guestsFull: "The list is full: up to {n} guests.", guestsMessage: "{name}, you are invited to our celebration!",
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
