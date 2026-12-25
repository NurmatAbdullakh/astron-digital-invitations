"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type PointerEvent } from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import TemplatePage from "@/components/invitations/TemplatePage";
import { getInvitationTemplate, isInvitationTemplateId, type InvitationTemplateId } from "@/lib/invitations/templates";
import { dateParts } from "@/lib/invitations/content";
import { useKeyboardViewport } from "@/components/mobile/useKeyboardViewport";
import { confirmClosing, getWebApp, onTelegramReady, openExternal, pushBackHandler } from "@/lib/telegram/webapp";
import type { InvitationDraftInput, InvitationEventType } from "@/lib/invitations/draft";
import { formatSum, builderAction, detachInvitation, loadCheckoutOffer, loadGuestStatus, readServerRef, serverRefKey, startCheckout, syncDraft, type CheckoutOffer, type SyncOutcome } from "@/lib/invitations/draft-sync";
import { publicInvitationPath } from "@/lib/invitations/share-url";

type Locale = "uz" | "ru" | "en";
type StepKey = "hosts" | "title" | "date" | "time" | "venue" | "message" | "review";
type Invitation = { type: string; template: InvitationTemplateId; title: string; hosts: string; date: string; time: string; venue: string; address: string; message: string };
const chipCopy = { uz: { show: "Ko‘rish", hide: "Tahrirlash" }, ru: { show: "Обзор", hide: "Изменить" }, en: { show: "Preview", hide: "Edit" } } as const;
// Tapping a footer button must not blur the field first: the layout would move under the finger.
const keepFocus = (event: PointerEvent) => event.preventDefault();
const steps: StepKey[] = ["hosts", "title", "date", "time", "venue", "message", "review"];
const eventTypes = ["wedding", "birthday", "family", "corporate", "graduation"] as const;

