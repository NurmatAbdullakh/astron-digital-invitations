"use client";

import { useCallback, useEffect, useState } from "react";
import type { InvitationLocale } from "@/lib/invitations/draft";
import { extrasCopy } from "@/lib/invitations/extras-copy";
import { readAccessToken } from "@/lib/invitations/draft-sync";
import type { Wish } from "@/lib/invitations/wishes";

/** Owner's view of the guest book: read every wish, remove the ones that should not be there. */
export default function WishesList({ locale, invitationId }: { locale: InvitationLocale; invitationId: string }) {
  const t = extrasCopy[locale];
  const [data, setData] = useState<{ enabled: boolean; wishes: Wish[] } | null>(null);
  const [error, setError] = useState("");

  const request = useCallback(async (init?: RequestInit, query = "") => {
    const token = readAccessToken(invitationId);
    if (!token) return null;
    return fetch(`/api/invitations/${invitationId}/wishes${query}`, { ...init, cache: "no-store", headers: { Authorization: `Bearer ${token}` } });
  }, [invitationId]);

  const load = useCallback(async () => {
    try {
      const response = await request();
      if (response?.ok) setData((await response.json()) as { enabled: boolean; wishes: Wish[] });
    } catch { /* Offline: keep what we have. */ }
  }, [request]);

  useEffect(() => { queueMicrotask(() => void load()); }, [load]);

  async function remove(wish: Wish) {
    if (!window.confirm(t.wishRemoveConfirm)) return;
    setError("");
    try {
      const response = await request({ method: "DELETE" }, `?wish=${wish.id}`);
      if (response?.ok || response?.status === 404) setData((current) => current ? { ...current, wishes: current.wishes.filter((item) => item.id !== wish.id) } : current);
      else setError(t.wishError);
    } catch {
      setError(t.wishError);
    }
  }

  // Nothing to show for invitations that never had a guest book.
  if (!data || (!data.enabled && data.wishes.length === 0)) return null;
  const dateFormat = new Intl.DateTimeFormat(locale === "uz" ? "uz-UZ" : locale === "ru" ? "ru-RU" : "en-US", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  return (
    <section className="order-wishes" aria-labelledby="order-wishes-title">
      <div className="order-rsvp-head"><h2 id="order-wishes-title">{t.wishesOwnerTitle}</h2><button type="button" onClick={() => void load()}>{t.ownerRefresh}</button></div>
      {!data.enabled && <p className="order-guests-count">{t.wishesOwnerOff}</p>}
      {data.wishes.length === 0 ? <p className="order-guests-count">{t.wishesOwnerEmpty}</p> : <ul className="order-wishes-list">
        {data.wishes.map((wish) => <li key={wish.id}>
          <p>{wish.message}</p>
          <footer><strong>{wish.author}</strong><time dateTime={wish.createdAt}>{dateFormat.format(new Date(wish.createdAt))}</time><button type="button" onClick={() => void remove(wish)} aria-label={`${t.wishRemove}: ${wish.author}`}>{t.wishRemove}</button></footer>
        </li>)}
      </ul>}
      {error && <p className="order-guests-error" role="alert">{error}</p>}
    </section>
  );
}
