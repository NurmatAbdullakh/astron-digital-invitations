"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { InvitationLocale } from "@/lib/invitations/draft";
import { extrasCopy } from "@/lib/invitations/extras-copy";
import { guestLimits, guestLink, parseGuestNames, type InvitationGuest } from "@/lib/invitations/guests";
import { readAccessToken } from "@/lib/invitations/draft-sync";

type Data = { publicSlug: string | null; locale: InvitationLocale; limit?: number; guests: InvitationGuest[] };

/** Owner's guest list: personal links to send, and who has replied. */
export default function GuestList({ locale, invitationId }: { locale: InvitationLocale; invitationId: string }) {
  const t = extrasCopy[locale];
  const [data, setData] = useState<Data | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");
  const [origin, setOrigin] = useState("");

  const request = useCallback(async (init?: RequestInit, query = "") => {
    const token = readAccessToken(invitationId);
    if (!token) return null;
    return fetch(`/api/invitations/${invitationId}/guests${query}`, {
      ...init, cache: "no-store", headers: { ...(init?.headers ?? {}), Authorization: `Bearer ${token}` },
    });
  }, [invitationId]);

  const load = useCallback(async () => {
    try {
      const response = await request();
      if (response?.ok) setData((await response.json()) as Data);
    } catch { /* Offline: keep what we have. */ }
  }, [request]);

  useEffect(() => { queueMicrotask(() => { setOrigin(window.location.origin); void load(); }); }, [load]);

  async function add(event: FormEvent) {
    event.preventDefault();
    const names = parseGuestNames(text);
    if (!names) { setError(t.guestsError); return; }
    setBusy(true); setError("");
    try {
      const response = await request({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ names }) });
      if (response?.status === 409) { const body = (await response.json().catch(() => ({}))) as { limit?: number }; setError(t.guestsFull.replace("{n}", String(body.limit ?? data?.limit ?? guestLimits.perInvitation))); return; }
      if (!response?.ok) { setError(t.guestsError); return; }
      const body = (await response.json()) as { guests: InvitationGuest[] };
      setData((current) => current ? { ...current, guests: body.guests } : current);
      setText("");
    } catch {
      setError(t.guestsError);
    } finally {
      setBusy(false);
    }
  }

  async function remove(guest: InvitationGuest) {
    if (!window.confirm(t.guestsRemoveConfirm.replace("{name}", guest.name))) return;
    const response = await request({ method: "DELETE" }, `?guest=${guest.id}`).catch(() => null);
    if (response?.ok) setData((current) => current ? { ...current, guests: current.guests.filter((item) => item.id !== guest.id) } : current);
  }

  if (!data?.publicSlug) return null;
  const slug = data.publicSlug;
  const linkFor = (guest: InvitationGuest) => guestLink(origin, data.locale, slug, guest.code);
  const messageFor = (guest: InvitationGuest) => t.guestsMessage.replace("{name}", guest.name);

  async function copy(guest: InvitationGuest) {
    try { await navigator.clipboard.writeText(`${messageFor(guest)}\n${linkFor(guest)}`); setCopied(guest.id); } catch { setCopied(""); }
  }
  async function share(guest: InvitationGuest) {
    if (!navigator.share) { await copy(guest); return; }
    try { await navigator.share({ text: messageFor(guest), url: linkFor(guest) }); } catch { /* cancelled */ }
  }

  const answered = data.guests.filter((guest) => guest.reply).length;

  return (
    <section className="order-guests" aria-labelledby="order-guests-title">
      <h2 id="order-guests-title">{t.guestsTitle}</h2>
      <p>{t.guestsHelp}</p>
      <form onSubmit={(event) => void add(event)}>
        <label htmlFor="guest-names">{t.guestsInput}</label>
        <textarea id="guest-names" value={text} onChange={(e) => { setText(e.target.value); setError(""); }} placeholder={t.guestsPlaceholder} rows={4} maxLength={guestLimits.perRequest * (guestLimits.name + 1)} />
        {error && <p className="order-guests-error" role="alert">{error}</p>}
        <button type="submit" className="order-primary btn-sheen" disabled={busy || !text.trim()}>{busy ? t.guestsAdding : t.guestsAdd}</button>
      </form>
      {data.guests.length > 0 && <>
        <p className="order-guests-count">{t.guestsCount}: {data.guests.length} · {t.guestsAnswered}: {answered}</p>
        <ul className="order-guests-list">
          {data.guests.map((guest) => <li key={guest.id}>
            <div className="order-guest-head">
              <strong>{guest.name}</strong>
              <span className={`order-guest-status ${guest.reply ? (guest.reply.attending ? "is-coming" : "is-declined") : "is-waiting"}`}>
                {guest.reply ? (guest.reply.attending ? `${t.guestsComing} · ${guest.reply.partySize}` : t.guestsDeclined) : t.guestsWaiting}
              </span>
            </div>
            <div className="order-guest-actions">
              <a href={`https://t.me/share/url?url=${encodeURIComponent(linkFor(guest))}&text=${encodeURIComponent(messageFor(guest))}`} target="_blank" rel="noopener noreferrer">Telegram</a>
              <a href={`https://wa.me/?text=${encodeURIComponent(`${messageFor(guest)}\n${linkFor(guest)}`)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
              <button type="button" onClick={() => void share(guest)}>{t.guestsShare}</button>
              <button type="button" onClick={() => void copy(guest)} aria-live="polite">{copied === guest.id ? t.guestsCopied : t.guestsCopy}</button>
              <button type="button" className="order-guest-remove" onClick={() => void remove(guest)} aria-label={`${t.guestsRemove}: ${guest.name}`}>×</button>
            </div>
          </li>)}
        </ul>
      </>}
    </section>
  );
}
