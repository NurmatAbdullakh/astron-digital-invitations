"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type FormEvent, type KeyboardEvent, type PointerEvent } from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import TemplatePage from "@/components/invitations/TemplatePage";
import { getInvitationTemplate, isInvitationTemplateId, type InvitationTemplateId } from "@/lib/invitations/templates";
import { dateParts } from "@/lib/invitations/content";
import { useKeyboardViewport } from "@/components/mobile/useKeyboardViewport";
import { confirmClosing, getWebApp, onTelegramReady, pushBackHandler } from "@/lib/telegram/webapp";
import { invitationEventTypes, isSubtypeOf, needsVenue, parseAge, type InvitationDraftInput, type InvitationEventType } from "@/lib/invitations/draft";
import { newYearDate, newYearKindNames, occasionKey, occasionName, occasions, weddingSides } from "@/lib/invitations/occasions";
import { ageSuggestions, dateSuggestions, followingTitle, hostsExample, hostsQuestion, isBadAge, messageSuggestions, timeSuggestions, titleSuggestions } from "@/lib/invitations/suggestions";
import { readRecentVenues, rememberVenue, type RecentVenue } from "@/lib/invitations/recent-venues";
import { formatSum, builderAction, detachInvitation, loadCheckoutOffer, loadGuestStatus, readServerRef, serverRefKey, startCheckout, syncDraft, type CheckoutOffer, type SyncOutcome } from "@/lib/invitations/draft-sync";
import { publicInvitationPath } from "@/lib/invitations/share-url";
import { sampleDetails, visibleDetails } from "@/lib/invitations/invitation-copy";

type Locale = "uz" | "ru" | "en";
type StepKey = "hosts" | "age" | "date" | "time" | "venue" | "message" | "review";
type Invitation = { type: string; template: InvitationTemplateId; title: string; hosts: string; date: string; time: string; venue: string; address: string; message: string; subtype: string; age: string };
const chipCopy = { uz: { show: "Ko‘rish", hide: "Tahrirlash" }, ru: { show: "Обзор", hide: "Изменить" }, en: { show: "Preview", hide: "Edit" } } as const;
// Tapping a footer button must not blur the field first: the layout would move under the finger.
const keepFocus = (event: PointerEvent) => event.preventDefault();
// One question per screen. A greeting has no day or place; only birthdays ask the age.
const stepsFor = (type: string): StepKey[] => type === "newyear" ? ["hosts", "message", "review"] : [
  "hosts", ...(type === "birthday" ? ["age" as const] : []), "date", "time", "venue", "message", "review",
];
/** Everything the review step can switch to; a wedding is chosen with its side. */
const choices = occasions.flatMap((item) => (item.type === "wedding" ? weddingSides : [item]));
/** A ready answer. It must not steal focus: the keyboard would close under the finger. */
function Chip({ label, chosen, onPick, wide, disabled = false }: { label: string; chosen: boolean; onPick: () => void; wide?: boolean; disabled?: boolean }) {
  return <button type="button" className={`guided-chip${wide ? " is-wide" : ""}`} aria-pressed={chosen} disabled={disabled} onPointerDown={keepFocus} onClick={onPick}>{label}</button>;
}
const toType = (value: string): InvitationEventType => invitationEventTypes.find((type) => type === value) ?? "wedding";
/** The details as they are sent: an empty or unfinished answer is left out. */
const detailsOf = (value: Invitation) => ({
  ...visibleDetails(toType(value.type), { title: value.title, hosts: value.hosts, date: value.date, time: value.time, venue: value.venue, address: value.address, message: value.message }),
  // Stored so the greeting counts as complete; no template shows it.
  ...(value.type === "newyear" ? { date: newYearDate(localToday()) } : {}),
  ...(isSubtypeOf(toType(value.type), value.subtype) ? { subtype: value.subtype } : {}),
  ...(value.type === "birthday" && parseAge(value.age) !== null ? { age: value.age } : {}),
});
/** The guest's own calendar day. */
const localToday = () => new Date().toLocaleDateString("sv-SE");

