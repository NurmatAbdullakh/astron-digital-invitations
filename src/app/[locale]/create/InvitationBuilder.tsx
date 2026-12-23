"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import InvitationArtwork from "@/components/invitations/InvitationArtwork";
import { getInvitationTemplate, isInvitationTemplateId, type InvitationTemplateId } from "@/lib/invitations/templates";
import { invitationDetailLimits, invitationMusicThemes, isAllowedGiftUrl, isAllowedMapUrl, isValidCardNumber, isValidTime, normalizeCardNumber, type InvitationDetails, type InvitationDraftInput, type InvitationEventType, type InvitationMusicTheme, type ScheduleItem } from "@/lib/invitations/draft";
import { accessKey, forgetServerDraft, formatSum, loadCheckoutOffer, loadGuestStatus, loadServerDraft, readServerRef, serverRefKey, startCheckout, startTrial, syncDraft, type CheckoutOffer, type ServerDraftRef, type SyncOutcome } from "@/lib/invitations/draft-sync";
import { pluralize } from "@/lib/invitations/extras-copy";
import { InvitationMusic } from "@/lib/music/engine";
import PhotoUploader from "./PhotoUploader";

type Locale = "uz" | "ru" | "en";
type StepKey = "hosts" | "title" | "date" | "time" | "venue" | "message" | "program" | "media" | "gifts" | "review";
type Invitation = {
  type: string; template: InvitationTemplateId; title: string; hosts: string; date: string; time: string; venue: string; address: string; message: string; mapUrl: string; schedule: ScheduleItem[]; rsvp: boolean;
  music: InvitationMusicTheme | ""; guestbook: boolean; giftCard: string; giftHolder: string; giftLink: string; giftNote: string;
};
const steps: StepKey[] = ["hosts", "title", "date", "time", "venue", "message", "program", "media", "gifts", "review"];

function detailsOf(value: Invitation): InvitationDetails {
  return {
    title: value.title, hosts: value.hosts, date: value.date, time: value.time, venue: value.venue, address: value.address, message: value.message,
    // An unfinished map link is not sent: the step shows the error, autosave keeps the rest.
    mapUrl: isAllowedMapUrl(value.mapUrl.trim()) ? value.mapUrl.trim() : "", schedule: value.schedule.filter((item) => item.label.trim() || item.time), rsvp: value.rsvp,
    music: value.music, guestbook: value.guestbook,
    // Unfinished gift details are kept locally until they are valid, like the map link.
    giftCard: isValidCardNumber(normalizeCardNumber(value.giftCard)) ? normalizeCardNumber(value.giftCard) : "",
    giftHolder: value.giftHolder.trim(), giftLink: isAllowedGiftUrl(value.giftLink.trim()) ? value.giftLink.trim() : "", giftNote: value.giftNote.trim(),
  };
}

const textField = (value: unknown, limit: number) => (typeof value === "string" ? value.slice(0, limit) : "");

/** Schedule rows from a local draft; anything malformed is dropped rather than trusted. */
function restoreSchedule(value: unknown): ScheduleItem[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, invitationDetailLimits.scheduleItems)
    .filter((item): item is ScheduleItem => Boolean(item) && typeof item.time === "string" && typeof item.label === "string")
    .map((item) => ({ time: isValidTime(item.time) ? item.time : "", label: item.label.slice(0, invitationDetailLimits.scheduleLabel) }));
}
const eventTypes = ["wedding", "birthday", "family", "corporate", "graduation"] as const;

