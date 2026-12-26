"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent, type PointerEvent, type ReactNode } from "react";
import Link from "next/link";
import { useKeyboardViewport } from "@/components/mobile/useKeyboardViewport";
import type { InvitationLocale } from "@/lib/invitations/draft";
import { formatSum, readAccessToken } from "@/lib/invitations/draft-sync";
import { pushBackHandler } from "@/lib/telegram/webapp";

const MAX_BYTES = 5 * 1024 * 1024;
const POLL_MS = 20_000;
const TOTAL = 4;
// Tapping a footer button must not move the layout under the finger (same as the builder).
const keepFocus = (event: PointerEvent) => event.preventDefault();

const copy = {
  uz: { progress: "QADAM", of: "/", previous: "Ortga", next: "Davom etish", paid: "To‘lov qildim", exit: "Shablonlarga qaytish", loading: "Yuklanmoqda…",
    cardTitle: "Summa va karta", cardHelp: "Aynan shu summani quyidagi kartaga o‘tkazasiz. Avval karta raqamini nusxalang.",
    amount: "Aniq summa", card: "Karta raqami", holder: "Karta egasi", bank: "Bank", order: "Buyurtma raqami", copy: "Karta raqamini nusxalash", copied: "Nusxalandi", copyFailed: "Nusxalab bo‘lmadi. Qayta urinib ko‘ring.", copyRequired: "Davom etish uchun avval karta raqamini nusxalang.",
    transferTitle: "Pulni o‘tkazing", transferHelp: "Bank ilovangizni oching va aynan shu summani nusxalangan kartaga o‘tkazing. Chek skrinshotini saqlab qo‘ying.",
    receiptTitle: "Chekni yuklang", receiptHelp: "O‘tkazma chekining skrinshotini tanlang va yuboring.", pick: "Chek rasmini tanlang", pickHint: "Galereyadan skrinshot · JPG, PNG yoki WebP · 5 MB gacha", pickChange: "Boshqa rasm tanlash", upload: "Chek skrinshoti (JPG, PNG yoki WebP, 5 MB gacha)", send: "Chekni yuborish", sending: "Chek tekshirilmoqda…",
    preparingTitle: "Havola tayyorlanmoqda", preparing: "Chekingiz qabul qilindi. Bir necha soniyadan so‘ng taklifnoma havolasi shu yerda ochiladi.",
    reviewTitle: "Chek tekshirilmoqda", review: "Chekingiz qabul qilindi. Administrator pul tushganini tekshiradi. Bu sahifani keyinroq ham ochishingiz mumkin.",
    rejected: "Chek rad etildi", retry: "To‘g‘ri chekni qayta yuklang.", tooLarge: "Fayl 5 MB dan katta.", type: "Faqat JPG, PNG yoki WebP rasm.", limit: "Juda ko‘p urinish. Birozdan so‘ng qayta urinib ko‘ring.", failed: "Yuklab bo‘lmadi. Qayta urinib ko‘ring." },
  ru: { progress: "ШАГ", of: "ИЗ", previous: "Назад", next: "Продолжить", paid: "Я оплатил(а)", exit: "Вернуться к шаблонам", loading: "Загружаем…",
    cardTitle: "Сумма и карта", cardHelp: "Переведите именно эту сумму на карту ниже. Сначала скопируйте номер карты.",
    amount: "Точная сумма", card: "Номер карты", holder: "Получатель", bank: "Банк", order: "Номер заказа", copy: "Скопировать номер карты", copied: "Скопировано", copyFailed: "Не удалось скопировать. Повторите попытку.", copyRequired: "Сначала скопируйте номер карты, чтобы продолжить.",
    transferTitle: "Переведите деньги", transferHelp: "Откройте банковское приложение и переведите именно эту сумму на скопированную карту. Сохраните скриншот чека.",
    receiptTitle: "Загрузите чек", receiptHelp: "Выберите скриншот чека о переводе и отправьте его.", pick: "Выберите фото чека", pickHint: "Скриншот из галереи · JPG, PNG или WebP · до 5 МБ", pickChange: "Выбрать другое фото", upload: "Скриншот чека (JPG, PNG или WebP, до 5 МБ)", send: "Отправить чек", sending: "Проверяем чек…",
    preparingTitle: "Готовим ссылку", preparing: "Чек получен. Через несколько секунд здесь откроется ссылка на приглашение.",
    reviewTitle: "Чек на проверке", review: "Чек получен. Администратор проверит поступление денег. Эту страницу можно открыть позже.",
    rejected: "Чек отклонён", retry: "Загрузите правильный чек.", tooLarge: "Файл больше 5 МБ.", type: "Только изображения JPG, PNG или WebP.", limit: "Слишком много попыток. Повторите позже.", failed: "Не удалось загрузить. Повторите попытку." },
  en: { progress: "STEP", of: "OF", previous: "Back", next: "Continue", paid: "I have paid", exit: "Back to templates", loading: "Loading…",
    cardTitle: "Amount and card", cardHelp: "Transfer exactly this amount to the card below. Copy the card number first.",
    amount: "Exact amount", card: "Card number", holder: "Card holder", bank: "Bank", order: "Order number", copy: "Copy card number", copied: "Copied", copyFailed: "Could not copy. Please try again.", copyRequired: "Copy the card number first to continue.",
    transferTitle: "Make the transfer", transferHelp: "Open your banking app and transfer exactly this amount to the copied card. Keep a screenshot of the receipt.",
    receiptTitle: "Upload the receipt", receiptHelp: "Choose the screenshot of your transfer receipt and send it.", pick: "Choose receipt photo", pickHint: "Screenshot from your gallery · JPG, PNG or WebP · up to 5 MB", pickChange: "Choose another photo", upload: "Receipt screenshot (JPG, PNG or WebP, up to 5 MB)", send: "Send receipt", sending: "Checking the receipt…",
    preparingTitle: "Preparing your link", preparing: "We got your receipt. Your invitation link will appear here in a few seconds.",
    reviewTitle: "Your receipt is being reviewed", review: "We got your receipt. An administrator will confirm the money arrived. You can come back to this page later.",
    rejected: "Receipt rejected", retry: "Please upload the correct receipt.", tooLarge: "The file is larger than 5 MB.", type: "Only JPG, PNG or WebP images.", limit: "Too many attempts. Try again later.", failed: "Upload failed. Please try again." },
} as const;