const copy = {
  uz: {
    priceLabel: "Narxi", payByCard: "Kartaga o‘tkazma orqali to‘lash", eventTypeLabel: "Tadbir turi", paying: "To‘lov bosqichi ochilmoqda…", checkoutOffline: "To‘lovni boshlab bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.", checkoutPaid: "Bu taklifnoma allaqachon to‘langan.", checkoutUnavailable: "To‘lov hozircha mavjud emas.", viewOrder: "Buyurtmani ko‘rish",
    openPaid: "Bu taklifnoma allaqachon to‘langan — uni ochish", pending: "Bu taklifnoma to‘lovni kutmoqda.", resumePayment: "To‘lovni davom ettirish", startNew: "Yangisini yaratish",
    back: "Shablonlarga qaytish", eyebrow: "ASTRON STUDIO", progress: "QADAM", of: "/", next: "Davom etish", previous: "Ortga",
    save: "Qoralamani saqlash", saved: "Qoralama saqlandi", restored: "Qoralama tiklandi", local: "Qoralama avtomatik saqlanadi.",
    syncSaving: "Saqlanmoqda…", syncSaved: "Qoralama saqlandi", syncOffline: "Server bilan aloqa yo‘q — qoralama shu qurilmada saqlandi", syncLocked: "Bu taklifnomani endi tahrirlab bo‘lmaydi", syncFailed: "Qoralamani saqlab bo‘lmadi. Sahifani yopmang va qayta urinib ko‘ring.",
    preview: "Jonli ko‘rinish", showPreview: "Taklifnomani ko‘rish", hidePreview: "Tahrirga qaytish",
    required: "Iltimos, bu maydonni to‘ldiring.", hostsLabel: "Ism",
    titleLabel: "Taklifnoma sarlavhasi",
    dateTitle: "Qaysi kuni uchrashamiz?", dateLabel: "Tadbir sanasi",
    timeTitle: "Soat nechada?", timeLabel: "Boshlanish vaqti",
    venueTitle: "Qayerda uchrashamiz?", venueLabel: "Joy nomi", venuePlaceholder: "Masalan: Versal Palace", addressLabel: "Manzil", addressPlaceholder: "Toshkent shahri, Amir Temur ko‘chasi",
    messageTitle: "Mehmonlarga tilak qoldiramizmi?", messageLabel: "Shaxsiy xabar", messagePlaceholder: "Quvonchimizga sherik bo‘ling!", optional: "Ixtiyoriy", skip: "O‘tkazib yuborish",
    reviewTitle: "Taklifnomangiz tayyor ko‘rinadi", 
    share: "Havolani yaratish", copy: "Havolani nusxalash", copied: "Havola nusxalandi", shareReady: "Taklifnoma havolasi tayyor.", shareError: "Havolani yaratib bo‘lmadi. Matnni qisqartirib ko‘ring.",
    note: "Sizni quvonchli kunimizda kutamiz",
    ageTitle: "Necha yoshga to‘ladi?", ageLabel: "Yoshi", ageError: "1 dan 120 gacha son kiriting.", recentLabel: "Avval ishlatilgan", readyLabel: "Tayyor matnlar",
    previewTitle: "Taklifnoma ko‘rinishi", edit: "O‘zgartirish", finish: "Tayyor!", finishHelp: "Havolani yaqinlaringizga yuboring. Ushbu MVP havolasi taklifnoma ma’lumotlarini URL ichida saqlaydi.",
  },
  ru: {
    priceLabel: "Стоимость", payByCard: "Оплатить переводом на карту", eventTypeLabel: "Тип события", paying: "Открываем страницу оплаты…", checkoutOffline: "Не удалось начать оплату. Проверьте интернет и попробуйте ещё раз.", checkoutPaid: "Это приглашение уже оплачено.", checkoutUnavailable: "Оплата пока недоступна.", viewOrder: "Открыть заказ",
    openPaid: "Это приглашение уже оплачено — открыть его", pending: "Это приглашение ожидает оплаты.", resumePayment: "Продолжить оплату", startNew: "Создать новое",
    back: "Вернуться к шаблонам", eyebrow: "ASTRON STUDIO", progress: "ШАГ", of: "ИЗ", next: "Продолжить", previous: "Назад",
    save: "Сохранить черновик", saved: "Черновик сохранён", restored: "Черновик восстановлен", local: "Черновик сохраняется автоматически.",
    syncSaving: "Сохраняем…", syncSaved: "Черновик сохранён", syncOffline: "Нет связи с сервером — черновик сохранён на этом устройстве", syncLocked: "Это приглашение больше нельзя редактировать", syncFailed: "Не удалось сохранить черновик. Не закрывайте страницу и попробуйте ещё раз.",
    preview: "Предпросмотр", showPreview: "Посмотреть приглашение", hidePreview: "Вернуться к редактированию",
    required: "Пожалуйста, заполните это поле.", hostsLabel: "Имя",
    titleLabel: "Заголовок приглашения",
    dateTitle: "Когда встречаемся?", dateLabel: "Дата события",
    timeTitle: "Во сколько начало?", timeLabel: "Время начала",
    venueTitle: "Где встретимся?", venueLabel: "Название места", venuePlaceholder: "Например: Villa Garden", addressLabel: "Адрес", addressPlaceholder: "Ташкент, улица Амира Темура",
    messageTitle: "Оставим пожелание гостям?", messageLabel: "Личное сообщение", messagePlaceholder: "Будем рады разделить этот день с вами!", optional: "Необязательно", skip: "Пропустить",
    reviewTitle: "Так будет выглядеть ваше приглашение", 
    share: "Создать ссылку", copy: "Скопировать ссылку", copied: "Ссылка скопирована", shareReady: "Ссылка на приглашение готова.", shareError: "Не удалось создать ссылку. Попробуйте сократить текст.",
    note: "Будем рады разделить этот день с вами",
    ageTitle: "Сколько лет исполняется?", ageLabel: "Возраст", ageError: "Введите число от 1 до 120.", recentLabel: "Недавние места", readyLabel: "Готовые тексты",
    previewTitle: "Предпросмотр приглашения", edit: "Изменить", finish: "Готово!", finishHelp: "Отправьте ссылку близким. В этой версии данные приглашения хранятся прямо в ссылке.",
  },
  en: {
    priceLabel: "Price", payByCard: "Pay by card transfer", eventTypeLabel: "Event type", paying: "Opening the payment page…", checkoutOffline: "Could not start the payment. Check your connection and try again.", checkoutPaid: "This invitation is already paid.", checkoutUnavailable: "Payment is not available yet.", viewOrder: "View order",
    openPaid: "This invitation is already paid — open it", pending: "This invitation is awaiting payment.", resumePayment: "Continue payment", startNew: "Create a new one",
    back: "Back to templates", eyebrow: "ASTRON STUDIO", progress: "STEP", of: "OF", next: "Continue", previous: "Back",
    save: "Save draft", saved: "Draft saved", restored: "Draft restored", local: "Your draft saves automatically.",
    syncSaving: "Saving…", syncSaved: "Draft saved", syncOffline: "Server unavailable — draft kept on this device", syncLocked: "This invitation can no longer be edited", syncFailed: "Could not save this draft. Keep this page open and try again.",
    preview: "Live preview", showPreview: "View invitation", hidePreview: "Back to editing",
    required: "Please complete this field.", hostsLabel: "Name",
    titleLabel: "Invitation headline",
    dateTitle: "When is the celebration?", dateLabel: "Event date",
    timeTitle: "What time does it start?", timeLabel: "Start time",
    venueTitle: "Where will we meet?", venueLabel: "Venue name", venuePlaceholder: "For example: Villa Garden", addressLabel: "Address", addressPlaceholder: "City, street and building",
    messageTitle: "A note for your guests?", messageLabel: "Personal message", messagePlaceholder: "We would love to celebrate with you!", optional: "Optional", skip: "Skip this step",
    reviewTitle: "Your invitation is coming together", 
    share: "Create share link", copy: "Copy invitation link", copied: "Link copied", shareReady: "Your invitation link is ready.", shareError: "Could not create the link. Try shortening the text.",
    note: "We would love to celebrate with you",
    ageTitle: "How old are they turning?", ageLabel: "Age", ageError: "Enter a number from 1 to 120.", recentLabel: "Used before", readyLabel: "Ready-made texts",
    previewTitle: "Invitation preview", edit: "Edit", finish: "All ready!", finishHelp: "Send the link to your guests. In this MVP, invitation details are stored in the link itself.",
  }
} as const;

