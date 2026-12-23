"use client";

import { useCallback, useEffect, useState } from "react";
import type { InvitationLocale } from "@/lib/invitations/draft";
import { extrasCopy } from "@/lib/invitations/extras-copy";
import type { RsvpResponse, RsvpSummary as Summary } from "@/lib/invitations/rsvp";
import { readAccessToken } from "@/lib/invitations/draft-sync";

type Data = { enabled: boolean; summary: Summary; responses: RsvpResponse[] };

/** Owner's view of guest replies, read with the access token kept in this browser. */
export default function RsvpSummary({ locale, invitationId }: { locale: InvitationLocale; invitationId: string }) {
  const t = extrasCopy[locale];
  const [data, setData] = useState<Data | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    const token = readAccessToken(invitationId);
    if (!token) return;
    setLoading(true);
    try {
      const response = await fetch(`/api/invitations/${invitationId}/rsvp`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
      if (response.ok) setData((await response.json()) as Data);
    } catch { /* Offline: keep what we have. */ } finally {
      setLoading(false);
    }
  }, [invitationId]);

  useEffect(() => { queueMicrotask(() => void load()); }, [load]);

  if (!data) return null;
  if (!data.enabled && data.responses.length === 0) return <section className="order-rsvp"><h2>{t.ownerTitle}</h2><p>{t.ownerOff}</p></section>;
  const formatter = new Intl.DateTimeFormat(locale === "uz" ? "uz-UZ" : locale === "ru" ? "ru-RU" : "en-US", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  return (
    <section className="order-rsvp" aria-labelledby="order-rsvp-title">
      <div className="order-rsvp-head">
        <h2 id="order-rsvp-title">{t.ownerTitle}</h2>
        <button type="button" onClick={() => void load()} disabled={loading}>{t.ownerRefresh}</button>
      </div>
      <dl className="order-rsvp-totals">
        <div><dt>{t.ownerComing}</dt><dd>{data.summary.attending}</dd></div>
        <div><dt>{t.ownerGuests}</dt><dd>{data.summary.guests}</dd></div>
        <div><dt>{t.ownerDeclined}</dt><dd>{data.summary.declined}</dd></div>
      </dl>
      {data.responses.length === 0 ? <p>{t.ownerEmpty}</p> : (
        <ul className="order-rsvp-list">
          {data.responses.map((item) => <li key={item.id} className={item.attending ? "is-coming" : "is-declined"}>
            <div><strong>{item.name}</strong><span>{item.attending ? `${t.ownerComing} · ${item.partySize}` : t.ownerDeclined}</span></div>
            {item.note && <p>{item.note}</p>}
            <time dateTime={item.updatedAt}>{formatter.format(new Date(item.updatedAt))}</time>
          </li>)}
        </ul>
      )}
    </section>
  );
}