export type ManualCard = { cardNumber: string; cardHolder: string; bank: string | null; orderNumber: string; amountMinor: number; testMode: boolean };
type View = { status: string; reason: string | null; cardNumberCopied?: boolean };
type Result = { title: string; help: string; content: ReactNode };

const isOpen = (status: string) => status === "pending_payment" || status === "rejected";
const resumeStep = (view: View) => (!isOpen(view.status) || view.status === "rejected" ? 4 : view.cardNumberCopied ? 2 : 1);

type Props = { locale: InvitationLocale; invitationId: string; card: ManualCard | null; result: Result | null; offline: string; onChanged: () => void };

/** The card transfer as builder-like steps: card → transfer → receipt → result. */
export default function ManualPayment({ locale, invitationId, card, result, offline, onChanged }: Props) {
  const t = copy[locale];
  const [view, setView] = useState<View | null>(null);
  const [chosen, setChosen] = useState(1);
  const [copied, setCopied] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  function pickFile(next: File | null) {
    setPreview((old) => { if (old) URL.revokeObjectURL(old); return next ? URL.createObjectURL(next) : null; });
    setFile(next); setError("");
  }
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const lastStatus = useRef("");
  const stepArea = useRef<HTMLDivElement>(null);
  const keyboardOpen = useKeyboardViewport();
  const done = Boolean(result);

  const load = useCallback(async () => {
    const token = readAccessToken(invitationId);
    if (!token) return;
    try {
      const response = await fetch(`/api/invitations/${invitationId}/manual-payment`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
      if (!response.ok) return;
      const next = (await response.json()) as View;
      // The first answer decides where a returning guest lands.
      if (!lastStatus.current) setChosen(resumeStep(next));
      else if (lastStatus.current !== next.status) onChanged();
      lastStatus.current = next.status;
      setView((current) => ({ ...next, cardNumberCopied: next.cardNumberCopied || current?.cardNumberCopied }));
    } catch { /* next poll */ }
  }, [invitationId, onChanged]);

  useEffect(() => {
    if (done) return;
    const first = window.setTimeout(() => void load(), 0);
    const timer = window.setInterval(() => void load(), POLL_MS);
    return () => { window.clearTimeout(first); window.clearInterval(timer); };
  }, [load, done]);

  const testMode = Boolean(card?.testMode);
  // A receipt sent before the card was copied still waits for the copy action (test mode).
  const needsCopy = testMode && view?.status === "receipt_submitted" && !view.cardNumberCopied;
  const open = Boolean(view && isOpen(view.status));
  const step = done ? 4 : !view ? 1 : needsCopy ? 1 : open ? chosen : 4;
  const rejected = !done && view?.status === "rejected";
  const canBack = open && step > 1 && !sending;
  const picking = open && (step === 3 || (step === 4 && rejected));

  function go(index: number) {
    pickFile(null); setChosen(index);
  }

  // Telegram BackButton walks back through the steps; on step 1 the bridge leaves.
  useEffect(() => {
    if (!canBack) return;
    return pushBackHandler(() => { setError(""); setFile(null); setChosen(step - 1); });
  }, [canBack, step]);

  useEffect(() => { if (stepArea.current) stepArea.current.scrollTop = 0; }, [step]);
  useEffect(() => {
    if (error) document.getElementById("guided-error")?.scrollIntoView({ block: "nearest" });
  }, [error]);

  async function copyCard() {
    if (!card) return;
    try {
      await navigator.clipboard.writeText(card.cardNumber);
      if (testMode) {
        const token = readAccessToken(invitationId);
        if (!token) throw new Error("missing access token");
        const response = await fetch(`/api/invitations/${invitationId}/manual-payment`, { method: "PUT", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ action: "card_copied" }), cache: "no-store" });
        if (!response.ok) throw new Error("copy action was not recorded");
        setView((current) => current && { ...current, cardNumberCopied: true });
        // Delivers the order when the receipt came first.
        if (needsCopy) await load();
      }
      setCopied(true); setError("");
    } catch { setCopied(false); setError(t.copyFailed); }
  }

  async function send() {
    const token = readAccessToken(invitationId);
    if (!file || !token) return;
    if (file.size > MAX_BYTES) { setError(t.tooLarge); return; }
    setError(""); setSending(true);
    try {
      const response = await fetch(`/api/invitations/${invitationId}/manual-payment`, {
        method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": file.type || "application/octet-stream" }, body: file,
      });
      if (!response.ok && response.status !== 409) setError(response.status === 413 ? t.tooLarge : response.status === 415 ? t.type : response.status === 429 ? t.limit : t.failed);
      else { pickFile(null); setChosen(4); await load(); onChanged(); }
    } catch {
      setError(t.failed);
    }
    setSending(false);
  }

  function submitStep(event: FormEvent) {
    event.preventDefault();
    if (picking) void send();
    else if (step === 1 && (!testMode || view?.cardNumberCopied)) go(2);
    else if (step === 2) go(3);
  }

  const heading = result ? result.title
    : !view ? t.loading
    : step === 1 ? t.cardTitle : step === 2 ? t.transferTitle : step === 3 ? t.receiptTitle
    : rejected ? t.rejected : testMode ? t.preparingTitle : t.reviewTitle;
  const help = result ? result.help
    : !view ? ""
    : step === 1 ? t.cardHelp : step === 2 ? t.transferHelp : step === 3 ? t.receiptHelp
    : rejected ? t.retry : testMode ? t.preparing : t.review;
  const percent = (step / TOTAL) * 100;
  const cardNumber = card?.cardNumber.replace(/(.{4})(?=.)/g, "$1 ");

  return (
    <main className="guided-builder is-payment" data-kbd={keyboardOpen ? "" : undefined}>
      <header className="guided-header">
        <Link className="brand" href={`/${locale}/templates`}><span className="brand-mark">a.</span><span>astron</span></Link>
        <div className="guided-progress" aria-label={`${t.progress} ${step} ${t.of} ${TOTAL}`}>
          <div className="guided-progress-copy"><span>{t.progress} {step} {t.of} {TOTAL}</span><strong>{percent}%</strong></div>
          <div className="guided-progress-track"><span style={{ width: `${percent}%` }} /></div>
        </div>
        <Link className="guided-exit" href={`/${locale}/templates`}>← {t.exit}</Link>
      </header>
      <div className="guided-layout">
        <section className="guided-form-panel" aria-labelledby="guided-step-title">
          <form className="guided-step-form" noValidate onSubmit={submitStep}>
            <div className="guided-step-area" ref={stepArea}>
              <div className="guided-step-meta"><span>ASTRON STUDIO</span><span>0{step} / 0{TOTAL}</span></div>
              <div className="guided-step-copy" key={step} aria-live="polite"><h1 id="guided-step-title">{heading}</h1>{help && <p>{help}</p>}</div>
              {result?.content}
              {!result && view && card && (step === 1 || step === 2) && <div className="guided-review-card">
                <div><span>{t.amount}</span><strong>{formatSum(card.amountMinor, locale)}</strong></div>
                <dl>
                  <div className="payment-card-number"><dt>{t.card}</dt><dd>{cardNumber}</dd></div>
                  <div><dt>{t.holder}</dt><dd>{card.cardHolder}</dd></div>
                  {card.bank && <div><dt>{t.bank}</dt><dd>{card.bank}</dd></div>}
                  <div><dt>{t.order}</dt><dd>{card.orderNumber}</dd></div>
                </dl>
              </div>}
              {!result && view && step === 1 && <button type="button" className={`guided-pay payment-copy btn-sheen${copied ? " is-copied" : ""}`} onClick={() => void copyCard()}>
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  {copied ? <path d="M5 12.5l4.5 4.5L19 7.5" /> : <><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V6a2 2 0 0 1 2-2h8" /></>}
                </svg>
                <span aria-live="polite">{copied ? t.copied : t.copy}</span>
              </button>}
              {!result && view && step === 1 && testMode && !view.cardNumberCopied && <p className="guided-notice" role="status">{t.copyRequired}</p>}
              {rejected && step === 4 && view?.reason && <p className="guided-error" role="alert">{view.reason}</p>}
              {!result && picking && <div className="receipt-picker">
                <input id="receipt" className="receipt-input" type="file" accept="image/jpeg,image/png,image/webp" disabled={sending} onChange={(e) => pickFile(e.target.files?.[0] ?? null)} />
                <label htmlFor="receipt" className={`receipt-drop${file ? " receipt-drop--chosen" : ""}`} aria-label={file ? `${t.pickChange}: ${file.name}` : t.upload}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
                  {preview && file ? <img src={preview} alt="" className="receipt-thumb" /> : <span className="receipt-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M12 16V4M7 9l5-5 5 5" /><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" /></svg>
                  </span>}
                  <span className="receipt-text">
                    <strong>{file ? file.name : t.pick}</strong>
                    <small>{file ? t.pickChange : t.pickHint}</small>
                  </span>
                </label>
              </div>}
              {!result && (!view || (step === 4 && !rejected)) && <div className="order-spinner" aria-hidden="true" />}
              {error && <p className="guided-error" id="guided-error" role="alert">{error}</p>}
              {offline && <p className="guided-notice" role="status">{offline}</p>}
            </div>
            {open && <div className="guided-step-footer">
              <div className="guided-footer-left" />
              <div className="guided-footer-actions">
                {canBack && <button type="button" className="guided-back" onPointerDown={keepFocus} onClick={() => go(step - 1)}>← {t.previous}</button>}
                <button type="submit" className="guided-next btn-sheen" onPointerDown={keepFocus}
                  disabled={picking ? !file || sending : step === 1 && testMode && !view?.cardNumberCopied}>
                  {picking ? (sending ? t.sending : t.send) : step === 2 ? t.paid : t.next} <span>→</span>
                </button>
              </div>
            </div>}
          </form>
        </section>
      </div>
    </main>
  );
}