function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function emptyForm(locale: Locale, type: string, template: InvitationTemplateId, subtype: string): Invitation {
  const title = titleSuggestions({ type: toType(type), subtype }, locale)[0]!;
  return { type, template, title, hosts: "", date: "", time: "", venue: "", address: "", message: "", subtype, age: "" };
}

// Each side of a wedding is its own invitation: making one must not overwrite another.
const draftKey = (locale: Locale, type: string, template: string, subtype: string) =>
  `astron:invitation-draft:v2:${locale}:${type}:${template}${type === "wedding" && subtype && subtype !== "guests" ? `:${subtype}` : ""}`;

/** A greeting is never called an invitation. */
const greetingCopy = {
  uz: { eventTypeLabel: "Tadbir turi", messageTitle: "Tabrik matni?", messageLabel: "Tabrik matni", messagePlaceholder: "Yangi yilingiz muborak!", note: "Yangi yilingiz muborak!", checkoutPaid: "Bu tabrik allaqachon to‘langan.", openPaid: "Bu tabrik allaqachon to‘langan — uni ochish", pending: "Bu tabrik to‘lovni kutmoqda.", syncLocked: "Bu tabrikni endi tahrirlab bo‘lmaydi", copy: "Havolani nusxalash", shareReady: "Tabrik havolasi tayyor.", reviewTitle: "Tabrigingiz tayyor", titleLabel: "Tabrik sarlavhasi", previewTitle: "Tabrik ko‘rinishi", showPreview: "Tabrikni ko‘rish" },
  ru: { eventTypeLabel: "Тип события", messageTitle: "Текст поздравления?", messageLabel: "Текст поздравления", messagePlaceholder: "С Новым годом!", note: "С Новым годом!", checkoutPaid: "Это поздравление уже оплачено.", openPaid: "Это поздравление уже оплачено — открыть его", pending: "Это поздравление ожидает оплаты.", syncLocked: "Это поздравление больше нельзя редактировать", copy: "Скопировать ссылку", shareReady: "Ссылка на поздравление готова.", reviewTitle: "Поздравление готово", titleLabel: "Заголовок поздравления", previewTitle: "Предпросмотр поздравления", showPreview: "Посмотреть поздравление" },
  en: { eventTypeLabel: "Event type", messageTitle: "Your greeting?", messageLabel: "Greeting text", messagePlaceholder: "Happy New Year!", note: "Happy New Year!", checkoutPaid: "This greeting is already paid.", openPaid: "This greeting is already paid — open it", pending: "This greeting is awaiting payment.", syncLocked: "This greeting can no longer be edited", copy: "Copy greeting link", shareReady: "Your greeting link is ready.", reviewTitle: "Your greeting is ready", titleLabel: "Greeting headline", previewTitle: "Greeting preview", showPreview: "View greeting" },
} as const;

