"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import type { InvitationLocale } from "@/lib/invitations/draft";
import { readAccessToken } from "@/lib/invitations/draft-sync";

const MAX_BYTES = 5 * 1024 * 1024;
const POLL_MS = 20_000;

const copy = {
  uz: { copyRequired: "Davom etish uchun avval karta raqamini nusxalang.", upload: "Chek skrinshoti (JPG, PNG yoki WebP, 5 MB gacha)", send: "Chekni yuborish", sending: "Chek tekshirilmoqda…",
    reviewTitle: "Chek tekshirilmoqda", review: "Chekingiz qabul qilindi. Administrator pul tushganini tekshiradi. Bu sahifani keyinroq ham ochishingiz mumkin.",
    rejected: "Chek rad etildi", retry: "To‘g‘ri chekni qayta yuklang.", tooLarge: "Fayl 5 MB dan katta.", type: "Faqat JPG, PNG yoki WebP rasm.", limit: "Juda ko‘p urinish. Birozdan so‘ng qayta urinib ko‘ring.", failed: "Yuklab bo‘lmadi. Qayta urinib ko‘ring." },
  ru: { copyRequired: "Сначала скопируйте номер карты, чтобы продолжить.", upload: "Скриншот чека (JPG, PNG или WebP, до 5 МБ)", send: "Отправить чек", sending: "Проверяем чек…",
    reviewTitle: "Чек на проверке", review: "Чек получен. Администратор проверит поступление денег. Эту страницу можно открыть позже.",
    rejected: "Чек отклонён", retry: "Загрузите правильный чек.", tooLarge: "Файл больше 5 МБ.", type: "Только изображения JPG, PNG или WebP.", limit: "Слишком много попыток. Повторите позже.", failed: "Не удалось загрузить. Повторите попытку." },
  en: { copyRequired: "Copy the card number first to continue.", upload: "Receipt screenshot (JPG, PNG or WebP, up to 5 MB)", send: "Send receipt", sending: "Checking the receipt…",
    reviewTitle: "Your receipt is being reviewed", review: "We got your receipt. An administrator will confirm the money arrived. You can come back to this page later.",
    rejected: "Receipt rejected", retry: "Please upload the correct receipt.", tooLarge: "The file is larger than 5 MB.", type: "Only JPG, PNG or WebP images.", limit: "Too many attempts. Try again later.", failed: "Upload failed. Please try again." },
} as const;

type View = { status: string; reason: string | null; cardNumberCopied?: boolean };

export default function ManualPayment({ locale, invitationId, testMode, children }: { locale: InvitationLocale; invitationId: string; testMode: boolean; children: ReactNode }) {
  const t = copy[locale];
  const [view, setView] = useState<View | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const token = readAccessToken(invitationId);
    if (!token) return;
    try {
      const response = await fetch(`/api/invitations/${invitationId}/manual-payment`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
      if (response.ok) setView((await response.json()) as View);
    } catch { /* next poll */ }
  }, [invitationId]);

  useEffect(() => {
    const first = window.setTimeout(() => void load(), 0);
    const timer = window.setInterval(() => void load(), POLL_MS);
    return () => { window.clearTimeout(first); window.clearInterval(timer); };
  }, [load]);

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
      else setFile(null);
    } catch {
      setError(t.failed);
    }
    await load();
    setSending(false);
  }

  if (!view) return null;
  if (view.status === "pending_payment" || view.status === "rejected") {
    return (
      <div className="order-manual">
        {view.status === "rejected" && <p className="order-rejected" role="alert"><strong>{t.rejected}:</strong> {view.reason} {t.retry}</p>}
        {children}
        <label htmlFor="receipt">{t.upload}</label>
        <input id="receipt" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setError(""); }} />
        <button type="button" className="order-primary" disabled={!file || sending} onClick={() => void send()}>{sending ? t.sending : t.send}</button>
        {error && <p className="order-rejected" role="alert">{error}</p>}
      </div>
    );
  }
  if (testMode && view.status === "receipt_submitted" && !view.cardNumberCopied) return <div className="order-manual">{children}<p role="status">{t.copyRequired}</p></div>;
  return <div className="order-manual"><h1>{t.reviewTitle}</h1><p>{testMode ? t.copyRequired : t.review}</p></div>;
}
