"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import Confetti from "@/components/motion/Confetti";
import SupportLink from "./SupportLink";
import ManualPayment, { type ManualCard } from "./ManualPayment";
import { getWebApp, onTelegramReady, telegramShareUrl } from "@/lib/telegram/webapp";
import { formatSum, loadGuestStatus, readAccessToken, type GuestStatus } from "@/lib/invitations/draft-sync";
import { publicInvitationUrl } from "@/lib/invitations/share-url";

type Locale = "uz" | "ru" | "en";

const supportLead = { uz: "Savol bo‘lsa, buyurtma raqami bilan yozing:", ru: "Есть вопрос — напишите с номером заказа:", en: "Questions? Write with your order number:" } as const;

/** A greeting is never called an invitation. */
const greetingCopy = {
  uz: { publishedTitle: "Tabrigingiz tayyor!", failedHelp: "Pul yechilmagan bo‘lsa, tabrik qoralama sifatida saqlangan. Qayta to‘lashingiz mumkin.", shareText: "Sizga Yangi yil tabrigi!", open: "Tabrikni ochish", create: "Yangi tabrik yaratish" },
  ru: { publishedTitle: "Поздравление готово!", failedHelp: "Если деньги не списаны, поздравление сохранено как черновик. Можно оплатить ещё раз.", shareText: "Вам новогоднее поздравление!", open: "Открыть поздравление", create: "Создать новое поздравление" },
  en: { publishedTitle: "Your greeting is ready!", failedHelp: "If you were not charged, your greeting is kept as a draft. You can pay again.", shareText: "A New Year greeting for you!", open: "Open the greeting", create: "Create a greeting" },
} as const;

const copy = {
  uz: {
    eyebrow: "BUYURTMA", order: "Buyurtma", amount: "Summa",
    waitingTitle: "To‘lov tasdiqlanishini kutyapmiz", 
    slowHelp: "To‘lov hali tasdiqlanmadi. Agar to‘lovni yakunlamagan bo‘lsangiz, qayta urinib ko‘ring.",
    publishedTitle: "Taklifnomangiz e’lon qilindi!", 
    failedTitle: "To‘lov amalga oshmadi", failedHelp: "Pul yechilmagan bo‘lsa, taklifnoma qoralama sifatida saqlangan. Qayta to‘lashingiz mumkin.",
    returnTitle: "To‘lov qayta ishlanmoqda", returnApp: "Taklifnoma yaratgan ilovangizga qayting.", returnWeb: "Saytda buyurtma bergan bo‘lsangiz, bu sahifani o‘sha brauzerda oching.", openTelegram: "Telegram’ni ochish",
    offline: "Server bilan aloqa yo‘q. Qayta urinib ko‘ramiz…",
    copy: "Havolani nusxalash", copied: "Havola nusxalandi", share: "Ulashish", telegram: "Telegram’ga yuborish", shareText: "Sizni taklif qilamiz!", open: "Taklifnomani ochish", qr: "QR-kod", download: "QR-kodni yuklab olish (PNG)",
    retry: "Qayta to‘lash", create: "Yangi taklifnoma yaratish", support: "Savollar bo‘lsa, buyurtma raqamini ko‘rsatib bizga yozing.",
  },
  ru: {
    eyebrow: "ЗАКАЗ", order: "Заказ", amount: "Сумма",
    waitingTitle: "Ждём подтверждения оплаты", 
    slowHelp: "Оплата пока не подтверждена. Если вы не завершили оплату, попробуйте ещё раз.",
    publishedTitle: "Приглашение опубликовано!", 
    failedTitle: "Оплата не прошла", failedHelp: "Если деньги не списаны, приглашение сохранено как черновик. Можно оплатить ещё раз.",
    returnTitle: "Оплата обрабатывается", returnApp: "Вернитесь в приложение, где создавали приглашение.", returnWeb: "Если заказывали на сайте, откройте эту страницу в том же браузере.", openTelegram: "Открыть Telegram",
    offline: "Нет связи с сервером. Пробуем снова…",
    copy: "Скопировать ссылку", copied: "Ссылка скопирована", share: "Поделиться", telegram: "Отправить в Telegram", shareText: "Приглашаем вас!", open: "Открыть приглашение", qr: "QR-код", download: "Скачать QR-код (PNG)",
    retry: "Оплатить снова", create: "Создать приглашение", support: "Если есть вопросы, напишите нам и укажите номер заказа.",
  },
  en: {
    eyebrow: "ORDER", order: "Order", amount: "Amount",
    waitingTitle: "Waiting for payment confirmation", 
    slowHelp: "The payment is not confirmed yet. If you did not finish paying, try again.",
    publishedTitle: "Your invitation is live!", 
    failedTitle: "Payment did not go through", failedHelp: "If you were not charged, your invitation is kept as a draft. You can pay again.",
    returnTitle: "Your payment is processing", returnApp: "Return to the app where you created the invitation.", returnWeb: "Ordered on the website? Open this page in the same browser.", openTelegram: "Open Telegram",
    offline: "Server unavailable. Trying again…",
    copy: "Copy link", copied: "Link copied", share: "Share", telegram: "Send in Telegram", shareText: "You are invited!", open: "Open invitation", qr: "QR code", download: "Download QR code (PNG)",
    retry: "Pay again", create: "Create an invitation", support: "Questions? Write to us and include your order number.",
  },
} as const;

