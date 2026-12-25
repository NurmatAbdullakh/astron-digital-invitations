"use client";
import { useState } from "react";
import { formatSum, readAccessToken } from "@/lib/invitations/draft-sync";
import type { InvitationLocale } from "@/lib/invitations/draft";
const copy = {
  uz: { title: "Kartaga pul o‘tkazing", amount: "Aniq summa", card: "Karta raqami", holder: "Karta egasi", bank: "Bank", order: "Buyurtma raqami", copy: "Karta raqamini nusxalash", copied: "Nusxalandi", copyFailed: "Nusxalab bo‘lmadi. Qayta urinib ko‘ring.", steps: ["Bank ilovangizdan aynan shu summani kartaga o‘tkazing.", "Chek skrinshotini quyida yuklang.", "Karta nusxalash va chek yuklash bajarilgach, taklifnoma havolasi ochiladi."] },
  ru: { title: "Переведите на карту", amount: "Точная сумма", card: "Номер карты", holder: "Получатель", bank: "Банк", order: "Номер заказа", copy: "Скопировать номер карты", copied: "Скопировано", copyFailed: "Не удалось скопировать. Повторите попытку.", steps: ["Переведите нужную сумму через банковское приложение.", "Загрузите скриншот чека ниже.", "После копирования номера карты и загрузки чека откроется ссылка на приглашение."] },
  en: { title: "Transfer to our card", amount: "Exact amount", card: "Card number", holder: "Card holder", bank: "Bank", order: "Order number", copy: "Copy card number", copied: "Copied", copyFailed: "Could not copy. Please try again.", steps: ["Transfer the requested amount using your banking app.", "Upload a receipt screenshot below.", "After the card-copy action and receipt upload, your invitation link will be available."] },
} as const;
type Props = { locale: InvitationLocale; invitationId: string; cardNumber: string; cardHolder: string; bank: string | null; orderNumber: string; amountMinor: number; testMode: boolean };
export default function ManualInstructions({ locale, invitationId, cardNumber, cardHolder, bank, orderNumber, amountMinor, testMode }: Props) {
  const t = copy[locale]; const [copied, setCopied] = useState(false); const [error, setError] = useState("");
  async function copyCard() {
    try {
      await navigator.clipboard.writeText(cardNumber);
      if (testMode) {
        const token = readAccessToken(invitationId);
        if (!token) throw new Error("missing access token");
        const response = await fetch(`/api/invitations/${invitationId}/manual-payment`, { method: "PUT", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ action: "card_copied" }), cache: "no-store" });
        if (!response.ok) throw new Error("copy action was not recorded");
      }
      setCopied(true); setError("");
    } catch { setCopied(false); setError(t.copyFailed); }
  }
  return <>
    <h1>{t.title}</h1>
    <dl className="order-meta">
      <div><dt>{t.amount}</dt><dd><strong>{formatSum(amountMinor, locale)}</strong></dd></div>
      <div><dt>{t.order}</dt><dd>{orderNumber}</dd></div>
      <div><dt>{t.card}</dt><dd><strong>{cardNumber.replace(/(.{4})(?=.)/g, "$1 ")}</strong></dd></div>
      <div><dt>{t.holder}</dt><dd>{cardHolder}</dd></div>
      {bank && <div><dt>{t.bank}</dt><dd>{bank}</dd></div>}
    </dl>
    <button type="button" className="order-secondary" onClick={() => void copyCard()}>{copied ? t.copied : t.copy}</button>
    {error && <p className="order-rejected" role="alert">{error}</p>}
    <ol className="order-steps">{t.steps.map((step) => <li key={step}>{step}</li>)}</ol>
  </>;
}
