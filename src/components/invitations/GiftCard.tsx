"use client";

import { useState } from "react";
import { formatCardNumber } from "@/lib/invitations/draft";
import type { ExtrasCopy } from "@/lib/invitations/extras-copy";

/**
 * Card details for gifts. They stay folded until a guest asks, so the number is not
 * the first thing on screen; the QR code (made on the server) leads to the payment
 * link, or carries the card number when there is no link.
 */
export default function GiftCard({ t, card, holder, link, note, qr }: { t: ExtrasCopy; card: string; holder: string; link: string; note: string; qr: string }) {
  const [shown, setShown] = useState(false);
  const [copied, setCopied] = useState(false);

  async function copy() {
    try { await navigator.clipboard.writeText(card); setCopied(true); window.setTimeout(() => setCopied(false), 2400); } catch { /* the number is on screen */ }
  }

  return (
    <section className="extras-card extras-gift scroll-reveal" aria-labelledby="gift-title">
      <svg className="extras-gift-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="8" width="18" height="13" rx="1" /><path d="M12 8v13M3 12h18M12 8c-2-4-6-4-6-1.5S9 8 12 8zm0 0c2-4 6-4 6-1.5S15 8 12 8z" /></svg>
      <h2 id="gift-title">{t.giftTitle}</h2>
      <p className="extras-help">{note || t.giftHelp}</p>
      {!shown ? <button type="button" className="extras-submit btn-sheen" onClick={() => setShown(true)} aria-expanded={false} aria-controls="gift-details">{t.giftShow}</button>
        : <div className="extras-gift-details" id="gift-details">
          {card && <div className="extras-gift-card">
            <span>{t.giftCard}</span>
            <strong>{formatCardNumber(card)}</strong>
            {holder && <small>{t.giftHolder}: {holder}</small>}
            <button type="button" className="extras-link-button" onClick={() => void copy()}>{copied ? t.giftCopied : t.giftCopy}</button>
          </div>}
          {link && <a className="extras-route btn-sheen" href={link} target="_blank" rel="noopener noreferrer">{t.giftPay} ↗</a>}
          {qr && <figure className="extras-gift-qr">
            {/* eslint-disable-next-line @next/next/no-img-element -- generated data URL */}
            <img src={qr} alt="" width={168} height={168} />
            <figcaption>{t.giftQr}</figcaption>
          </figure>}
        </div>}
    </section>
  );
}