const POLL_MS = 3000;
const SLOW_AFTER_MS = 90_000;
// A manual transfer waits for a human: poll rarely, within the API rate limit.
const MANUAL_POLL_MS = 30_000;

export default function OrderStatus({ locale, invitationId, botName, manual }: { locale: Locale; invitationId: string; botName: string; manual?: { card: ManualCard | null } | null }) {
  const isManual = Boolean(manual);
  const inTelegram = useSyncExternalStore(onTelegramReady, () => Boolean(getWebApp()), () => false);
  const [state, setState] = useState<GuestStatus | "not_found" | "loading">("loading");
  const greeting = typeof state === "object" && state.eventType === "newyear";
  const t = greeting ? { ...copy[locale], ...greetingCopy[locale] } : copy[locale];
  const [offline, setOffline] = useState(false);
  const [slow, setSlow] = useState(false);
  const [qr, setQr] = useState("");
  const [notice, setNotice] = useState("");
  const [origin, setOrigin] = useState("");
  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => setVersion((current) => current + 1), []);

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
      timer = window.setTimeout(poll, isManual ? MANUAL_POLL_MS : Date.now() - started > SLOW_AFTER_MS ? POLL_MS * 4 : POLL_MS);
    }
    void poll();
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [invitationId, isManual, version]);

  const publicUrl = state !== "loading" && state !== "not_found" && state.status === "published" && state.publicSlug && origin
    ? publicInvitationUrl(state.publicSlug, process.env.NEXT_PUBLIC_SITE_URL || origin) : "";

  useEffect(() => {
    if (!publicUrl) return;
    let cancelled = false;
    void QRCode.toDataURL(publicUrl, { width: 640, margin: 2, errorCorrectionLevel: "M", color: { dark: "#1f2a1f", light: "#ffffff" } })
      .then((url) => { if (!cancelled) setQr(url); })
      .catch(() => undefined);
    return () => { cancelled = true; };
  }, [publicUrl]);

  async function copyLink() {
    try { await navigator.clipboard.writeText(publicUrl); setNotice(t.copied); } catch { setNotice(publicUrl); }
  }
  async function share() {
    if (!navigator.share) { await copyLink(); return; }
    try { await navigator.share({ url: publicUrl }); } catch { /* cancelled */ }
  }

  const status = state === "loading" || state === "not_found" ? null : state;
  const retryHref = status ? `/${status.locale}/create?type=${encodeURIComponent(status.eventType)}&template=${encodeURIComponent(status.templateId)}${status.eventType === "wedding" || status.details.subtype ? `&subtype=${encodeURIComponent(status.details.subtype || "guests")}` : ""}` : `/${locale}/templates`;
  const failed = status && (status.status === "draft" || status.status === "cancelled");

  const published = (heading: boolean) => (
    <>
      <svg className="order-check" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="22" /><path d="M13 22.5l6 6 12-13" /></svg>
      {heading && <h1>{t.publishedTitle}</h1>}
      <div className="order-link"><input readOnly aria-label={t.copy} value={publicUrl} onFocus={(e) => e.currentTarget.select()} /><button type="button" onClick={() => void copyLink()}>{t.copy}</button></div>
      {notice && <p className="order-notice" role="status">{notice}</p>}
      <div className="order-actions">
        {inTelegram && <button type="button" className="order-primary btn-sheen" onClick={() => getWebApp()?.openTelegramLink(telegramShareUrl(publicUrl, t.shareText))}>{t.telegram}</button>}
        <button type="button" className="order-primary btn-sheen" onClick={() => void share()}>{t.share} ↗</button>
        <a className="order-secondary" href={publicUrl} target="_blank" rel="noopener noreferrer">{t.open}</a>
      </div>
      {qr && <figure className="order-qr">
        {/* eslint-disable-next-line @next/next/no-img-element -- generated data URL */}
        <img src={qr} alt={`${t.qr}: ${publicUrl}`} width={220} height={220} />
        <figcaption><a href={qr} download={`astron-invitation-${status?.publicSlug ?? "qr"}.png`}>{t.download}</a></figcaption>
      </figure>}
    </>
  );
  const meta = status?.order && <>
    <dl className="order-meta">
      <div><dt>{t.order}</dt><dd>{status.order.orderNumber}</dd></div>
      <div><dt>{t.amount}</dt><dd>{formatSum(status.order.amountMinor, locale)}</dd></div>
    </dl>
    <p className="order-support">{botName ? <>{supportLead[locale]} <SupportLink botName={botName} /></> : t.support}</p>
  </>;

  // A manual card transfer runs in the builder's step frame, up to and including the result.
  if (manual && status && (publicUrl || (status.status === "pending_payment" && manual.card))) {
    return (
      <>
        <Confetti fire={Boolean(publicUrl)} />
        <ManualPayment botName={botName} locale={locale} invitationId={invitationId} card={manual.card} onChanged={refresh}
          result={publicUrl ? { title: t.publishedTitle, content: <div className="payment-result">{published(false)}{meta}</div> } : null}
          offline={offline ? t.offline : ""} />
      </>
    );
  }

  return (
    <main className="order-page">
      <Confetti fire={Boolean(publicUrl)} />
      <header className="order-header">
        <Link className="brand" href={`/${locale}/templates`}><span className="brand-mark">a.</span><span>astron</span></Link>
      </header>
      <section className="order-card" aria-live="polite">
        <span className="order-eyebrow">{t.eyebrow}</span>
        {state === "loading" && <h1>{t.waitingTitle}</h1>}
        {state === "not_found" && <>
          {/* No access token in this browser (e.g. payment started in Telegram): nothing about the order is shown. */}
          <h1>{t.returnTitle}</h1>
          {!botName && <p>{t.returnApp}</p>}
          {botName && <><a className="order-primary" href={`https://t.me/${botName}`}>{t.openTelegram} →</a><p className="order-support">{t.returnWeb}</p></>}
        </>}
        {status && status.status === "pending_payment" && <>
          <h1>{t.waitingTitle}</h1>
          <div className="order-spinner" aria-hidden="true" />
          {slow && <p>{t.slowHelp}</p>}
          {slow && <Link className="order-primary" href={retryHref}>{t.retry} →</Link>}
        </>}
        {status && status.status === "paid" && <><h1>{t.waitingTitle}</h1><div className="order-spinner" aria-hidden="true" /></>}
        {failed && <><h1>{t.failedTitle}</h1><p>{t.failedHelp}</p><Link className="order-primary" href={retryHref}>{t.retry} →</Link></>}
        {publicUrl && published(true)}
        {offline && <p className="order-notice" role="status">{t.offline}</p>}
        {meta}
      </section>
    </main>
  );
}
