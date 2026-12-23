"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import InvitationArtwork from "@/components/invitations/InvitationArtwork";
import { getInvitationTemplate, isInvitationTemplateId, type InvitationTemplateId } from "@/lib/invitations/templates";
import { invitationDetailLimits, isAllowedMapUrl, isValidTime, type InvitationDetails, type InvitationDraftInput, type InvitationEventType, type ScheduleItem } from "@/lib/invitations/draft";
import { accessKey, forgetServerDraft, formatSum, loadCheckoutOffer, loadGuestStatus, loadServerDraft, readServerRef, serverRefKey, startCheckout, syncDraft, type CheckoutOffer, type SyncOutcome } from "@/lib/invitations/draft-sync";

type Locale = "uz" | "ru" | "en";
type StepKey = "hosts" | "title" | "date" | "time" | "venue" | "message" | "program" | "review";
type Invitation = { type: string; template: InvitationTemplateId; title: string; hosts: string; date: string; time: string; venue: string; address: string; message: string; mapUrl: string; schedule: ScheduleItem[]; rsvp: boolean };
const steps: StepKey[] = ["hosts", "title", "date", "time", "venue", "message", "program", "review"];

function detailsOf(value: Invitation): InvitationDetails {
  return {
    title: value.title, hosts: value.hosts, date: value.date, time: value.time, venue: value.venue, address: value.address, message: value.message,
    // An unfinished map link is not sent: the step shows the error, autosave keeps the rest.
    mapUrl: isAllowedMapUrl(value.mapUrl.trim()) ? value.mapUrl.trim() : "", schedule: value.schedule.filter((item) => item.label.trim() || item.time), rsvp: value.rsvp,
  };
}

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
    liveTitle: "Taklifnoma e’lon qilingan", liveHelp: "O‘zgarishlar avtomatik saqlanadi va mehmonlarga darhol ko‘rinadi — havola o‘zgarmaydi.", liveSaved: "Saqlandi — mehmonlar yangi variantni ko‘rmoqda", liveExpired: "Tahrirlash muddati tugagan (tadbirdan 30 kun o‘tdi).", liveIncomplete: "E’lon qilingan taklifnomada ismlar va sana bo‘lishi shart.", liveOpen: "Taklifnomani ochish", liveOrder: "Buyurtma va mehmonlar", liveNew: "Yangi taklifnoma yaratish",
    mapLabel: "Xarita havolasi", mapPlaceholder: "https://maps.app.goo.gl/…", mapHelp: "Google Maps, Yandex Xaritalar yoki 2GIS havolasi. Ko‘rsatilmasa, yo‘nalish manzil bo‘yicha quriladi.", mapError: "Google Maps, Yandex Xaritalar yoki 2GIS havolasini kiriting.",
    programTitle: "Kun dasturi va mehmonlar javobi", programHelp: "Mehmonlar qachon nima bo‘lishini bilsin. Bu qadam ixtiyoriy.", scheduleLabel: "Dastur", scheduleTime: "Vaqt", scheduleEvent: "Nima bo‘ladi", scheduleEventPlaceholder: "Masalan: Kelin-kuyovni kutib olish", scheduleAdd: "Band qo‘shish", scheduleRemove: "Bandni o‘chirish",
    rsvpLabel: "Mehmonlar kelish-kelmasligini bildirsin", rsvpHelp: "Taklifnomada javob shakli bo‘ladi. Javoblar va mehmonlar sonini buyurtma sahifasida ko‘rasiz.", programRows: "Dastur", rsvpRow: "Mehmonlar javobi", on: "Yoqilgan", off: "O‘chirilgan",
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
    liveTitle: "Приглашение опубликовано", liveHelp: "Изменения сохраняются автоматически и сразу видны гостям — ссылка остаётся прежней.", liveSaved: "Сохранено — гости уже видят новую версию", liveExpired: "Срок правок истёк: прошло 30 дней после события.", liveIncomplete: "В опубликованном приглашении должны быть имена и дата.", liveOpen: "Открыть приглашение", liveOrder: "Заказ и гости", liveNew: "Создать новое приглашение",
    mapLabel: "Ссылка на карту", mapPlaceholder: "https://maps.app.goo.gl/…", mapHelp: "Ссылка из Google Maps, Яндекс Карт или 2ГИС. Если не указать, маршрут построим по адресу.", mapError: "Вставьте ссылку из Google Maps, Яндекс Карт или 2ГИС.",
    programTitle: "Программа дня и ответы гостей", programHelp: "Пусть гости знают, что и когда будет. Этот шаг необязательный.", scheduleLabel: "Программа", scheduleTime: "Время", scheduleEvent: "Что будет", scheduleEventPlaceholder: "Например: Встреча гостей", scheduleAdd: "Добавить пункт", scheduleRemove: "Удалить пункт",
    rsvpLabel: "Гости отвечают, придут ли они", rsvpHelp: "В приглашении появится форма ответа. Ответы и число гостей вы увидите на странице заказа.", programRows: "Программа", rsvpRow: "Ответы гостей", on: "Включены", off: "Выключены",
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
    liveTitle: "Your invitation is live", liveHelp: "Changes save automatically and guests see them at once — the link stays the same.", liveSaved: "Saved — guests now see the new version", liveExpired: "Editing has closed: 30 days have passed since the event.", liveIncomplete: "A published invitation needs names and a date.", liveOpen: "Open invitation", liveOrder: "Order and guests", liveNew: "Create a new invitation",
    mapLabel: "Map link", mapPlaceholder: "https://maps.app.goo.gl/…", mapHelp: "A Google Maps, Yandex Maps or 2GIS link. Without it, directions use the address.", mapError: "Paste a Google Maps, Yandex Maps or 2GIS link.",
    programTitle: "Programme and guest replies", programHelp: "Let guests know what happens when. This step is optional.", scheduleLabel: "Programme", scheduleTime: "Time", scheduleEvent: "What happens", scheduleEventPlaceholder: "For example: Welcome drinks", scheduleAdd: "Add item", scheduleRemove: "Remove item",
    rsvpLabel: "Guests reply whether they are coming", rsvpHelp: "The invitation gets a reply form. You will see replies and the guest count on your order page.", programRows: "Programme", rsvpRow: "Guest replies", on: "On", off: "Off",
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
  const [form, setForm] = useState<Invitation>({ type, template: templateId, title: t.titleDefault[eventIndex(type)], hosts: "", date: "", time: "", venue: "", address: "", message: "", mapUrl: "", schedule: [], rsvp: true });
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
              schedule: restoreSchedule(candidate.schedule), rsvp: typeof candidate.rsvp === "boolean" ? candidate.rsvp : true };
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
      }
    });
    return () => { cancelled = true; };
  }, [storageKey, templateId, type]);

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
    setError("");
    return true;
  }
  function next() {
    if (!validateStep()) return;
    setNotice("");
    setStepIndex((current) => Math.min(current + 1, steps.length - 1));
    setPreviewOpen(false);
  }
  function previous() {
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
  const isOptional = step === "time" || step === "venue" || step === "message" || step === "program";
  const stepHeading = { hosts: t.hostsTitle, title: t.titleTitle, date: t.dateTitle, time: t.timeTitle, venue: t.venueTitle, message: t.messageTitle, program: t.programTitle, review: t.reviewTitle }[step];
  const stepHelp = { hosts: t.hostsHelp, title: t.titleHelp, date: t.dateHelp, time: t.timeHelp, venue: t.venueHelp, message: t.messageHelp, program: t.programHelp, review: t.reviewHelp }[step];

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
          <div className="guided-step-meta"><span>{t.eyebrow}</span><span>0{stepIndex + 1} / 0{steps.length}</span></div>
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
          {step === "review" && <div className="guided-review-card">
            <div><span>{t.templateNames[["botanical", "editorial", "minimal"].indexOf(templateId)]}</span><strong>{form.hosts}</strong></div>
            <dl><div><dt>{t.dateLabel}</dt><dd>{form.date ? dateLabel : "—"}</dd></div><div><dt>{t.timeLabel}</dt><dd>{form.time || "—"}</dd></div><div><dt>{t.venueLabel}</dt><dd>{form.venue || "—"}</dd></div><div><dt>{t.programRows}</dt><dd>{detailsOf(form).schedule.length || "—"}</dd></div><div><dt>{t.rsvpRow}</dt><dd>{form.rsvp ? t.on : t.off}</dd></div></dl>
            {live && <div className="guided-live" role="status">
              <strong>{t.liveTitle}</strong>
              <p>{t.liveHelp}</p>
              <div className="guided-live-actions">
                {live.slug && <a className="guided-live-primary" href={`/${locale}/i/${live.slug}`} target="_blank" rel="noopener noreferrer">{t.liveOpen} ↗</a>}
                <Link href={`/${locale}/order/${live.id}`}>{t.liveOrder} →</Link>
                <button type="button" onClick={startNewInvitation}>{t.liveNew}</button>
              </div>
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
          {(syncState === "offline" || syncState === "lost" || syncState === "locked" || syncState === "expired" || syncState === "incomplete") && <p className="guided-notice" role="status">{syncState === "offline" ? t.syncOffline : syncState === "lost" ? t.syncFailed : syncState === "expired" ? t.liveExpired : syncState === "incomplete" ? t.liveIncomplete : t.syncLocked}</p>}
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