const copy = {
  uz: {
    trialTitle: "Bepul sinab ko‘ring", trialHelp: "Havola darhol ishlaydi — {days} {daysWord}, {guests} tagacha mehmon. Yoqsa, to‘lang — o‘sha havola doimiy qoladi.", trialStart: "Sinov davrini boshlash", trialStarting: "Ishga tushirilmoqda…", daysWord: "kun",
    trialActive: "Sinov versiyasi {date} gacha", trialActiveHelp: "Mehmonlar taklifnomani ochishi mumkin. Muddat tugashidan oldin to‘lang — havola o‘zgarmaydi.", trialEnded: "Sinov davri tugadi — to‘lang, havola yana ishlaydi.", trialTooSoon: "Sinov davri tadbirgacha {days} kundan ko‘p qolganda mavjud.", trialUsed: "Bu taklifnoma uchun sinov davri allaqachon bo‘lgan.", trialError: "Sinov davrini boshlab bo‘lmadi. Qayta urinib ko‘ring.", trialDate: "Sinov davrida tadbir sanasi uning tugashidan keyin bo‘lishi kerak.", trialOpen: "Taklifnomani ochish", trialGuests: "Mehmonlar va javoblar", trialCopy: "Havolani nusxalash",
    mediaTitle: "Suratlar va musiqa", mediaHelp: "Bir nechta suratingizni qo‘shing va kayfiyatga mos musiqani tanlang. Bu qadam ixtiyoriy.",
    photosLabel: "Suratlar", photosHelp: "6 tagacha surat. Biz ularni kichraytiramiz va joylashuv ma’lumotlarini olib tashlaymiz.", photosAdd: "Surat qo‘shish", photosUploading: "Yuklanmoqda…", photosRemove: "Suratni o‘chirish", photosError: "Suratni yuklab bo‘lmadi. Boshqa suratni tanlang.", photosFull: "6 ta surat — bu maksimum.", photosOffline: "Server bilan aloqa yo‘q. Birozdan so‘ng qayta urinib ko‘ring.", photosLocked: "Bu taklifnomaga endi surat qo‘shib bo‘lmaydi.", photosCount: "{n} / {max}",
    musicLabel: "Fon musiqasi", musicHelp: "Mehmon taklifnomani ochganda yoqiladi; uni istalgan payt o‘chirsa bo‘ladi. Musiqa brauzerda yaratiladi.", musicNone: "Musiqasiz", musicNames: { tender: "Nafislik — sokin pianino", waltz: "Vals — yengil va bayramona", silk: "Ipak yo‘li — sharqona ohang" }, musicListen: "Tinglash", musicStop: "To‘xtatish",
    giftsTitle: "Tilaklar va sovg‘alar", giftsHelp: "Mehmonlar tilak qoldirishi va xohlasa, sovg‘ani kartaga yuborishi mumkin. Bu qadam ixtiyoriy.",
    guestbookLabel: "Tilaklar kitobi", guestbookHelp: "Mehmonlarning tilaklari taklifnomada ko‘rinadi. Keraksizini buyurtma sahifasida o‘chirasiz.",
    giftCardLabel: "Sovg‘a uchun karta raqami", giftCardHelp: "Raqamni havolasi bor har bir kishi ko‘radi. Mehmon rekvizitlarni tugmani bosgandagina ko‘radi.", giftCardError: "Karta raqami 16–19 ta raqamdan iborat bo‘lishi kerak.", giftHolderLabel: "Karta egasi", giftLinkLabel: "To‘lov havolasi", giftLinkHelp: "Click, Payme yoki bankingizdan o‘tkazma havolasi — undan QR-kod yasaymiz.", giftLinkError: "Click, Payme yoki O‘zbekiston bankining havolasini kiriting.", giftNoteLabel: "Mehmonlar uchun izoh", giftNotePlaceholder: "Sizning ishtirokingiz — eng katta sovg‘a!",
    photosRow: "Suratlar", musicRow: "Musiqa", guestbookRow: "Tilaklar kitobi", giftRow: "Sovg‘a kartasi",
    liveTitle: "Taklifnoma e’lon qilingan", liveHelp: "O‘zgarishlar avtomatik saqlanadi va mehmonlarga darhol ko‘rinadi — havola o‘zgarmaydi.", liveSaved: "Saqlandi — mehmonlar yangi variantni ko‘rmoqda", liveExpired: "Tahrirlash muddati tugagan (tadbirdan 30 kun o‘tdi).", liveIncomplete: "E’lon qilingan taklifnomada ismlar va sana bo‘lishi shart.", liveOpen: "Taklifnomani ochish", liveOrder: "Buyurtma va mehmonlar", liveNew: "Yangi taklifnoma yaratish",
    mapLabel: "Xarita havolasi", mapPlaceholder: "https://maps.app.goo.gl/…", mapHelp: "Google Maps, Yandex Xaritalar yoki 2GIS havolasi. Ko‘rsatilmasa, yo‘nalish manzil bo‘yicha quriladi.", mapError: "Google Maps, Yandex Xaritalar yoki 2GIS havolasini kiriting.",
    programTitle: "Kun dasturi va mehmonlar javobi", programHelp: "Mehmonlar qachon nima bo‘lishini bilsin. Bu qadam ixtiyoriy.", scheduleLabel: "Dastur", scheduleTime: "Vaqt", scheduleEvent: "Nima bo‘ladi", scheduleEventPlaceholder: "Masalan: Kelin-kuyovni kutib olish", scheduleAdd: "Band qo‘shish", scheduleRemove: "Bandni o‘chirish",
    rsvpLabel: "Mehmonlar kelish-kelmasligini bildirsin", rsvpHelp: "Taklifnomada javob shakli bo‘ladi. Javoblar va mehmonlar sonini buyurtma sahifasida ko‘rasiz.", programRows: "Dastur", rsvpRow: "Mehmonlar javobi", on: "Yoqilgan", off: "O‘chirilgan", yes: "Ha",
    priceLabel: "Narxi", phoneLabel: "Telefon raqamingiz", phonePlaceholder: "+998 90 123 45 67", payHelp: "To‘lovdan so‘ng taklifnoma doimiy havola va QR-kod bilan e’lon qilinadi. Raqam faqat buyurtma bo‘yicha aloqa uchun kerak.", payWith: "To‘lov usulini tanlang", paying: "To‘lov sahifasi ochilmoqda…", phoneError: "Telefon raqamini to‘g‘ri kiriting.", checkoutOffline: "To‘lovni boshlab bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.", checkoutPaid: "Bu taklifnoma allaqachon to‘langan.", checkoutUnavailable: "Onlayn to‘lov hozircha mavjud emas.", viewOrder: "Buyurtmani ko‘rish",
    back: "Shablonlarga qaytish", eyebrow: "ASTRON STUDIO", progress: "QADAM", of: "/", next: "Davom etish", previous: "Ortga",
    save: "Qoralamani saqlash", saved: "Qoralama saqlandi", restored: "Qoralama tiklandi", local: "Qoralama avtomatik saqlanadi.",
    syncSaving: "Saqlanmoqda…", syncSaved: "Qoralama saqlandi", syncOffline: "Server bilan aloqa yo‘q — qoralama shu qurilmada saqlandi", syncLocked: "Bu taklifnomani endi tahrirlab bo‘lmaydi", syncFailed: "Qoralamani saqlab bo‘lmadi. Sahifani yopmang va qayta urinib ko‘ring.",
    preview: "Jonli ko‘rinish", showPreview: "Taklifnomani ko‘rish", hidePreview: "Tahrirga qaytish",
    required: "Iltimos, bu maydonni to‘ldiring.", hostsTitle: "Kimlarni taklif qilamiz?", hostsHelp: "Ismlar taklifnomangizning markazida bo‘ladi.", hostsLabel: "Ismlar", hostsPlaceholder: "Masalan: Aziza va Mirjalol",
    titleTitle: "Bayramingizni qanday ataymiz?", titleHelp: "Taklifnomada ko‘rinadigan sarlavha. Istasangiz, tavsiya qilingan nomni o‘zgartiring.", titleLabel: "Taklifnoma sarlavhasi",
    dateTitle: "Qaysi kuni uchrashamiz?", dateHelp: "Bayramingiz sanasini tanlang.", dateLabel: "Tadbir sanasi",
    timeTitle: "Soat nechada boshlaymiz?", timeHelp: "Boshlanish vaqtini kiriting. Hozircha aniq bo‘lmasa, bu qadamni o‘tkazib yuborishingiz mumkin.", timeLabel: "Boshlanish vaqti",
    venueTitle: "Qayerda uchrashamiz?", venueHelp: "Restoran yoki tadbir joyi va mehmonlar topishi uchun manzilni kiriting.", venueLabel: "Joy nomi", venuePlaceholder: "Masalan: Versal Palace", addressLabel: "Manzil", addressPlaceholder: "Toshkent shahri, Amir Temur ko‘chasi",
    messageTitle: "Mehmonlarga tilak qoldiramizmi?", messageHelp: "Qisqa va samimiy xabar yozing. Bu qadam ixtiyoriy.", messageLabel: "Shaxsiy xabar", messagePlaceholder: "Quvonchimizga sherik bo‘ling!", optional: "Ixtiyoriy", skip: "O‘tkazib yuborish",
    reviewTitle: "Taklifnomangiz tayyor ko‘rinadi", reviewHelp: "Barcha ma’lumotlarni tekshiring. O‘zgartirish kerak bo‘lsa, istalgan qadamga qayting.",
    share: "Havolani yaratish", copy: "Havolani nusxalash", copied: "Havola nusxalandi", shareReady: "Taklifnoma havolasi tayyor.", shareError: "Havolani yaratib bo‘lmadi. Matnni qisqartirib ko‘ring.",
    eventNames: ["To‘y", "Tug‘ilgan kun", "Oilaviy bayram", "Korporativ", "Bitiruv"], templateNames: ["Botanika", "Editorial", "Minimal"],
    invitation: "SIZNI TAKLIF ETAMIZ", dateCaption: "BAХTLI KUNIMIZ", location: "MANZIL", note: "Sizni quvonchli kunimizda kutamiz",
    previewTitle: "Taklifnoma ko‘rinishi", edit: "O‘zgartirish", finish: "Tayyor!", finishHelp: "Havolani yaqinlaringizga yuboring. Ushbu MVP havolasi taklifnoma ma’lumotlarini URL ichida saqlaydi.",
    titleDefault: ["To‘yimiz", "Tug‘ilgan kun", "Oilaviy bayram", "Bayram tadbiri", "Bitiruv kechasi"]
  },
  ru: {
    trialTitle: "Попробуйте бесплатно", trialHelp: "Ссылка заработает сразу — на {days} {daysWord}, до {guests} гостей. Понравится — оплатите, и та же ссылка останется навсегда.", trialStart: "Начать пробный период", trialStarting: "Запускаем…", daysWord: "день|дня|дней",
    trialActive: "Пробная версия до {date}", trialActiveHelp: "Гости уже могут открыть приглашение. Оплатите до окончания — ссылка не изменится.", trialEnded: "Пробный период закончился — оплатите, и ссылка снова заработает.", trialTooSoon: "Пробный период доступен, если до события больше {days} дней.", trialUsed: "Пробный период для этого приглашения уже был.", trialError: "Не удалось начать пробный период. Попробуйте ещё раз.", trialDate: "Во время пробного периода дата события должна быть позже его окончания.", trialOpen: "Открыть приглашение", trialGuests: "Гости и ответы", trialCopy: "Скопировать ссылку",
    mediaTitle: "Фото и музыка", mediaHelp: "Добавьте несколько ваших фото и выберите музыку под настроение. Этот шаг необязательный.",
    photosLabel: "Фотографии", photosHelp: "До 6 фото. Мы уменьшим их и уберём данные о месте съёмки.", photosAdd: "Добавить фото", photosUploading: "Загружаем…", photosRemove: "Удалить фото", photosError: "Не удалось загрузить фото. Выберите другое.", photosFull: "6 фото — это максимум.", photosOffline: "Нет связи с сервером. Попробуйте чуть позже.", photosLocked: "В это приглашение больше нельзя добавлять фото.", photosCount: "{n} из {max}",
    musicLabel: "Фоновая музыка", musicHelp: "Включится, когда гость откроет приглашение; её можно выключить в любой момент. Музыка создаётся прямо в браузере.", musicNone: "Без музыки", musicNames: { tender: "Нежность — спокойное фортепиано", waltz: "Вальс — лёгкий и праздничный", silk: "Шёлковый путь — восточный мотив" }, musicListen: "Послушать", musicStop: "Стоп",
    giftsTitle: "Пожелания и подарки", giftsHelp: "Гости смогут оставить пожелание и, если захотят, отправить подарок на карту. Этот шаг необязательный.",
    guestbookLabel: "Книга пожеланий", guestbookHelp: "Пожелания гостей видны в приглашении. Лишние вы удалите на странице заказа.",
    giftCardLabel: "Номер карты для подарков", giftCardHelp: "Номер увидит любой, у кого есть ссылка. Гостю он показывается только по кнопке.", giftCardError: "В номере карты должно быть от 16 до 19 цифр.", giftHolderLabel: "Получатель", giftLinkLabel: "Ссылка для перевода", giftLinkHelp: "Ссылка на перевод из Click, Payme или вашего банка — по ней сделаем QR-код.", giftLinkError: "Вставьте ссылку Click, Payme или банка Узбекистана.", giftNoteLabel: "Пояснение для гостей", giftNotePlaceholder: "Ваше присутствие — лучший подарок!",
    photosRow: "Фото", musicRow: "Музыка", guestbookRow: "Книга пожеланий", giftRow: "Карта для подарков",
    liveTitle: "Приглашение опубликовано", liveHelp: "Изменения сохраняются автоматически и сразу видны гостям — ссылка остаётся прежней.", liveSaved: "Сохранено — гости уже видят новую версию", liveExpired: "Срок правок истёк: прошло 30 дней после события.", liveIncomplete: "В опубликованном приглашении должны быть имена и дата.", liveOpen: "Открыть приглашение", liveOrder: "Заказ и гости", liveNew: "Создать новое приглашение",
    mapLabel: "Ссылка на карту", mapPlaceholder: "https://maps.app.goo.gl/…", mapHelp: "Ссылка из Google Maps, Яндекс Карт или 2ГИС. Если не указать, маршрут построим по адресу.", mapError: "Вставьте ссылку из Google Maps, Яндекс Карт или 2ГИС.",
    programTitle: "Программа дня и ответы гостей", programHelp: "Пусть гости знают, что и когда будет. Этот шаг необязательный.", scheduleLabel: "Программа", scheduleTime: "Время", scheduleEvent: "Что будет", scheduleEventPlaceholder: "Например: Встреча гостей", scheduleAdd: "Добавить пункт", scheduleRemove: "Удалить пункт",
    rsvpLabel: "Гости отвечают, придут ли они", rsvpHelp: "В приглашении появится форма ответа. Ответы и число гостей вы увидите на странице заказа.", programRows: "Программа", rsvpRow: "Ответы гостей", on: "Включены", off: "Выключены", yes: "Да",
    priceLabel: "Стоимость", phoneLabel: "Ваш телефон", phonePlaceholder: "+998 90 123 45 67", payHelp: "После оплаты приглашение будет опубликовано по постоянной ссылке с QR-кодом. Номер нужен только для связи по заказу.", payWith: "Выберите способ оплаты", paying: "Открываем страницу оплаты…", phoneError: "Введите корректный номер телефона.", checkoutOffline: "Не удалось начать оплату. Проверьте интернет и попробуйте ещё раз.", checkoutPaid: "Это приглашение уже оплачено.", checkoutUnavailable: "Онлайн-оплата пока недоступна.", viewOrder: "Открыть заказ",
    back: "Вернуться к шаблонам", eyebrow: "ASTRON STUDIO", progress: "ШАГ", of: "ИЗ", next: "Продолжить", previous: "Назад",
    save: "Сохранить черновик", saved: "Черновик сохранён", restored: "Черновик восстановлен", local: "Черновик сохраняется автоматически.",
    syncSaving: "Сохраняем…", syncSaved: "Черновик сохранён", syncOffline: "Нет связи с сервером — черновик сохранён на этом устройстве", syncLocked: "Это приглашение больше нельзя редактировать", syncFailed: "Не удалось сохранить черновик. Не закрывайте страницу и попробуйте ещё раз.",
    preview: "Предпросмотр", showPreview: "Посмотреть приглашение", hidePreview: "Вернуться к редактированию",
    required: "Пожалуйста, заполните это поле.", hostsTitle: "Кого приглашаем?", hostsHelp: "Имена будут в центре вашего приглашения.", hostsLabel: "Имена", hostsPlaceholder: "Например: Анна и Михаил",
    titleTitle: "Как назовём ваш праздник?", titleHelp: "Заголовок, который увидят гости. Вы можете изменить предложенный вариант.", titleLabel: "Заголовок приглашения",
    dateTitle: "Когда встречаемся?", dateHelp: "Выберите дату вашего события.", dateLabel: "Дата события",
    timeTitle: "Во сколько начинаем?", timeHelp: "Укажите время начала. Если пока не определились, этот шаг можно пропустить.", timeLabel: "Время начала",
    venueTitle: "Где встретимся?", venueHelp: "Укажите площадку и адрес, чтобы гостям было легко вас найти.", venueLabel: "Название места", venuePlaceholder: "Например: Villa Garden", addressLabel: "Адрес", addressPlaceholder: "Ташкент, улица Амира Темура",
    messageTitle: "Оставим пожелание гостям?", messageHelp: "Добавьте короткое личное сообщение. Этот шаг необязательный.", messageLabel: "Личное сообщение", messagePlaceholder: "Будем рады разделить этот день с вами!", optional: "Необязательно", skip: "Пропустить",
    reviewTitle: "Так будет выглядеть ваше приглашение", reviewHelp: "Проверьте детали. Вы можете вернуться к любому шагу и всё изменить.",
    share: "Создать ссылку", copy: "Скопировать ссылку", copied: "Ссылка скопирована", shareReady: "Ссылка на приглашение готова.", shareError: "Не удалось создать ссылку. Попробуйте сократить текст.",
    eventNames: ["Свадьба", "День рождения", "Семейный праздник", "Корпоратив", "Выпускной"], templateNames: ["Ботаника", "Editorial", "Минимализм"],
    invitation: "ПРИГЛАШАЕМ ВАС", dateCaption: "НАШ ОСОБЕННЫЙ ДЕНЬ", location: "МЕСТО", note: "Будем рады разделить этот день с вами",
    previewTitle: "Предпросмотр приглашения", edit: "Изменить", finish: "Готово!", finishHelp: "Отправьте ссылку близким. В этой версии данные приглашения хранятся прямо в ссылке.",
    titleDefault: ["Наша свадьба", "День рождения", "Семейный праздник", "Праздничное событие", "Выпускной вечер"]
  },
  en: {
    trialTitle: "Try it free", trialHelp: "Your link works right away — for {days} {daysWord}, up to {guests} guests. Like it? Pay and the same link stays for good.", trialStart: "Start free trial", trialStarting: "Starting…", daysWord: "day|days",
    trialActive: "Trial until {date}", trialActiveHelp: "Guests can already open the invitation. Pay before it ends — the link stays the same.", trialEnded: "The trial has ended — pay and the link works again.", trialTooSoon: "The trial is available when the event is more than {days} days away.", trialUsed: "This invitation has already had its trial.", trialError: "Could not start the trial. Please try again.", trialDate: "During the trial the event date must be after the trial ends.", trialOpen: "Open invitation", trialGuests: "Guests and replies", trialCopy: "Copy link",
    mediaTitle: "Photos and music", mediaHelp: "Add a few of your photos and pick music for the mood. This step is optional.",
    photosLabel: "Photos", photosHelp: "Up to 6 photos. We make them smaller and remove location data.", photosAdd: "Add photos", photosUploading: "Uploading…", photosRemove: "Remove photo", photosError: "Could not upload this photo. Try another one.", photosFull: "6 photos is the maximum.", photosOffline: "Server unavailable. Please try again shortly.", photosLocked: "Photos can no longer be added to this invitation.", photosCount: "{n} of {max}",
    musicLabel: "Background music", musicHelp: "Starts when a guest opens the invitation; they can turn it off any time. The music is made in the browser.", musicNone: "No music", musicNames: { tender: "Tender — calm piano", waltz: "Waltz — light and festive", silk: "Silk Road — an eastern tune" }, musicListen: "Listen", musicStop: "Stop",
    giftsTitle: "Wishes and gifts", giftsHelp: "Guests can leave a wish and, if they like, send a gift to a card. This step is optional.",
    guestbookLabel: "Guest book", guestbookHelp: "Guests’ wishes show on the invitation. You can remove any on your order page.",
    giftCardLabel: "Card number for gifts", giftCardHelp: "Anyone with the link can see it. Guests see it only after tapping a button.", giftCardError: "A card number has 16 to 19 digits.", giftHolderLabel: "Card holder", giftLinkLabel: "Transfer link", giftLinkHelp: "A transfer link from Click, Payme or your bank — we turn it into a QR code.", giftLinkError: "Paste a Click, Payme or Uzbek bank link.", giftNoteLabel: "A note for guests", giftNotePlaceholder: "Your presence is the best gift!",
    photosRow: "Photos", musicRow: "Music", guestbookRow: "Guest book", giftRow: "Gift card",
    liveTitle: "Your invitation is live", liveHelp: "Changes save automatically and guests see them at once — the link stays the same.", liveSaved: "Saved — guests now see the new version", liveExpired: "Editing has closed: 30 days have passed since the event.", liveIncomplete: "A published invitation needs names and a date.", liveOpen: "Open invitation", liveOrder: "Order and guests", liveNew: "Create a new invitation",
    mapLabel: "Map link", mapPlaceholder: "https://maps.app.goo.gl/…", mapHelp: "A Google Maps, Yandex Maps or 2GIS link. Without it, directions use the address.", mapError: "Paste a Google Maps, Yandex Maps or 2GIS link.",
    programTitle: "Programme and guest replies", programHelp: "Let guests know what happens when. This step is optional.", scheduleLabel: "Programme", scheduleTime: "Time", scheduleEvent: "What happens", scheduleEventPlaceholder: "For example: Welcome drinks", scheduleAdd: "Add item", scheduleRemove: "Remove item",
    rsvpLabel: "Guests reply whether they are coming", rsvpHelp: "The invitation gets a reply form. You will see replies and the guest count on your order page.", programRows: "Programme", rsvpRow: "Guest replies", on: "On", off: "Off", yes: "Yes",
    priceLabel: "Price", phoneLabel: "Your phone number", phonePlaceholder: "+998 90 123 45 67", payHelp: "After payment your invitation is published at a permanent link with a QR code. We use the number only to contact you about this order.", payWith: "Choose how to pay", paying: "Opening the payment page…", phoneError: "Enter a valid phone number.", checkoutOffline: "Could not start the payment. Check your connection and try again.", checkoutPaid: "This invitation is already paid.", checkoutUnavailable: "Online payment is not available yet.", viewOrder: "View order",
    back: "Back to templates", eyebrow: "ASTRON STUDIO", progress: "STEP", of: "OF", next: "Continue", previous: "Back",
    save: "Save draft", saved: "Draft saved", restored: "Draft restored", local: "Your draft saves automatically.",
    syncSaving: "Saving…", syncSaved: "Draft saved", syncOffline: "Server unavailable — draft kept on this device", syncLocked: "This invitation can no longer be edited", syncFailed: "Could not save this draft. Keep this page open and try again.",
    preview: "Live preview", showPreview: "View invitation", hidePreview: "Back to editing",
    required: "Please complete this field.", hostsTitle: "Who are we celebrating?", hostsHelp: "Your names will be at the heart of the invitation.", hostsLabel: "Names", hostsPlaceholder: "For example: Anna & Michael",
    titleTitle: "What should we call the event?", titleHelp: "This is the headline guests will see. You can edit the suggested title.", titleLabel: "Invitation headline",
    dateTitle: "When is the celebration?", dateHelp: "Choose the date of your event.", dateLabel: "Event date",
    timeTitle: "What time should guests arrive?", timeHelp: "Add the start time. You can skip this step if it is not decided yet.", timeLabel: "Start time",
    venueTitle: "Where will we meet?", venueHelp: "Add the venue and address so guests can find you easily.", venueLabel: "Venue name", venuePlaceholder: "For example: Villa Garden", addressLabel: "Address", addressPlaceholder: "City, street and building",
    messageTitle: "A note for your guests?", messageHelp: "Add a short personal message. This step is optional.", messageLabel: "Personal message", messagePlaceholder: "We would love to celebrate with you!", optional: "Optional", skip: "Skip this step",
    reviewTitle: "Your invitation is coming together", reviewHelp: "Review the details. You can return to any step and make changes.",
    share: "Create share link", copy: "Copy invitation link", copied: "Link copied", shareReady: "Your invitation link is ready.", shareError: "Could not create the link. Try shortening the text.",
    eventNames: ["Wedding", "Birthday", "Family celebration", "Corporate", "Graduation"], templateNames: ["Botanical", "Editorial", "Minimal"],
    invitation: "YOU ARE INVITED", dateCaption: "OUR SPECIAL DAY", location: "LOCATION", note: "We would love to celebrate with you",
    previewTitle: "Invitation preview", edit: "Edit", finish: "All ready!", finishHelp: "Send the link to your guests. In this MVP, invitation details are stored in the link itself.",
    titleDefault: ["Our wedding", "Birthday celebration", "Family celebration", "Celebration", "Graduation party"]
  }
} as const;