const copy = {
  uz: {
    priceLabel: "Narxi", phoneLabel: "Telefon raqamingiz", phonePlaceholder: "+998 90 123 45 67", payHelp: "To‘lovdan so‘ng taklifnoma doimiy havola va QR-kod bilan e’lon qilinadi. Raqam faqat buyurtma bo‘yicha aloqa uchun kerak.", payByCard: "Karta orqali o‘tkazma", payWith: "To‘lov usulini tanlang", paying: "To‘lov sahifasi ochilmoqda…", phoneError: "Telefon raqamini to‘g‘ri kiriting.", checkoutOffline: "To‘lovni boshlab bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.", checkoutPaid: "Bu taklifnoma allaqachon to‘langan.", checkoutUnavailable: "Onlayn to‘lov hozircha mavjud emas.", viewOrder: "Buyurtmani ko‘rish",
    openPaid: "Bu taklifnoma allaqachon to‘langan — uni ochish", pending: "Bu taklifnoma to‘lovni kutmoqda.", resumePayment: "To‘lovni davom ettirish", startNew: "Yangisini yaratish",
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
    eventNames: ["To‘y", "Tug‘ilgan kun", "Oilaviy bayram", "Korporativ", "Bitiruv"],
    note: "Sizni quvonchli kunimizda kutamiz",
    previewTitle: "Taklifnoma ko‘rinishi", edit: "O‘zgartirish", finish: "Tayyor!", finishHelp: "Havolani yaqinlaringizga yuboring. Ushbu MVP havolasi taklifnoma ma’lumotlarini URL ichida saqlaydi.",
    titleDefault: ["To‘yimiz", "Tug‘ilgan kun", "Oilaviy bayram", "Bayram tadbiri", "Bitiruv kechasi"]
  },
  ru: {
    priceLabel: "Стоимость", phoneLabel: "Ваш телефон", phonePlaceholder: "+998 90 123 45 67", payHelp: "После оплаты приглашение будет опубликовано по постоянной ссылке с QR-кодом. Номер нужен только для связи по заказу.", payByCard: "Перевод на карту", payWith: "Выберите способ оплаты", paying: "Открываем страницу оплаты…", phoneError: "Введите корректный номер телефона.", checkoutOffline: "Не удалось начать оплату. Проверьте интернет и попробуйте ещё раз.", checkoutPaid: "Это приглашение уже оплачено.", checkoutUnavailable: "Онлайн-оплата пока недоступна.", viewOrder: "Открыть заказ",
    openPaid: "Это приглашение уже оплачено — открыть его", pending: "Это приглашение ожидает оплаты.", resumePayment: "Продолжить оплату", startNew: "Создать новое",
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
    eventNames: ["Свадьба", "День рождения", "Семейный праздник", "Корпоратив", "Выпускной"],
    note: "Будем рады разделить этот день с вами",
    previewTitle: "Предпросмотр приглашения", edit: "Изменить", finish: "Готово!", finishHelp: "Отправьте ссылку близким. В этой версии данные приглашения хранятся прямо в ссылке.",
    titleDefault: ["Наша свадьба", "День рождения", "Семейный праздник", "Праздничное событие", "Выпускной вечер"]
  },
  en: {
    priceLabel: "Price", phoneLabel: "Your phone number", phonePlaceholder: "+998 90 123 45 67", payHelp: "After payment your invitation is published at a permanent link with a QR code. We use the number only to contact you about this order.", payByCard: "Card transfer", payWith: "Choose how to pay", paying: "Opening the payment page…", phoneError: "Enter a valid phone number.", checkoutOffline: "Could not start the payment. Check your connection and try again.", checkoutPaid: "This invitation is already paid.", checkoutUnavailable: "Online payment is not available yet.", viewOrder: "View order",
    openPaid: "This invitation is already paid — open it", pending: "This invitation is awaiting payment.", resumePayment: "Continue payment", startNew: "Create a new one",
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
    eventNames: ["Wedding", "Birthday", "Family celebration", "Corporate", "Graduation"],
    note: "We would love to celebrate with you",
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

function emptyForm(locale: Locale, type: string, template: InvitationTemplateId): Invitation {
  return { type, template, title: copy[locale].titleDefault[eventIndex(type)], hosts: "", date: "", time: "", venue: "", address: "", message: "" };
}

export default function InvitationBuilder({ locale, initialType, initialTemplate }: { locale: Locale; initialType: string; initialTemplate?: string }) {
  const t = copy[locale];
  const type = eventTypes.includes(initialType as (typeof eventTypes)[number]) ? initialType : "wedding";
  const templateId: InvitationTemplateId = isInvitationTemplateId(initialTemplate) ? initialTemplate : "botanical";
  const selectedTemplate = getInvitationTemplate(templateId);
  const [form, setForm] = useState<Invitation>(() => emptyForm(locale, type, templateId));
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
  const router = useRouter();
  const [paidOrderId, setPaidOrderId] = useState("");
  const [paidHref, setPaidHref] = useState("");
  const [askPending, setAskPending] = useState(false);
  const dirty = useRef(false);
  const [unsent, setUnsent] = useState(false);
  const keyboardOpen = useKeyboardViewport();
  const stepArea = useRef<HTMLDivElement>(null);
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
              address: candidate.address.slice(0, 140), message: candidate.message.slice(0, 220) };
          }
        }
      }
    } catch { /* Ignore invalid or unavailable local drafts. */ }
    queueMicrotask(async () => {
      if (cancelled) return;
      if (restored) { setForm(restored); setNotice(t.restored); }
      // Autosave waits for this answer: a paid invitation must not be edited.
      const ref = readServerRef(serverRefKey(storageKey));
      const result = ref ? await loadGuestStatus(ref.id, ref.token) : null;
      if (cancelled) return;
      const server = result === "not_found" ? null : result;
      // No local copy: show the server one.
      if (!restored && server) { setForm({ type, template: templateId, ...server.details }); setNotice(t.restored); }
      const action = builderAction(ref, server?.status ?? null);
      if (action === "ask") { setAskPending(true); return; }
      if (action === "new" && ref && detachInvitation(storageKey, ref)) {
        dirty.current = false;
        setForm(emptyForm(locale, type, templateId)); setNotice("");
        if (server?.status === "published" && server.publicSlug) setPaidHref(publicInvitationPath(server.publicSlug));
        else if (server?.status !== "cancelled") setPaidHref(`/${locale}/order/${ref.id}`);
      }
      setDraftLoaded(true);
    });
    return () => { cancelled = true; };
  }, [locale, storageKey, t.restored, templateId, type]);

  // Price and providers come from the server; without them the free preview link stays available.
  useEffect(() => {
    let cancelled = false;
    void loadCheckoutOffer().then((value) => { if (!cancelled) setOffer(value?.available ? value : null); });
    return () => { cancelled = true; };
  }, []);

  const persist = useCallback(async (value: Invitation) => {
    let storedLocally = true;
    try { window.localStorage.setItem(storageKey, JSON.stringify(value)); } catch { storedLocally = false; }
    const draft: InvitationDraftInput = {
      locale, eventType: value.type as InvitationEventType, templateId: value.template,
      details: { title: value.title, hosts: value.hosts, date: value.date, time: value.time, venue: value.venue, address: value.address, message: value.message },
    };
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

  // Telegram BackButton: close the preview, then walk back through the steps; on step 1 the bridge leaves.
  useEffect(() => {
    if (!previewOpen && stepIndex === 0) return;
    return pushBackHandler(() => {
      if (previewOpen) { setPreviewOpen(false); return; }
      setError(""); setNotice("");
      setStepIndex((current) => Math.max(current - 1, 0));
    });
  }, [previewOpen, stepIndex]);

  // Clients older than 7.7 cannot block the closing swipe: ask while there are edits.
  useEffect(() => {
    if (!unsent) return;
    let undo = confirmClosing(getWebApp());
    const off = onTelegramReady(() => { undo = confirmClosing(getWebApp()); });
    return () => { off(); undo?.(); };
  }, [unsent]);

  useEffect(() => {
    if (error) document.getElementById("guided-error")?.scrollIntoView({ block: "nearest" });
  }, [error]);

  const dateLabel = useMemo(() => dateParts(form.date, locale)?.full ?? "", [form.date, locale]);

  function update<K extends keyof Invitation>(key: K, value: Invitation[K]) {
    dirty.current = true;
    setUnsent(true);
    setForm((current) => ({ ...current, [key]: value }));
    setNotice(""); setError(""); setShareUrl("");
  }
  async function saveDraft() {
    dirty.current = false;
    const outcome = await persist(form);
    if (outcome === "saved") setNotice(t.saved);
  }
  function validateStep() {
    if (steps[stepIndex] === "hosts" && !form.hosts.trim()) { setError(t.required); return false; }
    if (steps[stepIndex] === "date" && !validDate(form.date)) { setError(t.required); return false; }
    setError("");
    return true;
  }
  // Within the same tap: render the new step, then focus its field so the keyboard stays up.
  function showStep(index: number) {
    flushSync(() => { setStepIndex(index); setPreviewOpen(false); });
    if (stepArea.current) stepArea.current.scrollTop = 0;
    stepArea.current?.querySelector<HTMLElement>(".guided-fields input, .guided-fields textarea")?.focus({ preventScroll: true });
  }
  function next() {
    if (!validateStep()) return;
    setNotice("");
    showStep(Math.min(stepIndex + 1, steps.length - 1));
  }
  function previous() {
    setError(""); setNotice("");
    showStep(Math.max(stepIndex - 1, 0));
  }
  function submitStep(event: FormEvent) {
    event.preventDefault();
    if (step !== "review") next();
  }
  function togglePreview() {
    (document.activeElement as HTMLElement | null)?.blur();
    setPreviewOpen((open) => !open);
  }
  function makeShareUrl() {
    if (!form.hosts.trim() || !validDate(form.date)) {
      setStepIndex(!form.hosts.trim() ? 0 : 2); setError(t.required); return;
    }
    try {
      const url = new URL(`/${locale}/invite`, window.location.origin);
      url.searchParams.set("data", JSON.stringify({ ...form, title: form.title.trim() || eventName, hosts: form.hosts.trim()}));
      if (url.toString().length > 5000) { setNotice(t.shareError); return; }
      setShareUrl(url.toString()); setNotice(t.shareReady);
    } catch { setNotice(t.shareError); }
  }
  function toDraft(value: Invitation): InvitationDraftInput {
    return {
      locale, eventType: value.type as InvitationEventType, templateId: value.template,
      details: { title: value.title, hosts: value.hosts, date: value.date, time: value.time, venue: value.venue, address: value.address, message: value.message },
    };
  }
  async function pay(provider: "click" | "payme" | "manual") {
    if (!form.hosts.trim() || !validDate(form.date)) {
      setStepIndex(!form.hosts.trim() ? 0 : 2); setError(t.required); return;
    }
    if (!/^\+?[\d\s()-]{9,20}$/.test(phone.trim())) { setError(t.phoneError); return; }
    setError(""); setNotice(t.paying); setPaying(true); dirty.current = false;
    try { window.localStorage.setItem(storageKey, JSON.stringify(form)); } catch { /* storage blocked */ }
    const result = await startCheckout(serverRefKey(storageKey), toDraft(form), provider, phone.trim());
    if (result.ok) {
      // Handed over to payment: closing loses nothing now.
      flushSync(() => setUnsent(false));
      // A manual transfer is paid on our own order page, in this same window.
      if (result.manual) { router.push(result.payUrl); return; }
      // In Telegram the payment opens in the system browser; the Mini App waits on the order page.
      if (openExternal(result.payUrl)) router.push(`/${locale}/order/${result.invitationId}`);
      return;
    }
    setPaying(false); setNotice("");
    if (result.reason === "paid") { setPaidOrderId(readServerRef(serverRefKey(storageKey))?.id ?? ""); setNotice(t.checkoutPaid); return; }
    if (result.reason === "unavailable") { setOffer(null); setNotice(t.checkoutUnavailable); return; }
    if (result.reason === "incomplete") { setStepIndex(0); setError(t.required); return; }
    setError(result.reason === "phone" ? t.phoneError : t.checkoutOffline);
  }
  function resumePayment() {
    setAskPending(false); setDraftLoaded(true);
    if (form.hosts.trim() && validDate(form.date)) setStepIndex(steps.length - 1);
  }
  function startNew() {
    const ref = readServerRef(serverRefKey(storageKey));
    if (ref && !detachInvitation(storageKey, ref)) { resumePayment(); return; }
    dirty.current = false;
    setForm(emptyForm(locale, type, templateId)); setStepIndex(0);
    setNotice(""); setError(""); setShareUrl(""); setSyncState("idle");
    setAskPending(false); setDraftLoaded(true);
  }
  async function copyLink() {
    if (!shareUrl) return;
    try { await navigator.clipboard.writeText(shareUrl); setUnsent(false); setNotice(t.copied); }
    catch { setNotice(shareUrl); }
  }
  async function nativeShare() {
    if (!shareUrl) return;
    if (!navigator.share) { await copyLink(); return; }
    try { await navigator.share({ title: form.title, text: form.message || t.note, url: shareUrl }); setUnsent(false); }
    catch { /* Keep the copy action available if sharing is cancelled. */ }
  }

  const step = steps[stepIndex];
  const eventName = t.eventNames[eventIndex(type)];
  // Until the host types, the live preview shows the builder's placeholder names.
  const hostsValue = form.hosts || (locale === "ru" ? "Анна и Михаил" : locale === "uz" ? "Aziza va Mirjalol" : "Anna & Michael");
  const titleValue = form.title || eventName;
  const isOptional = step === "time" || step === "venue" || step === "message";
  const stepHeading = { hosts: t.hostsTitle, title: t.titleTitle, date: t.dateTitle, time: t.timeTitle, venue: t.venueTitle, message: t.messageTitle, review: t.reviewTitle }[step];
  const stepHelp = { hosts: t.hostsHelp, title: t.titleHelp, date: t.dateHelp, time: t.timeHelp, venue: t.venueHelp, message: t.messageHelp, review: t.reviewHelp }[step];

  return (
    <main className="guided-builder" data-kbd={keyboardOpen && !previewOpen ? "" : undefined}>
      <header className="guided-header">
        <Link className="brand" href={`/${locale}/templates`}><span className="brand-mark">a.</span><span>astron</span></Link>
        <div className="guided-progress" aria-label={`${t.progress} ${stepIndex + 1} ${t.of} ${steps.length}`}>
          <div className="guided-progress-copy"><span>{t.progress} {stepIndex + 1} {t.of} {steps.length}</span><strong>{Math.round(((stepIndex + 1) / steps.length) * 100)}%</strong></div>
          <div className="guided-progress-track"><span style={{ width: `${((stepIndex + 1) / steps.length) * 100}%` }} /></div>
        </div>
        <Link className="guided-exit" href={`/${locale}/templates`}>← {t.back}</Link>
        <button type="button" className="guided-preview-chip" aria-label={previewOpen ? t.hidePreview : t.showPreview} aria-pressed={previewOpen} onClick={togglePreview}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></svg>
          {previewOpen ? chipCopy[locale].hide : chipCopy[locale].show}
        </button>
      </header>
      <div className={`guided-layout ${previewOpen ? "is-preview-open" : ""}`}>
        <section className="guided-form-panel" aria-labelledby="guided-step-title">
          <form className="guided-step-form" noValidate onSubmit={submitStep}>
          <div className="guided-step-area" ref={stepArea}>
          <div className="guided-step-meta"><span>{t.eyebrow}</span><span>0{stepIndex + 1} / 0{steps.length}</span></div>
          {paidHref && <p className="guided-notice" role="status"><Link className="guided-order-link" href={paidHref}>{t.openPaid} →</Link></p>}
          {askPending && <div className="guided-pending" role="status">
            <p className="guided-notice">{t.pending}</p>
            <div className="guided-footer-actions"><button type="button" className="guided-next btn-sheen" onClick={resumePayment}>{t.resumePayment}</button><button type="button" className="guided-back" onClick={startNew}>{t.startNew}</button></div>
          </div>}
          <div className="guided-step-copy" key={step}><h1 id="guided-step-title">{stepHeading}</h1><p>{stepHelp}</p></div>
          {step === "hosts" && <div className="guided-fields"><label htmlFor="invitation-hosts">{t.hostsLabel}<span className="guided-required">*</span></label><input id="invitation-hosts" enterKeyHint="next" autoFocus value={form.hosts} onChange={(e) => update("hosts", e.target.value)} placeholder={t.hostsPlaceholder} maxLength={70} aria-invalid={Boolean(error)} aria-describedby={error ? "guided-error" : undefined} /></div>}
          {step === "title" && <div className="guided-fields"><label htmlFor="invitation-title">{t.titleLabel}</label><input id="invitation-title" enterKeyHint="next" autoFocus value={form.title} onChange={(e) => update("title", e.target.value)} placeholder={eventName} maxLength={90} /></div>}
          {step === "date" && <div className="guided-fields"><label htmlFor="invitation-date">{t.dateLabel}<span className="guided-required">*</span></label><input id="invitation-date" enterKeyHint="next" autoFocus type="date" value={form.date} onChange={(e) => update("date", e.target.value)} aria-invalid={Boolean(error)} aria-describedby={error ? "guided-error" : undefined} /></div>}
          {step === "time" && <div className="guided-fields"><label htmlFor="invitation-time">{t.timeLabel}</label><input id="invitation-time" enterKeyHint="next" autoFocus type="time" value={form.time} onChange={(e) => update("time", e.target.value)} /></div>}
          {step === "venue" && <div className="guided-fields guided-related-fields"><label htmlFor="invitation-venue">{t.venueLabel}</label><input id="invitation-venue" enterKeyHint="next" autoFocus value={form.venue} onChange={(e) => update("venue", e.target.value)} placeholder={t.venuePlaceholder} maxLength={80} /><label htmlFor="invitation-address">{t.addressLabel}</label><input id="invitation-address" enterKeyHint="next" value={form.address} onChange={(e) => update("address", e.target.value)} placeholder={t.addressPlaceholder} maxLength={140} /></div>}
          {step === "message" && <div className="guided-fields"><label htmlFor="invitation-message">{t.messageLabel} <span className="guided-optional">· {t.optional}</span></label><textarea id="invitation-message" autoFocus value={form.message} onChange={(e) => update("message", e.target.value)} placeholder={t.messagePlaceholder} maxLength={220} rows={3} /></div>}
          {step === "review" && <div className="guided-review-card">
            <div><span>{selectedTemplate.name[locale]}</span><strong>{form.hosts}</strong></div>
            <dl><div><dt>{t.dateLabel}</dt><dd>{dateLabel || "—"}</dd></div><div><dt>{t.timeLabel}</dt><dd>{form.time || "—"}</dd></div><div><dt>{t.venueLabel}</dt><dd>{form.venue || "—"}</dd></div></dl>
            {offer && offer !== "loading" && offer.priceMinor !== null && <div className="guided-checkout">
              <div className="guided-price"><span>{t.priceLabel}</span><strong>{formatSum(offer.priceMinor, locale)}</strong></div>
              <label htmlFor="checkout-phone">{t.phoneLabel}<span className="guided-required">*</span></label>
              <input id="checkout-phone" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => { setPhone(e.target.value); setError(""); }} placeholder={t.phonePlaceholder} maxLength={20} aria-invalid={error === t.phoneError} aria-describedby="checkout-help" />
              <p id="checkout-help" className="guided-checkout-help">{t.payHelp}</p>
              <p className="guided-pay-caption" id="checkout-pay-caption">{t.payWith}</p>
              <div className="guided-pay-buttons" role="group" aria-labelledby="checkout-pay-caption">{offer.providers.map((provider) => <button key={provider} type="button" className={`guided-pay guided-pay-${provider} btn-sheen`} disabled={paying} onClick={() => void pay(provider)}>{provider === "click" ? "Click" : provider === "payme" ? "Payme" : t.payByCard} <span aria-hidden="true">→</span></button>)}</div>
              {paidOrderId && <Link className="guided-order-link" href={`/${locale}/order/${paidOrderId}`}>{t.viewOrder} →</Link>}
            </div>}
            {shareUrl && <p className="guided-success" role="status">{notice}</p>}
            {shareUrl && <div className="guided-share-url"><input readOnly aria-label={t.copy} value={shareUrl} onFocus={(e) => e.currentTarget.select()} /><button type="button" onClick={() => void copyLink()}>{t.copy}</button></div>}
          </div>}
          {error && <p className="guided-error" id="guided-error" role="alert">{error}</p>}
          {notice && !shareUrl && <p className="guided-notice" role="status">{notice}</p>}
          {(syncState === "offline" || syncState === "lost" || syncState === "locked") && <p className="guided-notice" role="status">{syncState === "offline" ? t.syncOffline : syncState === "lost" ? t.syncFailed : t.syncLocked}</p>}
          </div>
          <div className="guided-step-footer">
            <div className="guided-footer-left"><button type="button" className="guided-save" onClick={() => void saveDraft()}>{t.save}</button>{draftLoaded && <span className="guided-local-note">{syncState === "saving" ? t.syncSaving : syncState === "saved" ? t.syncSaved : syncState === "offline" ? t.syncOffline : syncState === "lost" ? t.syncFailed : syncState === "locked" ? t.syncLocked : t.local}</span>}</div>
            <div className="guided-footer-actions">
              {stepIndex > 0 && <button type="button" className="guided-back" onPointerDown={keepFocus} onClick={previous}>← {t.previous}</button>}
              {isOptional && <button type="button" className="guided-skip" onPointerDown={keepFocus} onClick={next}>{t.skip}</button>}
              {step !== "review" ? <button key="next" type="submit" className="guided-next btn-sheen" onPointerDown={keepFocus}>{t.next} <span>→</span></button>
                : offer !== null ? null
                : !shareUrl ? <button type="button" className="guided-next btn-sheen" onClick={makeShareUrl}>{t.share} <span>↗</span></button>
                : <button type="button" className="guided-next btn-sheen" onClick={() => void nativeShare()}>{locale === "ru" ? "Поделиться" : locale === "uz" ? "Ulashish" : "Share"} <span>↗</span></button>}
            </div>
          </div>
          {step === "review" && shareUrl && <button type="button" className="guided-copy-secondary" onClick={() => void copyLink()}>{t.copy}</button>}
          </form>
        </section>
        <aside className="guided-preview-panel" aria-label={t.preview}>
          <div className="guided-preview-heading"><span>{t.preview}</span><span>✦ ASTRON</span></div>
          <div className="guided-preview-stage">
            {/* The invitation exactly as guests see it (without the envelope), scrolling inside the frame. */}
            <div className="tpl-phone guided-preview-scroll" role="region" aria-label={t.previewTitle} tabIndex={0}>
              <TemplatePage template={selectedTemplate} locale={locale} eventType={type as InvitationEventType} mode="page" embedded still
                details={{ hosts: hostsValue, title: titleValue, date: form.date, time: form.time, venue: form.venue, address: form.address, message: form.message }} />
            </div>
          </div>
          <p className="guided-preview-caption">{t.previewTitle}</p>
        </aside>
      </div>
    </main>
  );
}