const NARROW = "(max-width:900px)";
const watchNarrow = (onChange: () => void) => {
  const query = window.matchMedia(NARROW);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};
const reviewCopy = {
  uz: { edit: "O‘zgartirish", close: "Yopish", venueError: "Joy nomini yozing — mehmonlar qayerga kelishini bilsin." },
  ru: { edit: "Изменить", close: "Свернуть", venueError: "Укажите место, чтобы гости знали, куда прийти." },
  en: { edit: "Edit", close: "Close", venueError: "Add the venue so guests know where to come." },
} as const;

export default function InvitationBuilder({ locale, initialType, initialSubtype, initialTemplate, newYear = true }: { locale: Locale; initialType: string; initialSubtype?: string; initialTemplate?: string; newYear?: boolean }) {
  // On a phone the review step carries the preview itself; wider screens have it alongside.
  const narrow = useSyncExternalStore(watchNarrow, () => window.matchMedia(NARROW).matches, () => false);
  const [editing, setEditing] = useState(false);
  // A field opened from the review step leads straight back to it.
  const fromReview = useRef(false);
  // The guest may change the event on the review step, so it is state, not the URL value.
  const [type, setType] = useState<string>(() => toType(initialType));
  const urlSubtype = isSubtypeOf(toType(initialType), initialSubtype) ? initialSubtype : initialType === "wedding" ? "guests" : "";
  const [side, setSide] = useState(urlSubtype);
  const t = type === "newyear" ? { ...copy[locale], ...greetingCopy[locale] } : copy[locale];
  const templateId: InvitationTemplateId = isInvitationTemplateId(initialTemplate) ? initialTemplate : "botanical";
  const selectedTemplate = getInvitationTemplate(templateId);
  const [form, setForm] = useState<Invitation>(() => emptyForm(locale, type, templateId, urlSubtype));
  const [stepIndex, setStepIndex] = useState(0);
  const steps = stepsFor(type);
  const [today, setToday] = useState("");
  const [recent, setRecent] = useState<RecentVenue[]>([]);
  const [notice, setNotice] = useState("");
  const [shareUrl, setShareUrl] = useState("");
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [error, setError] = useState("");
  const [syncState, setSyncState] = useState<"idle" | "saving" | SyncOutcome>("idle");
  const [offer, setOffer] = useState<CheckoutOffer | "loading" | null>("loading");
  const [paying, setPaying] = useState(false);
  const router = useRouter();
  const [paidOrderId, setPaidOrderId] = useState("");
  const [paidHref, setPaidHref] = useState("");
  const [askPending, setAskPending] = useState(false);
  const dirty = useRef(false);
  const [unsent, setUnsent] = useState(false);
  const keyboardOpen = useKeyboardViewport();
  const stepArea = useRef<HTMLDivElement>(null);
  const storageKey = draftKey(locale, type, templateId, side);
  // Set when the open draft has just moved to this key: it is already on screen, nothing to load.
  const movedKey = useRef("");

  // Both are the device's own facts, unknown while the page is rendered on the server.
  useEffect(() => { queueMicrotask(() => { setToday(localToday()); setRecent(readRecentVenues()); }); }, []);

  useEffect(() => {
    if (movedKey.current === storageKey) return;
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
              // The occasion in the link wins over the one the copy was started with.
              subtype: (type === "wedding" ? side : urlSubtype) || (typeof candidate.subtype === "string" && isSubtypeOf(toType(type), candidate.subtype) ? candidate.subtype : ""),
              age: typeof candidate.age === "string" ? candidate.age.slice(0, 3) : "" };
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
      if (!restored && server) { setForm({ type, template: templateId, ...server.details, subtype: (type === "wedding" ? side : urlSubtype) || (server.details.subtype ?? ""), age: server.details.age ?? "" }); setNotice(t.restored); }
      const action = builderAction(ref, server?.status ?? null);
      if (action === "ask") { setAskPending(true); return; }
      if (action === "new" && ref && detachInvitation(storageKey, ref)) {
        dirty.current = false;
        setForm(emptyForm(locale, type, templateId, side)); setNotice("");
        if (server?.status === "published" && server.publicSlug) setPaidHref(publicInvitationPath(server.publicSlug));
        else if (server?.status !== "cancelled") setPaidHref(`/${locale}/order/${ref.id}`);
      }
      setDraftLoaded(true);
    });
    return () => { cancelled = true; };
  }, [locale, storageKey, t.restored, templateId, type, urlSubtype, side]);

  // Price and providers come from the server; without them the free preview link stays available.
  useEffect(() => {
    let cancelled = false;
    void loadCheckoutOffer().then((value) => { if (!cancelled) setOffer(value?.available && value.providers.includes("manual") ? value : null); });
    return () => { cancelled = true; };
  }, []);

  const persist = useCallback(async (value: Invitation) => {
    let storedLocally = true;
    try { window.localStorage.setItem(storageKey, JSON.stringify(value)); } catch { storedLocally = false; }
    const draft: InvitationDraftInput = {
      locale, eventType: value.type as InvitationEventType, templateId: value.template,
      details: detailsOf(value),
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


  const context = (value: Invitation) => ({ type: toType(value.type), subtype: value.subtype, age: value.age, hosts: value.hosts.trim() });
  function update<K extends keyof Invitation>(key: K, value: Invitation[K]) {
    dirty.current = true;
    setUnsent(true);
    setForm((current) => {
      const next = { ...current, [key]: value };
      return key === "hosts" || key === "age" || key === "subtype"
        ? { ...next, title: followingTitle(current.title, context(current), context(next), locale) } : next;
    });
    setNotice(""); setError(""); setShareUrl("");
  }
  /** Moves the open draft to the other event's slot, so no names are typed twice. */
  function changeType(choice: string) {
    const [nextType = "wedding", choiceSubtype = ""] = choice.split(":");
    // New Year's subtype is a step of its own, not part of the choice here.
    const subtype = choiceSubtype || (nextType === form.type ? form.subtype : "");
    // A greeting's stored date must not become the date of a party.
    const next = { ...form, type: nextType, subtype, date: form.type === "newyear" && nextType !== "newyear" ? "" : form.date };
    const value = { ...next, title: followingTitle(form.title, context(form), context(next), locale) };
    const key = draftKey(locale, nextType, templateId, subtype);
    if (key === storageKey) {
      dirty.current = true; setUnsent(true); setForm(value); setNotice(""); setError(""); setShareUrl("");
      replaceAddress(nextType, subtype);
      return;
    }
    const occupied = readServerRef(serverRefKey(key));
    // Another invitation already kept there stays in "My invitations".
    if (occupied && !detachInvitation(key, occupied)) return;
    try {
      const ref = window.localStorage.getItem(serverRefKey(storageKey));
      window.localStorage.setItem(key, JSON.stringify(value));
      if (ref) window.localStorage.setItem(serverRefKey(key), ref);
      else window.localStorage.removeItem(serverRefKey(key));
      window.localStorage.removeItem(serverRefKey(storageKey));
      window.localStorage.removeItem(storageKey);
    } catch { /* storage blocked: the form on screen is the draft */ }
    movedKey.current = key;
    dirty.current = true;
    setUnsent(true); setNotice(""); setError(""); setShareUrl(""); setPaidHref("");
    setType(nextType);
    setSide(subtype);
    setForm(value);
    // The list of steps differs by event: stay on the review step.
    setStepIndex(stepsFor(nextType).length - 1);
    replaceAddress(nextType, subtype);
  }
  function replaceAddress(nextType: string, subtype: string) {
    const url = new URL(window.location.href);
    url.searchParams.set("type", nextType);
    if (subtype) url.searchParams.set("subtype", subtype);
    else url.searchParams.delete("subtype");
    window.history.replaceState(null, "", url);
  }
  async function saveDraft() {
    dirty.current = false;
    const outcome = await persist(form);
    if (outcome === "saved") setNotice(t.saved);
  }
  /** A greeting has no date step: detailsOf supplies the date. */
  const hasDate = () => type === "newyear" || validDate(form.date);
  const venueMissing = () => needsVenue(type) && !form.venue.trim();
  /** The first step still lacking a required answer, or -1. */
  const missingStep = () => !form.hosts.trim() ? 0 : !hasDate() ? steps.indexOf("date") : venueMissing() ? steps.indexOf("venue") : -1;
  function showMissing(index: number) {
    fromReview.current = false;
    setStepIndex(index); setError(steps[index] === "venue" ? reviewCopy[locale].venueError : t.required);
  }
  function validateStep() {
    if (steps[stepIndex] === "hosts" && !form.hosts.trim()) { setError(t.required); return false; }
    if (steps[stepIndex] === "date" && !validDate(form.date)) { setError(t.required); return false; }
    if (steps[stepIndex] === "venue" && venueMissing()) { setError(reviewCopy[locale].venueError); return false; }
    if (steps[stepIndex] === "age" && isBadAge(form.age)) { setError(t.ageError); return false; }
    setError("");
    return true;
  }
  // Within the same tap: render the new step, then focus its field so the keyboard stays up.
  function showStep(index: number) {
    if (steps[index] === "review") fromReview.current = false;
    flushSync(() => { setStepIndex(index); setPreviewOpen(false); setEditing(false); });
    if (stepArea.current) stepArea.current.scrollTop = 0;
    // Focused inside the tap, so the keyboard is open without another one (iOS only allows it here).
    // Not on the review step (that is for reading), and not on date/time: focusing those opens a picker.
    const field = steps[index] === "review" ? null : stepArea.current?.querySelector<HTMLElement>('.guided-fields :is(input:not([type="date"],[type="time"]), textarea)');
    if (field) field.focus({ preventScroll: true });
    else (document.activeElement as HTMLElement | null)?.blur();
  }
  const following = () => fromReview.current ? steps.length - 1 : Math.min(stepIndex + 1, steps.length - 1);
  function editStep(index: number) {
    fromReview.current = true;
    showStep(index);
  }
  function next() {
    if (!validateStep()) return;
    if (step === "venue") { rememberVenue(form.venue, form.address); setRecent(readRecentVenues()); }
    setNotice("");
    showStep(following());
  }
  /** A chip that answers the whole step: no second tap on "Next". */
  function pickAndGo(pick: () => void) {
    pick();
    showStep(following());
  }
  /** Enter on the keyboard means "Next"; Shift+Enter still breaks the line. */
  function submitOnEnter(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    next();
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
    const missing = missingStep();
    if (missing >= 0) { showMissing(missing); return; }
    try {
      const url = new URL(`/${locale}/invite`, window.location.origin);
      url.searchParams.set("data", JSON.stringify({ type, template: templateId, ...detailsOf(form), title: form.title.trim() || titleSuggestions(context(form), locale)[0], hosts: form.hosts.trim() }));
      if (url.toString().length > 5000) { setNotice(t.shareError); return; }
      setShareUrl(url.toString()); setNotice(t.shareReady);
    } catch { setNotice(t.shareError); }
  }
  function toDraft(value: Invitation): InvitationDraftInput {
    return {
      locale, eventType: value.type as InvitationEventType, templateId: value.template,
      details: detailsOf(value),
    };
  }
  async function pay() {
    const missing = missingStep();
    if (missing >= 0) { showMissing(missing); return; }
    setError(""); setNotice(t.paying); setPaying(true); dirty.current = false;
    try { window.localStorage.setItem(storageKey, JSON.stringify(form)); } catch { /* storage blocked */ }
    const result = await startCheckout(serverRefKey(storageKey), toDraft(form), "manual");
    if (result.ok) {
      // Handed over to payment: closing loses nothing now. The transfer is paid on our own order page.
      flushSync(() => setUnsent(false));
      router.push(result.payUrl);
      return;
    }
    setPaying(false); setNotice("");
    if (result.reason === "paid") { setPaidOrderId(readServerRef(serverRefKey(storageKey))?.id ?? ""); setNotice(t.checkoutPaid); return; }
    if (result.reason === "unavailable") { setOffer(null); setNotice(t.checkoutUnavailable); return; }
    if (result.reason === "incomplete") { setStepIndex(0); setError(t.required); return; }
    setError(t.checkoutOffline);
  }
  function resumePayment() {
    setAskPending(false); setDraftLoaded(true);
    if (missingStep() < 0) setStepIndex(steps.length - 1);
  }
  function startNew() {
    const ref = readServerRef(serverRefKey(storageKey));
    if (ref && !detachInvitation(storageKey, ref)) { resumePayment(); return; }
    dirty.current = false;
    setForm(emptyForm(locale, type, templateId, form.subtype)); setStepIndex(0);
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

  const step = steps[stepIndex] ?? "review";
  const answers = context(form);
  // Until the host types, the live preview shows sample names for this event type.
  const hostsValue = form.hosts || sampleDetails(toType(type), locale, form.subtype).hosts;
  const titleValue = form.title || titleSuggestions(answers, locale)[0]!;
  const isOptional = step === "age" || step === "time" || (step === "venue" && !needsVenue(type)) || step === "message";
  const readyMessages = messageSuggestions(answers, locale);
  // A ready text never replaces what the guest wrote.
  const typedMessage = Boolean(form.message) && !readyMessages.includes(form.message);
  const price = offer && offer !== "loading" && offer.priceMinor !== null ? formatSum(offer.priceMinor, locale) : "";
  const inlinePreview = step === "review" && narrow;
  const preview = (
    <TemplatePage template={selectedTemplate} locale={locale} eventType={toType(type)} mode="page" embedded still
      details={{ ...detailsOf(form), hosts: hostsValue, title: titleValue }} />
  );
  const stepNames: Partial<Record<StepKey, string>> = { hosts: t.hostsLabel, age: t.ageLabel, date: t.dateLabel, time: t.timeLabel, venue: t.venueLabel, message: t.messageLabel };
  const current = occasionKey({ type: toType(type), subtype: type === "wedding" ? form.subtype || "guests" : undefined });
  const stepHeading = { hosts: hostsQuestion(answers, locale), age: t.ageTitle, date: t.dateTitle, time: t.timeTitle, venue: t.venueTitle, message: t.messageTitle, review: t.reviewTitle }[step];

  return (
    <main className={`guided-builder${step === "review" ? " is-review" : ""}`} data-kbd={keyboardOpen && !previewOpen ? "" : undefined}>
      <header className="guided-header">
        <Link className="brand" href={`/${locale}/templates`}><span className="brand-mark">a.</span><span>astron</span></Link>
        <div className="guided-progress" aria-label={`${t.progress} ${stepIndex + 1} ${t.of} ${steps.length}`}>
          <div className="guided-progress-copy"><span>{t.progress} {stepIndex + 1} {t.of} {steps.length}</span><strong>{Math.round(((stepIndex + 1) / steps.length) * 100)}%</strong></div>
          <div className="guided-progress-track"><span style={{ width: `${((stepIndex + 1) / steps.length) * 100}%` }} /></div>
        </div>
        <Link className="guided-exit" href={`/${locale}/templates?type=${type}${form.subtype ? `&subtype=${form.subtype}` : ""}`}>← {t.back}</Link>
        {step !== "review" && <button type="button" className="guided-preview-chip" aria-label={previewOpen ? t.hidePreview : t.showPreview} aria-pressed={previewOpen} onClick={togglePreview}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></svg>
          {previewOpen ? chipCopy[locale].hide : chipCopy[locale].show}
        </button>}
      </header>
      <div className={`guided-layout ${previewOpen ? "is-preview-open" : ""}`}>
        <section className="guided-form-panel" aria-labelledby="guided-step-title">
          <form className="guided-step-form" noValidate onSubmit={submitStep}>
          <div className="guided-step-area" ref={stepArea}>
          <div className="guided-step-meta"><span>{t.eyebrow}</span><span>{stepIndex + 1} / {steps.length}</span></div>
          {paidHref && <p className="guided-notice" role="status"><Link className="guided-order-link" href={paidHref}>{t.openPaid} →</Link></p>}
          {askPending && <div className="guided-pending" role="status">
            <p className="guided-notice">{t.pending}</p>
            <div className="guided-footer-actions"><button type="button" className="guided-next btn-sheen" onClick={resumePayment}>{t.resumePayment}</button><button type="button" className="guided-back" onClick={startNew}>{t.startNew}</button></div>
          </div>}
          <div className="guided-step-copy" key={step}><h1 id="guided-step-title">{stepHeading}</h1></div>
          {step === "hosts" && <div className="guided-fields"><label htmlFor="invitation-hosts">{t.hostsLabel}<span className="guided-required">*</span></label><input id="invitation-hosts" enterKeyHint="next" autoFocus value={form.hosts} onChange={(e) => update("hosts", e.target.value)} placeholder={hostsExample(answers, locale)} maxLength={70} aria-invalid={Boolean(error)} aria-describedby={error ? "guided-error" : undefined} />
            {type === "newyear" && <div className="guided-chips">{(["family", "corporate"] as const).map((kind) => <Chip key={kind} label={newYearKindNames[locale][kind]} chosen={form.subtype === kind} onPick={() => update("subtype", kind)} />)}</div>}
          </div>}
          {step === "age" && <div className="guided-fields">
            <label htmlFor="invitation-age">{t.ageLabel} <span className="guided-optional">· {t.optional}</span></label>
            <input id="invitation-age" enterKeyHint="next" autoFocus inputMode="numeric" value={form.age} onChange={(e) => update("age", e.target.value.replace(/\D/g, "").slice(0, 3))} aria-invalid={Boolean(error)} aria-describedby={error ? "guided-error" : undefined} />
            <div className="guided-chips">{ageSuggestions.map((age) => <Chip key={age} label={age} chosen={form.age === age} onPick={() => pickAndGo(() => update("age", age))} />)}</div>
          </div>}
          {step === "date" && <div className="guided-fields">
            <label htmlFor="invitation-date">{t.dateLabel}<span className="guided-required">*</span></label>
            {today && type !== "wedding" && <div className="guided-chips">{dateSuggestions(today).map((value) => { const date = dateParts(value, locale)!; const day = locale === "uz" ? `${date.day}-${date.monthName}` : locale === "ru" ? `${date.day} ${date.monthName}` : `${date.monthName} ${date.day}`; return <Chip key={value} label={`${day}, ${date.weekday}`} chosen={form.date === value} onPick={() => pickAndGo(() => update("date", value))} />; })}</div>}
            <input id="invitation-date" type="date" min={today || undefined} value={form.date} onChange={(e) => update("date", e.target.value)} aria-invalid={Boolean(error)} aria-describedby={error ? "guided-error" : undefined} />
          </div>}
          {step === "time" && <div className="guided-fields">
            <label htmlFor="invitation-time">{t.timeLabel} <span className="guided-optional">· {t.optional}</span></label>
            <div className="guided-chips">{timeSuggestions(answers).map((time) => <Chip key={time} label={time} chosen={form.time === time} onPick={() => pickAndGo(() => update("time", time))} />)}</div>
            <input id="invitation-time" enterKeyHint="next" type="time" value={form.time} onChange={(e) => update("time", e.target.value)} />
          </div>}
          {step === "venue" && <div className="guided-fields guided-related-fields">
            <label htmlFor="invitation-venue">{t.venueLabel}{needsVenue(type) && <span className="guided-required">*</span>}</label><input id="invitation-venue" enterKeyHint="next" autoFocus value={form.venue} onChange={(e) => update("venue", e.target.value)} placeholder={t.venuePlaceholder} maxLength={80} /><label htmlFor="invitation-address">{t.addressLabel}</label><input id="invitation-address" enterKeyHint="next" value={form.address} onChange={(e) => update("address", e.target.value)} placeholder={t.addressPlaceholder} maxLength={140} />
            {recent.length > 0 && <><span className="guided-chips-label">{t.recentLabel}</span><div className="guided-chips">{recent.map((item) => <Chip key={item.venue} label={item.venue} chosen={form.venue === item.venue} onPick={() => pickAndGo(() => { update("venue", item.venue); update("address", item.address); })} />)}</div></>}
          </div>}
          {step === "message" && <div className="guided-fields">
            <label htmlFor="invitation-message">{t.messageLabel} <span className="guided-optional">· {t.optional}</span></label>
            <textarea id="invitation-message" autoFocus enterKeyHint="next" value={form.message} onChange={(e) => update("message", e.target.value)} onKeyDown={submitOnEnter} placeholder={t.messagePlaceholder} maxLength={220} rows={3} />
            <span className="guided-chips-label">{t.readyLabel}</span>
            <div className="guided-chips">{readyMessages.map((text) => <Chip key={text} wide label={text} chosen={form.message === text} disabled={typedMessage} onPick={() => update("message", text)} />)}</div>
          </div>}
          {step === "review" && <div className="guided-review">
            <div className="guided-review-bar">
              <div className="guided-price">{price && <><span>{t.priceLabel}</span><strong>{price}</strong></>}</div>
              <button type="button" className="guided-edit" aria-expanded={editing} onClick={() => setEditing((open) => !open)}>{editing ? reviewCopy[locale].close : reviewCopy[locale].edit}</button>
            </div>
            {paidOrderId && <Link className="guided-order-link" href={`/${locale}/order/${paidOrderId}`}>{t.viewOrder} →</Link>}
            {shareUrl && <p className="guided-success" role="status">{notice}</p>}
            {shareUrl && <div className="guided-share-url"><input readOnly aria-label={t.copy} value={shareUrl} onFocus={(e) => e.currentTarget.select()} /><button type="button" onClick={() => void copyLink()}>{t.copy}</button></div>}
            {editing && <div className="guided-fields guided-review-fields">
              <div className="guided-chips">{steps.map((key, index) => stepNames[key] && <button key={key} type="button" className="guided-chip" onClick={() => editStep(index)}>{stepNames[key]}</button>)}</div>
              <label htmlFor="invitation-type">{t.eventTypeLabel}</label>
              <select id="invitation-type" value={current} onChange={(e) => changeType(e.target.value)}>
                {!choices.some((item) => occasionKey(item) === current) && <option value={current}>{occasionName({ type: toType(type) }, locale)}</option>}
                {choices.filter((item) => newYear || item.type !== "newyear" || type === "newyear").map((item) => <option key={occasionKey(item)} value={occasionKey(item)}>{occasionName(item, locale)}</option>)}
              </select>
              <label htmlFor="invitation-title">{t.titleLabel}</label>
              <div className="guided-chips">{titleSuggestions(answers, locale).map((title) => <Chip key={title} label={title} chosen={form.title === title} onPick={() => update("title", title)} />)}</div>
              <input id="invitation-title" enterKeyHint="done" value={form.title} onChange={(e) => update("title", e.target.value)} placeholder={titleSuggestions(answers, locale)[0]} maxLength={90} />
            </div>}
            {inlinePreview && <div className="tpl-phone guided-review-scroll" role="region" aria-label={t.previewTitle} tabIndex={0}>{preview}</div>}
            {form.message && <p className="guided-review-message"><span>{t.messageLabel}</span>{form.message}</p>}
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
                : offer === "loading" ? null
                : offer !== null ? (offer.priceMinor !== null && <div className="guided-pay-buttons"><button type="button" className="guided-pay btn-sheen" disabled={paying} onClick={() => void pay()}>{t.payByCard}</button></div>)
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
            {!inlinePreview && <div className="tpl-phone guided-preview-scroll" role="region" aria-label={t.previewTitle} tabIndex={0}>{preview}</div>}
          </div>
          <p className="guided-preview-caption">{t.previewTitle}</p>
        </aside>
      </div>
    </main>
  );
}
