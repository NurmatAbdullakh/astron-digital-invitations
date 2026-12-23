"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import Confetti from "@/components/motion/Confetti";
import GuestList from "./GuestList";
import RsvpSummary from "./RsvpSummary";
import WishesList from "./WishesList";
import { formatSum, loadGuestStatus, readAccessToken, type GuestStatus } from "@/lib/invitations/draft-sync";

type Locale = "uz" | "ru" | "en";

const copy = {
  uz: {
    eyebrow: "BUYURTMA", order: "Buyurtma", amount: "Summa",
    waitingTitle: "To‘lov tasdiqlanishini kutyapmiz", waitingHelp: "Odatda bu bir necha soniya davom etadi. Sahifani yopmang — natija shu yerda paydo bo‘ladi.",
    slowHelp: "To‘lov hali tasdiqlanmadi. Agar to‘lovni yakunlamagan bo‘lsangiz, qayta urinib ko‘ring.",
    publishedTitle: "Taklifnomangiz e’lon qilindi!", publishedHelp: "Bu doimiy havola. Uni mehmonlarga yuboring yoki QR-kodni chop eting.",
    failedTitle: "To‘lov amalga oshmadi", failedHelp: "Pul yechilmagan bo‘lsa, taklifnoma qoralama sifatida saqlangan. Qayta to‘lashingiz mumkin.",
    noAccessTitle: "Buyurtma topilmadi", noAccessHelp: "Buyurtma holatini faqat taklifnoma yaratilgan qurilma va brauzerda ko‘rish mumkin.",
    offline: "Server bilan aloqa yo‘q. Qayta urinib ko‘ramiz…",
    copy: "Havolani nusxalash", copied: "Havola nusxalandi", share: "Ulashish", open: "Taklifnomani ochish", qr: "QR-kod", download: "QR-kodni yuklab olish (PNG)",
    trialTitle: "Sinov versiyasi {date} gacha", trialHelp: "Mehmonlar taklifnomani ochishi mumkin. Muddat tugashidan oldin to‘lang — havola o‘zgarmaydi.", trialPay: "To‘lash va doimiy saqlash", trialEndedTitle: "Sinov davri tugadi", trialEndedHelp: "Mehmonlar taklifnoma hozircha faol emasligini ko‘rishadi. To‘lang — o‘sha havola yana ishlaydi.",
    retry: "Qayta to‘lash", edit: "Taklifnomani tahrirlash", create: "Yangi taklifnoma yaratish", support: "Savollar bo‘lsa, buyurtma raqamini ko‘rsatib bizga yozing.",
  },
  ru: {
    eyebrow: "ЗАКАЗ", order: "Заказ", amount: "Сумма",
    waitingTitle: "Ждём подтверждения оплаты", waitingHelp: "Обычно это занимает несколько секунд. Не закрывайте страницу — результат появится здесь.",
    slowHelp: "Оплата пока не подтверждена. Если вы не завершили оплату, попробуйте ещё раз.",
    publishedTitle: "Приглашение опубликовано!", publishedHelp: "Это постоянная ссылка. Отправьте её гостям или распечатайте QR-код.",
    failedTitle: "Оплата не прошла", failedHelp: "Если деньги не списаны, приглашение сохранено как черновик. Можно оплатить ещё раз.",
    noAccessTitle: "Заказ не найден", noAccessHelp: "Статус заказа можно посмотреть только на том устройстве и в том браузере, где создавали приглашение.",
    offline: "Нет связи с сервером. Пробуем снова…",
    copy: "Скопировать ссылку", copied: "Ссылка скопирована", share: "Поделиться", open: "Открыть приглашение", qr: "QR-код", download: "Скачать QR-код (PNG)",
    trialTitle: "Пробная версия до {date}", trialHelp: "Гости уже могут открыть приглашение. Оплатите до окончания — ссылка останется прежней.", trialPay: "Оплатить и сохранить навсегда", trialEndedTitle: "Пробный период закончился", trialEndedHelp: "Гости видят, что приглашение пока не активно. Оплатите — и та же ссылка снова заработает.",
    retry: "Оплатить снова", edit: "Изменить приглашение", create: "Создать приглашение", support: "Если есть вопросы, напишите нам и укажите номер заказа.",
  },
  en: {
    eyebrow: "ORDER", order: "Order", amount: "Amount",
    waitingTitle: "Waiting for payment confirmation", waitingHelp: "This usually takes a few seconds. Keep this page open — the result will appear here.",
    slowHelp: "The payment is not confirmed yet. If you did not finish paying, try again.",
    publishedTitle: "Your invitation is live!", publishedHelp: "This is a permanent link. Send it to your guests or print the QR code.",
    failedTitle: "Payment did not go through", failedHelp: "If you were not charged, your invitation is kept as a draft. You can pay again.",
    noAccessTitle: "Order not found", noAccessHelp: "The order status is available only on the device and browser where the invitation was created.",
    offline: "Server unavailable. Trying again…",
    copy: "Copy link", copied: "Link copied", share: "Share", open: "Open invitation", qr: "QR code", download: "Download QR code (PNG)",
    trialTitle: "Trial until {date}", trialHelp: "Guests can already open the invitation. Pay before it ends — the link stays the same.", trialPay: "Pay and keep it for good", trialEndedTitle: "The trial has ended", trialEndedHelp: "Guests see that the invitation is not active yet. Pay and the same link works again.",
    retry: "Pay again", edit: "Edit invitation", create: "Create an invitation", support: "Questions? Write to us and include your order number.",
  },
} as const;