function eventIndex(type: string) {
  return Math.max(0, eventTypes.indexOf(type as (typeof eventTypes)[number]));
}
function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export default function InvitationBuilder({ locale, initialType, initialTemplate }: { locale: Locale; initialType: string; initialTemplate?: string }) {
  const t = copy[locale];
  const type = eventTypes.includes(initialType as (typeof eventTypes)[number]) ? initialType : "wedding";
  const templateId: InvitationTemplateId = isInvitationTemplateId(initialTemplate) ? initialTemplate : "botanical";
  const selectedTemplate = getInvitationTemplate(templateId);
  const [form, setForm] = useState<Invitation>({ type, template: templateId, title: t.titleDefault[eventIndex(type)], hosts: "", date: "", time: "", venue: "", address: "", message: "", mapUrl: "", schedule: [], rsvp: true, music: "", guestbook: true, giftCard: "", giftHolder: "", giftLink: "", giftNote: "" });
  const [stepIndex, setStepIndex] = useState(0);
  const [notice, setNotice] = useState("");
  const [shareUrl, setShareUrl] = useState("");
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [error, setError] = useState("");
  const [syncState, setSyncState] = useState<"idle" | "saving" | SyncOutcome>("idle");
  const [offer, setOffer] = useState<CheckoutOffer | "loading" | null>("loading");
  const [phone, setPhone] = useState("");
  const [paying, setPaying] = useState(false);
  const [paidOrderId, setPaidOrderId] = useState("");
  // Set when this browser's invitation is already paid: the builder then edits it in place.
  const [live, setLive] = useState<{ id: string; slug: string | null } | null>(null);
  // Free trial of an unpaid invitation: its link works until endsAt.
  const [trial, setTrial] = useState<{ id: string; slug: string | null; endsAt: string; active: boolean } | null>(null);
  const [trialBusy, setTrialBusy] = useState(false);
  const dirty = useRef(false);
  const storageKey = `astron:invitation-draft:v2:${locale}:${type}:${templateId}`;

  useEffect(() => {
    let cancelled = false;
    let restored: Invitation | null = null;
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const value: unknown = JSON.parse(raw);
        if (value && typeof value === "object") {
          const candidate = value as Partial<Invitation>;
          if (candidate.type === type && candidate.template === templateId
            && typeof candidate.hosts === "string" && typeof candidate.title === "string"
            && typeof candidate.date === "string" && typeof candidate.time === "string"
            && typeof candidate.venue === "string" && typeof candidate.address === "string"
            && typeof candidate.message === "string") {
            restored = { type, template: templateId, title: candidate.title.slice(0, 90), hosts: candidate.hosts.slice(0, 70),
              date: candidate.date.slice(0, 10), time: candidate.time.slice(0, 5), venue: candidate.venue.slice(0, 80),
              address: candidate.address.slice(0, 140), message: candidate.message.slice(0, 220),
              mapUrl: typeof candidate.mapUrl === "string" ? candidate.mapUrl.slice(0, invitationDetailLimits.mapUrl) : "",
              schedule: restoreSchedule(candidate.schedule), rsvp: typeof candidate.rsvp === "boolean" ? candidate.rsvp : true,
              music: invitationMusicThemes.includes(candidate.music as InvitationMusicTheme) ? (candidate.music as InvitationMusicTheme) : "",
              guestbook: typeof candidate.guestbook === "boolean" ? candidate.guestbook : true,
              giftCard: textField(candidate.giftCard, 23), giftHolder: textField(candidate.giftHolder, invitationDetailLimits.giftHolder),
              giftLink: textField(candidate.giftLink, invitationDetailLimits.giftLink), giftNote: textField(candidate.giftNote, invitationDetailLimits.giftNote) };
          }
        }
      }
    } catch { /* Ignore invalid or unavailable local drafts. */ }
    queueMicrotask(() => {
      if (cancelled) return;
      if (restored) { setForm(restored); setNotice(t.restored); setDraftLoaded(true); return; }
      // No local copy: this browser may still hold a server draft reference.
      void loadServerDraft(serverRefKey(storageKey)).then((details) => {
        if (cancelled) return;
        if (details) { setForm({ type, template: templateId, ...details }); setNotice(t.restored); }
        setDraftLoaded(true);
      });
    });
    return () => { cancelled = true; };
  }, [storageKey, t.restored, templateId, type]);

  // Price and providers come from the server; without them the free preview link stays available.
  useEffect(() => {
    let cancelled = false;
    void loadCheckoutOffer().then((value) => { if (!cancelled) setOffer(value?.available ? value : null); });
    return () => { cancelled = true; };
  }, []);

  // A paid invitation reopened here is edited in place instead of being paid for again.
  useEffect(() => {
    let cancelled = false;
    const ref = readServerRef(serverRefKey(storageKey));
    if (!ref) return;
    void loadGuestStatus(ref.id, ref.token).then((status) => {
      if (cancelled || !status || status === "not_found") return;
      if (status.status === "paid" || status.status === "published") {
        try { window.localStorage.setItem(accessKey(ref.id), ref.token); } catch { /* storage blocked */ }
        // Once paid, guests see the server copy: edit that, never an older local draft.
        dirty.current = false;
        setForm({ type, template: templateId, ...status.details });
        setLive({ id: ref.id, slug: status.publicSlug });
      } else if (status.trialEndsAt) {
        try { window.localStorage.setItem(accessKey(ref.id), ref.token); } catch { /* storage blocked */ }
        setTrial({ id: ref.id, slug: status.publicSlug, endsAt: status.trialEndsAt, active: Boolean(status.publicSlug) });
      }
    });
    return () => { cancelled = true; };
  }, [storageKey, templateId, type]);

  // Music preview on the media step; stops when leaving the step.
  const preview = useRef<InvitationMusic | null>(null);
  const [listening, setListening] = useState<InvitationMusicTheme | null>(null);
  function stopPreview() { preview.current?.close(); preview.current = null; setListening(null); }
  async function listen(theme: InvitationMusicTheme) {
    const same = listening === theme;
    stopPreview();
    if (same) return;
    const music = new InvitationMusic(theme);
    preview.current = music;
    if (await music.start()) setListening(theme);
  }
  useEffect(() => () => preview.current?.close(), []);

  function startNewInvitation() {
    try { window.localStorage.removeItem(storageKey); } catch { /* storage blocked */ }
    forgetServerDraft(serverRefKey(storageKey));
    window.location.reload();
  }

  const persist = useCallback(async (value: Invitation) => {
    let storedLocally = true;
    try { window.localStorage.setItem(storageKey, JSON.stringify(value)); } catch { storedLocally = false; }
    const draft: InvitationDraftInput = { locale, eventType: value.type as InvitationEventType, templateId: value.template, details: detailsOf(value) };
    setSyncState("saving");
    const outcome = await syncDraft(serverRefKey(storageKey), draft);
    setSyncState(outcome === "offline" && !storedLocally ? "lost" : outcome);
    return outcome;
  }, [locale, storageKey]);

  // Photos live on the server: the media step creates the server draft if autosave has not yet.
  const formRef = useRef(form);
  useEffect(() => { formRef.current = form; }, [form]);
  const ensureServer = useCallback(async (): Promise<ServerDraftRef | null> => {
    const key = serverRefKey(storageKey);
    const existing = readServerRef(key);
    if (existing) return existing;
    await persist(formRef.current);
    return readServerRef(key);
  }, [persist, storageKey]);

  // Autosave: local copy plus server draft, a moment after the guest stops typing.
  useEffect(() => {
    if (!draftLoaded || !dirty.current) return;
    const timer = window.setTimeout(() => { dirty.current = false; void persist(form); }, 1500);
    return () => window.clearTimeout(timer);
  }, [draftLoaded, form, persist]);

  const dateLabel = useMemo(() => {
    if (!form.date) return t.dateCaption;
    const value = new Date(`${form.date}T12:00:00`);
    if (Number.isNaN(value.getTime())) return t.dateCaption;
    return new Intl.DateTimeFormat(locale === "uz" ? "uz-UZ" : locale === "ru" ? "ru-RU" : "en-US", { day: "numeric", month: "long", year: "numeric" }).format(value);
  }, [form.date, locale, t.dateCaption]);

  function update<K extends keyof Invitation>(key: K, value: Invitation[K]) {
    dirty.current = true;
    setForm((current) => ({ ...current, [key]: value }));
    setNotice(""); setError(""); setShareUrl("");
  }
  function updateSchedule(index: number, patch: Partial<ScheduleItem>) {
    update("schedule", form.schedule.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }
  function addScheduleItem() {
    if (form.schedule.length >= invitationDetailLimits.scheduleItems) return;
    update("schedule", [...form.schedule, { time: "", label: "" }]);
  }
  function removeScheduleItem(index: number) {
    update("schedule", form.schedule.filter((_, i) => i !== index));
  }
  async function saveDraft() {
    dirty.current = false;
    const outcome = await persist(form);
    if (outcome === "saved") setNotice(t.saved);
  }
  function validateStep() {
    if (steps[stepIndex] === "hosts" && !form.hosts.trim()) { setError(t.required); return false; }
    if (steps[stepIndex] === "date" && !validDate(form.date)) { setError(t.required); return false; }
    if (steps[stepIndex] === "venue" && form.mapUrl.trim() && !isAllowedMapUrl(form.mapUrl.trim())) { setError(t.mapError); return false; }
    if (steps[stepIndex] === "gifts" && form.giftCard.trim() && !isValidCardNumber(normalizeCardNumber(form.giftCard))) { setError(t.giftCardError); return false; }
    if (steps[stepIndex] === "gifts" && form.giftLink.trim() && !isAllowedGiftUrl(form.giftLink.trim())) { setError(t.giftLinkError); return false; }
    setError("");
    return true;
  }
  function next() {
    if (!validateStep()) return;
    stopPreview();
    setNotice("");
    setStepIndex((current) => Math.min(current + 1, steps.length - 1));
    setPreviewOpen(false);
  }
  function previous() {
    stopPreview();
    setError(""); setNotice("");
    setStepIndex((current) => Math.max(current - 1, 0));
    setPreviewOpen(false);
  }
  function makeShareUrl() {
    if (!form.hosts.trim() || !validDate(form.date)) {
      setStepIndex(!form.hosts.trim() ? 0 : 2); setError(t.required); return;
    }
    try {
      const url = new URL(`/${locale}/invite`, window.location.origin);
      url.searchParams.set("data", JSON.stringify({ ...form, title: form.title.trim() || eventName, hosts: form.hosts.trim(), theme: selectedTemplate.theme }));
      if (url.toString().length > 5000) { setNotice(t.shareError); return; }
      setShareUrl(url.toString()); setNotice(t.shareReady);
    } catch { setNotice(t.shareError); }
  }
  function toDraft(value: Invitation): InvitationDraftInput {
    return { locale, eventType: value.type as InvitationEventType, templateId: value.template, details: detailsOf(value) };
  }
  async function pay(provider: "click" | "payme") {
    if (!form.hosts.trim() || !validDate(form.date)) {
      setStepIndex(!form.hosts.trim() ? 0 : 2); setError(t.required); return;
    }
    if (!/^\+?[\d\s()-]{9,20}$/.test(phone.trim())) { setError(t.phoneError); return; }
    setError(""); setNotice(t.paying); setPaying(true); dirty.current = false;
    try { window.localStorage.setItem(storageKey, JSON.stringify(form)); } catch { /* storage blocked */ }
    const result = await startCheckout(serverRefKey(storageKey), toDraft(form), provider, phone.trim());
    if (result.ok) { window.location.assign(result.payUrl); return; }
    setPaying(false); setNotice("");
    if (result.reason === "paid") { setPaidOrderId(readServerRef(serverRefKey(storageKey))?.id ?? ""); setNotice(t.checkoutPaid); return; }
    if (result.reason === "unavailable") { setOffer(null); setNotice(t.checkoutUnavailable); return; }
    if (result.reason === "incomplete") { setStepIndex(0); setError(t.required); return; }
    setError(result.reason === "phone" ? t.phoneError : t.checkoutOffline);
  }
  async function beginTrial() {
    if (!form.hosts.trim() || !validDate(form.date)) {
      setStepIndex(!form.hosts.trim() ? 0 : 2); setError(t.required); return;
    }
    setError(""); setNotice(""); setTrialBusy(true); dirty.current = false;
    try { window.localStorage.setItem(storageKey, JSON.stringify(form)); } catch { /* storage blocked */ }
    const result = await startTrial(serverRefKey(storageKey), toDraft(form));
    setTrialBusy(false);
    if (result.ok) {
      setTrial({ id: readServerRef(serverRefKey(storageKey))?.id ?? "", slug: result.publicSlug, endsAt: result.trialEndsAt, active: true });
      return;
    }
    const days = offer && offer !== "loading" ? offer.trialDays ?? 0 : 0;
    if (result.reason === "incomplete") { setStepIndex(0); setError(t.required); return; }
    setError(result.reason === "too_soon" ? t.trialTooSoon.replace("{days}", String(days)) : result.reason === "used" ? t.trialUsed : result.reason === "paid" ? t.checkoutPaid : t.trialError);
  }
  async function copyTrialLink() {
    if (!trial?.slug) return;
    const url = `${window.location.origin}/${locale}/i/${trial.slug}`;
    try { await navigator.clipboard.writeText(url); setNotice(t.copied); } catch { setNotice(url); }
  }
  async function copyLink() {
    if (!shareUrl) return;
    try { await navigator.clipboard.writeText(shareUrl); setNotice(t.copied); }
    catch { setNotice(shareUrl); }
  }
  async function nativeShare() {
    if (!shareUrl) return;
    if (!navigator.share) { await copyLink(); return; }
    try { await navigator.share({ title: form.title, text: form.message || t.note, url: shareUrl }); }
    catch { /* Keep the copy action available if sharing is cancelled. */ }
  }

  const step = steps[stepIndex];
  const eventName = t.eventNames[eventIndex(type)];
  const hostsValue = form.hosts || (locale === "ru" ? "Анна и Михаил" : locale === "uz" ? "Aziza va Mirjalol" : "Anna & Michael");
  const titleValue = form.title || eventName;
  const dateValue = form.date ? dateLabel : t.dateCaption;
  const isOptional = step === "time" || step === "venue" || step === "message" || step === "program" || step === "media" || step === "gifts";
  const stepHeading = { hosts: t.hostsTitle, title: t.titleTitle, date: t.dateTitle, time: t.timeTitle, venue: t.venueTitle, message: t.messageTitle, program: t.programTitle, media: t.mediaTitle, gifts: t.giftsTitle, review: t.reviewTitle }[step];
  const stepHelp = { hosts: t.hostsHelp, title: t.titleHelp, date: t.dateHelp, time: t.timeHelp, venue: t.venueHelp, message: t.messageHelp, program: t.programHelp, media: t.mediaHelp, gifts: t.giftsHelp, review: t.reviewHelp }[step];

  return (
    <main className="guided-builder">
      <header className="guided-header">
        <Link className="brand" href={`/${locale}/templates`}><span className="brand-mark">a.</span><span>astron</span></Link>
        <div className="guided-progress" aria-label={`${t.progress} ${stepIndex + 1} ${t.of} ${steps.length}`}>
          <div className="guided-progress-copy"><span>{t.progress} {stepIndex + 1} {t.of} {steps.length}</span><strong>{Math.round(((stepIndex + 1) / steps.length) * 100)}%</strong></div>
          <div className="guided-progress-track"><span style={{ width: `${((stepIndex + 1) / steps.length) * 100}%` }} /></div>
        </div>
        <Link className="guided-exit" href={`/${locale}/templates`}>← {t.back}</Link>
      </header>
      <div className={`guided-layout ${previewOpen ? "is-preview-open" : ""}`}>
        <section className="guided-form-panel" aria-labelledby="guided-step-title">
          <div className="guided-step-meta"><span>{t.eyebrow}</span><span>{String(stepIndex + 1).padStart(2, "0")} / {String(steps.length).padStart(2, "0")}</span></div>
          <div className="guided-step-copy" key={step}><h1 id="guided-step-title">{stepHeading}</h1><p>{stepHelp}</p></div>
          {step === "hosts" && <div className="guided-fields"><label htmlFor="invitation-hosts">{t.hostsLabel}<span className="guided-required">*</span></label><input id="invitation-hosts" autoFocus value={form.hosts} onChange={(e) => update("hosts", e.target.value)} placeholder={t.hostsPlaceholder} maxLength={70} aria-invalid={Boolean(error)} aria-describedby={error ? "guided-error" : undefined} /></div>}
          {step === "title" && <div className="guided-fields"><label htmlFor="invitation-title">{t.titleLabel}</label><input id="invitation-title" autoFocus value={form.title} onChange={(e) => update("title", e.target.value)} placeholder={eventName} maxLength={90} /></div>}
          {step === "date" && <div className="guided-fields"><label htmlFor="invitation-date">{t.dateLabel}<span className="guided-required">*</span></label><input id="invitation-date" autoFocus type="date" value={form.date} onChange={(e) => update("date", e.target.value)} aria-invalid={Boolean(error)} aria-describedby={error ? "guided-error" : undefined} /></div>}
          {step === "time" && <div className="guided-fields"><label htmlFor="invitation-time">{t.timeLabel}</label><input id="invitation-time" autoFocus type="time" value={form.time} onChange={(e) => update("time", e.target.value)} /></div>}
          {step === "venue" && <div className="guided-fields guided-related-fields"><label htmlFor="invitation-venue">{t.venueLabel}</label><input id="invitation-venue" autoFocus value={form.venue} onChange={(e) => update("venue", e.target.value)} placeholder={t.venuePlaceholder} maxLength={80} /><label htmlFor="invitation-address">{t.addressLabel}</label><input id="invitation-address" value={form.address} onChange={(e) => update("address", e.target.value)} placeholder={t.addressPlaceholder} maxLength={140} /><label htmlFor="invitation-map">{t.mapLabel} <span className="guided-optional">· {t.optional}</span></label><input id="invitation-map" type="url" inputMode="url" value={form.mapUrl} onChange={(e) => update("mapUrl", e.target.value)} placeholder={t.mapPlaceholder} maxLength={invitationDetailLimits.mapUrl} aria-describedby="invitation-map-help" aria-invalid={error === t.mapError} /><p className="guided-field-help" id="invitation-map-help">{t.mapHelp}</p></div>}
          {step === "message" && <div className="guided-fields"><label htmlFor="invitation-message">{t.messageLabel} <span className="guided-optional">· {t.optional}</span></label><textarea id="invitation-message" autoFocus value={form.message} onChange={(e) => update("message", e.target.value)} placeholder={t.messagePlaceholder} maxLength={220} rows={3} /></div>}
          {step === "program" && <div className="guided-fields guided-program">
            <fieldset className="guided-schedule">
              <legend>{t.scheduleLabel} <span className="guided-optional">· {t.optional}</span></legend>
              {form.schedule.map((item, index) => <div className="guided-schedule-row" key={index}>
                <input type="time" aria-label={`${t.scheduleTime} ${index + 1}`} value={item.time} onChange={(e) => updateSchedule(index, { time: e.target.value })} />
                <input aria-label={`${t.scheduleEvent} ${index + 1}`} value={item.label} onChange={(e) => updateSchedule(index, { label: e.target.value })} placeholder={t.scheduleEventPlaceholder} maxLength={invitationDetailLimits.scheduleLabel} />
                <button type="button" className="guided-schedule-remove" onClick={() => removeScheduleItem(index)} aria-label={`${t.scheduleRemove} ${index + 1}`}>×</button>
              </div>)}
              {form.schedule.length < invitationDetailLimits.scheduleItems && <button type="button" className="guided-schedule-add" onClick={addScheduleItem}>+ {t.scheduleAdd}</button>}
            </fieldset>
            <label className="guided-switch"><input type="checkbox" checked={form.rsvp} onChange={(e) => update("rsvp", e.target.checked)} aria-describedby="invitation-rsvp-help" /><span>{t.rsvpLabel}</span></label>
            <p className="guided-field-help" id="invitation-rsvp-help">{t.rsvpHelp}</p>
          </div>}
          {step === "media" && <div className="guided-fields guided-media">
            <PhotoUploader ensureServer={ensureServer} t={{ label: t.photosLabel, help: t.photosHelp, add: t.photosAdd, uploading: t.photosUploading, remove: t.photosRemove, error: t.photosError, full: t.photosFull, offline: t.photosOffline, locked: t.photosLocked, count: t.photosCount }} />
            <fieldset className="guided-music">
              <legend>{t.musicLabel} <span className="guided-optional">· {t.optional}</span></legend>
              {(["", ...invitationMusicThemes] as const).map((theme) => <div key={theme || "none"} className={`guided-music-option ${form.music === theme ? "is-selected" : ""}`}>
                <label><input type="radio" name="invitation-music" checked={form.music === theme} onChange={() => update("music", theme)} /><span>{theme ? t.musicNames[theme] : t.musicNone}</span></label>
                {theme && <button type="button" onClick={() => void listen(theme)} aria-pressed={listening === theme} aria-label={`${listening === theme ? t.musicStop : t.musicListen}: ${t.musicNames[theme]}`}>{listening === theme ? `■ ${t.musicStop}` : `▶ ${t.musicListen}`}</button>}
              </div>)}
              <p className="guided-field-help">{t.musicHelp}</p>
            </fieldset>
          </div>}
          {step === "gifts" && <div className="guided-fields guided-related-fields">
            <label className="guided-switch"><input type="checkbox" checked={form.guestbook} onChange={(e) => update("guestbook", e.target.checked)} aria-describedby="invitation-guestbook-help" /><span>{t.guestbookLabel}</span></label>
            <p className="guided-field-help" id="invitation-guestbook-help">{t.guestbookHelp}</p>
            <label htmlFor="gift-card">{t.giftCardLabel} <span className="guided-optional">· {t.optional}</span></label>
            <input id="gift-card" inputMode="numeric" autoComplete="off" value={form.giftCard} onChange={(e) => update("giftCard", e.target.value.replace(/[^\d\s-]/g, "").slice(0, 23))} placeholder="8600 0000 0000 0000" aria-invalid={error === t.giftCardError} aria-describedby="gift-card-help" />
            <p className="guided-field-help" id="gift-card-help">{t.giftCardHelp}</p>
            <label htmlFor="gift-holder">{t.giftHolderLabel}</label>
            <input id="gift-holder" value={form.giftHolder} onChange={(e) => update("giftHolder", e.target.value)} maxLength={invitationDetailLimits.giftHolder} autoComplete="off" />
            <label htmlFor="gift-link">{t.giftLinkLabel} <span className="guided-optional">· {t.optional}</span></label>
            <input id="gift-link" type="url" inputMode="url" value={form.giftLink} onChange={(e) => update("giftLink", e.target.value)} placeholder="https://my.click.uz/…" maxLength={invitationDetailLimits.giftLink} aria-invalid={error === t.giftLinkError} aria-describedby="gift-link-help" />
            <p className="guided-field-help" id="gift-link-help">{t.giftLinkHelp}</p>
            <label htmlFor="gift-note">{t.giftNoteLabel}</label>
            <textarea id="gift-note" value={form.giftNote} onChange={(e) => update("giftNote", e.target.value)} placeholder={t.giftNotePlaceholder} maxLength={invitationDetailLimits.giftNote} rows={2} />
          </div>}
          {step === "review" && <div className="guided-review-card">
            <div><span>{t.templateNames[["botanical", "editorial", "minimal"].indexOf(templateId)]}</span><strong>{form.hosts}</strong></div>
            <dl><div><dt>{t.dateLabel}</dt><dd>{form.date ? dateLabel : "—"}</dd></div><div><dt>{t.timeLabel}</dt><dd>{form.time || "—"}</dd></div><div><dt>{t.venueLabel}</dt><dd>{form.venue || "—"}</dd></div><div><dt>{t.programRows}</dt><dd>{detailsOf(form).schedule.length || "—"}</dd></div><div><dt>{t.rsvpRow}</dt><dd>{form.rsvp ? t.on : t.off}</dd></div><div><dt>{t.musicRow}</dt><dd>{form.music ? t.musicNames[form.music].split(" — ")[0] : "—"}</dd></div><div><dt>{t.guestbookRow}</dt><dd>{form.guestbook ? t.yes : "—"}</dd></div><div><dt>{t.giftRow}</dt><dd>{detailsOf(form).giftCard || detailsOf(form).giftLink ? t.yes : "—"}</dd></div></dl>
            {live && <div className="guided-live" role="status">
              <strong>{t.liveTitle}</strong>
              <p>{t.liveHelp}</p>
              <div className="guided-live-actions">
                {live.slug && <a className="guided-live-primary" href={`/${locale}/i/${live.slug}`} target="_blank" rel="noopener noreferrer">{t.liveOpen} ↗</a>}
                <Link href={`/${locale}/order/${live.id}`}>{t.liveOrder} →</Link>
                <button type="button" onClick={startNewInvitation}>{t.liveNew}</button>
              </div>
            </div>}
            {!live && offer && offer !== "loading" && (offer.trialDays ?? 0) > 0 && <div className={`guided-trial ${trial?.active ? "is-active" : ""}`} role="status">
              {trial?.active ? <>
                <strong>{t.trialActive.replace("{date}", new Intl.DateTimeFormat(locale === "uz" ? "uz-UZ" : locale === "ru" ? "ru-RU" : "en-US", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(trial.endsAt)))}</strong>
                <p>{t.trialActiveHelp}</p>
                <div className="guided-live-actions">
                  {trial.slug && <a className="guided-live-primary" href={`/${locale}/i/${trial.slug}`} target="_blank" rel="noopener noreferrer">{t.trialOpen} ↗</a>}
                  {trial.id && <Link href={`/${locale}/order/${trial.id}`}>{t.trialGuests} →</Link>}
                  <button type="button" onClick={() => void copyTrialLink()}>{t.trialCopy}</button>
                </div>
              </> : trial ? <p>{t.trialEnded}</p> : <>
                <strong>{t.trialTitle}</strong>
                <p>{t.trialHelp.replace("{days}", String(offer.trialDays)).replace("{daysWord}", pluralize(t.daysWord, offer.trialDays ?? 0, locale)).replace("{guests}", String(offer.trialGuests ?? 20))}</p>
                <button type="button" className="guided-trial-start btn-sheen" disabled={trialBusy} onClick={() => void beginTrial()}>{trialBusy ? t.trialStarting : t.trialStart}</button>
              </>}
            </div>}
            {!live && offer && offer !== "loading" && offer.priceMinor !== null && <div className="guided-checkout">
              <div className="guided-price"><span>{t.priceLabel}</span><strong>{formatSum(offer.priceMinor, locale)}</strong></div>
              <label htmlFor="checkout-phone">{t.phoneLabel}<span className="guided-required">*</span></label>
              <input id="checkout-phone" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => { setPhone(e.target.value); setError(""); }} placeholder={t.phonePlaceholder} maxLength={20} aria-invalid={error === t.phoneError} aria-describedby="checkout-help" />
              <p id="checkout-help" className="guided-checkout-help">{t.payHelp}</p>
              <p className="guided-pay-caption" id="checkout-pay-caption">{t.payWith}</p>
              <div className="guided-pay-buttons" role="group" aria-labelledby="checkout-pay-caption">{offer.providers.map((provider) => <button key={provider} type="button" className={`guided-pay guided-pay-${provider} btn-sheen`} disabled={paying} onClick={() => void pay(provider)}>{provider === "click" ? "Click" : "Payme"} <span aria-hidden="true">→</span></button>)}</div>
              {paidOrderId && <Link className="guided-order-link" href={`/${locale}/order/${paidOrderId}`}>{t.viewOrder} →</Link>}
            </div>}
            {shareUrl && <p className="guided-success" role="status">{notice}</p>}
            {shareUrl && <div className="guided-share-url"><input readOnly aria-label={t.copy} value={shareUrl} onFocus={(e) => e.currentTarget.select()} /><button type="button" onClick={() => void copyLink()}>{t.copy}</button></div>}
          </div>}
          {error && <p className="guided-error" id="guided-error" role="alert">{error}</p>}
          {notice && !shareUrl && <p className="guided-notice" role="status">{notice}</p>}
          {(syncState === "offline" || syncState === "lost" || syncState === "locked" || syncState === "expired" || syncState === "incomplete" || syncState === "trialDate") && <p className="guided-notice" role="status">{syncState === "offline" ? t.syncOffline : syncState === "lost" ? t.syncFailed : syncState === "expired" ? t.liveExpired : syncState === "incomplete" ? t.liveIncomplete : syncState === "trialDate" ? t.trialDate : t.syncLocked}</p>}
          <div className="guided-step-footer">
            <div className="guided-footer-left"><button type="button" className="guided-save" onClick={() => void saveDraft()}>{t.save}</button>{draftLoaded && <span className="guided-local-note">{syncState === "saving" ? t.syncSaving : syncState === "saved" ? (live ? t.liveSaved : t.syncSaved) : syncState === "offline" ? t.syncOffline : syncState === "lost" ? t.syncFailed : syncState === "locked" ? t.syncLocked : t.local}</span>}</div>
            <div className="guided-footer-actions">
              {stepIndex > 0 && <button type="button" className="guided-back" onClick={previous}>← {t.previous}</button>}
              {isOptional && <button type="button" className="guided-skip" onClick={next}>{t.skip}</button>}
              {step !== "review" ? <button type="button" className="guided-next btn-sheen" onClick={next}>{t.next} <span>→</span></button>
                : live || offer !== null ? null
                : !shareUrl ? <button type="button" className="guided-next btn-sheen" onClick={makeShareUrl}>{t.share} <span>↗</span></button>
                : <button type="button" className="guided-next btn-sheen" onClick={() => void nativeShare()}>{locale === "ru" ? "Поделиться" : locale === "uz" ? "Ulashish" : "Share"} <span>↗</span></button>}
            </div>
          </div>
          {step === "review" && shareUrl && <button type="button" className="guided-copy-secondary" onClick={() => void copyLink()}>{t.copy}</button>}
        </section>
        <aside className="guided-preview-panel" aria-label={t.preview}>
          <div className="guided-preview-heading"><span>{t.preview}</span><span>✦ ASTRON</span></div>
          <div className="guided-preview-stage"><InvitationArtwork template={templateId} theme={selectedTemplate.theme} invitationLabel={t.invitation} dateCaption={t.dateCaption} hosts={hostsValue} title={titleValue} date={dateValue} time={form.time} locationLabel={t.location} venue={form.venue} address={form.address} message={form.message || t.note} footerLabel="ASTRON STUDIO" compact /></div>
          <p className="guided-preview-caption">{t.previewTitle}</p>
        </aside>
      </div>
      <button type="button" className="guided-mobile-preview-toggle" onClick={() => setPreviewOpen((open) => !open)}>{previewOpen ? t.hidePreview : t.showPreview}</button>
    </main>
  );
}