const POLL_MS = 3000;
const SLOW_AFTER_MS = 90_000;

export default function OrderStatus({ locale, invitationId }: { locale: Locale; invitationId: string }) {
  const t = copy[locale];
  const [state, setState] = useState<GuestStatus | "not_found" | "loading">("loading");
  const [offline, setOffline] = useState(false);
  const [slow, setSlow] = useState(false);
  const [qr, setQr] = useState("");
  const [notice, setNotice] = useState("");
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    let cancelled = false;
    let timer = 0;
    const started = Date.now();
    const token = readAccessToken(invitationId);
    async function poll() {
      if (!token) { setState("not_found"); return; }
      const result = await loadGuestStatus(invitationId, token);
      if (cancelled) return;
      setOrigin(window.location.origin);
      if (result === null) { setOffline(true); timer = window.setTimeout(poll, POLL_MS * 2); return; }
      setOffline(false);
      setState(result);
      const settled = result === "not_found" || result.status === "published" || result.status === "draft" || result.status === "cancelled";
      if (settled) return;
      if (Date.now() - started > SLOW_AFTER_MS) setSlow(true);
      timer = window.setTimeout(poll, Date.now() - started > SLOW_AFTER_MS ? POLL_MS * 4 : POLL_MS);
    }
    void poll();
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [invitationId]);

  const publicUrl = state !== "loading" && state !== "not_found" && state.status === "published" && state.publicSlug && origin
    ? `${origin}/${state.locale}/i/${state.publicSlug}` : "";
  // Free trial: an unpaid invitation whose link already works (publicSlug is only sent while it runs).
  const unpaid = state !== "loading" && state !== "not_found" && (state.status === "draft" || state.status === "pending_payment");
  const trialUrl = unpaid && state.trialEndsAt && state.publicSlug && origin ? `${origin}/${state.locale}/i/${state.publicSlug}` : "";
  const trialEnded = unpaid && Boolean(state.trialEndsAt) && !state.publicSlug;
  const shareUrl = publicUrl || trialUrl;

  useEffect(() => {
    if (!shareUrl) return;
    let cancelled = false;
    void QRCode.toDataURL(shareUrl, { width: 640, margin: 2, errorCorrectionLevel: "M", color: { dark: "#1f2a1f", light: "#ffffff" } })
      .then((url) => { if (!cancelled) setQr(url); })
      .catch(() => undefined);
    return () => { cancelled = true; };
  }, [shareUrl]);

  async function copyLink() {
    try { await navigator.clipboard.writeText(shareUrl); setNotice(t.copied); } catch { setNotice(shareUrl); }
  }
  async function share() {
    if (!navigator.share) { await copyLink(); return; }
    try { await navigator.share({ url: shareUrl }); } catch { /* cancelled */ }
  }

  const status = state === "loading" || state === "not_found" ? null : state;
  const retryHref = status ? `/${status.locale}/create?type=${encodeURIComponent(status.eventType)}&template=${encodeURIComponent(status.templateId)}` : `/${locale}/templates`;
  const failed = status && (status.status === "draft" || status.status === "cancelled") && !trialUrl && !trialEnded;

  return (
    <main className="order-page">
      <Confetti fire={Boolean(publicUrl)} />
      <header className="order-header">
        <Link className="brand" href={`/${locale}/templates`}><span className="brand-mark">a.</span><span>astron</span></Link>
      </header>
      <section className="order-card" aria-live="polite">
        <span className="order-eyebrow">{t.eyebrow}</span>
        {state === "loading" && <h1>{t.waitingTitle}</h1>}
        {state === "not_found" && <><h1>{t.noAccessTitle}</h1><p>{t.noAccessHelp}</p><Link className="order-primary" href={`/${locale}/templates`}>{t.create} →</Link></>}
        {status && status.status === "pending_payment" && <>
          <h1>{t.waitingTitle}</h1>
          <div className="order-spinner" aria-hidden="true" />
          <p>{slow ? t.slowHelp : t.waitingHelp}</p>
          {slow && <Link className="order-primary" href={retryHref}>{t.retry} →</Link>}
        </>}
        {status && status.status === "paid" && <><h1>{t.waitingTitle}</h1><div className="order-spinner" aria-hidden="true" /><p>{t.waitingHelp}</p></>}
        {failed && <><h1>{t.failedTitle}</h1><p>{t.failedHelp}</p><Link className="order-primary" href={retryHref}>{t.retry} →</Link></>}
        {publicUrl && <>
          <svg className="order-check" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="22" /><path d="M13 22.5l6 6 12-13" /></svg>
          <h1>{t.publishedTitle}</h1>
          <p>{t.publishedHelp}</p>
          <div className="order-link"><input readOnly aria-label={t.copy} value={publicUrl} onFocus={(e) => e.currentTarget.select()} /><button type="button" onClick={() => void copyLink()}>{t.copy}</button></div>
          {notice && <p className="order-notice" role="status">{notice}</p>}
          <div className="order-actions">
            <button type="button" className="order-primary btn-sheen" onClick={() => void share()}>{t.share} ↗</button>
            <a className="order-secondary" href={publicUrl} target="_blank" rel="noopener noreferrer">{t.open}</a>
            <Link className="order-secondary" href={retryHref}>{t.edit}</Link>
          </div>
          {qr && <figure className="order-qr">
            {/* eslint-disable-next-line @next/next/no-img-element -- generated data URL */}
            <img src={qr} alt={`${t.qr}: ${publicUrl}`} width={220} height={220} />
            <figcaption><a href={qr} download={`astron-invitation-${status?.publicSlug ?? "qr"}.png`}>{t.download}</a></figcaption>
          </figure>}
        </>}
        {trialUrl && status?.status === "draft" && <>
          <h1>{t.trialTitle.replace("{date}", new Intl.DateTimeFormat(locale === "uz" ? "uz-UZ" : locale === "ru" ? "ru-RU" : "en-US", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(status.trialEndsAt ?? "")))}</h1>
          <p>{t.trialHelp}</p>
          <div className="order-link"><input readOnly aria-label={t.copy} value={trialUrl} onFocus={(e) => e.currentTarget.select()} /><button type="button" onClick={() => void copyLink()}>{t.copy}</button></div>
          {notice && <p className="order-notice" role="status">{notice}</p>}
          <div className="order-actions">
            <Link className="order-primary btn-sheen" href={retryHref}>{t.trialPay} →</Link>
            <a className="order-secondary" href={trialUrl} target="_blank" rel="noopener noreferrer">{t.open}</a>
            <button type="button" className="order-secondary" onClick={() => void share()}>{t.share} ↗</button>
          </div>
        </>}
        {trialEnded && status?.status === "draft" && <><h1>{t.trialEndedTitle}</h1><p>{t.trialEndedHelp}</p><Link className="order-primary" href={retryHref}>{t.trialPay} →</Link></>}
        {shareUrl && <RsvpSummary locale={locale} invitationId={invitationId} />}
        {shareUrl && <GuestList locale={locale} invitationId={invitationId} />}
        {shareUrl && <WishesList locale={locale} invitationId={invitationId} />}
        {offline && <p className="order-notice" role="status">{t.offline}</p>}
        {status?.order && <dl className="order-meta">
          <div><dt>{t.order}</dt><dd>{status.order.orderNumber}</dd></div>
          <div><dt>{t.amount}</dt><dd>{formatSum(status.order.amountMinor, locale)}</dd></div>
        </dl>}
        {status?.order && <p className="order-support">{t.support}</p>}
      </section>
    </main>
  );
}
