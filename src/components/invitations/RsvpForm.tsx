"use client";

import { useEffect, useState, type FormEvent } from "react";
import { rsvpLimits, validateRsvp, type RsvpInput } from "@/lib/invitations/rsvp";
import type { ExtrasCopy } from "@/lib/invitations/extras-copy";

type Saved = RsvpInput & { editToken: string };

function storageKey(slug: string, guestCode?: string) {
  return guestCode ? `astron:rsvp:${slug}:${guestCode}` : `astron:rsvp:${slug}`;
}

function readSaved(slug: string, guestCode?: string): Saved | null {
  try {
    const raw = window.localStorage.getItem(storageKey(slug, guestCode));
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<Saved>;
    const checked = validateRsvp(value);
    return checked.ok && typeof value.editToken === "string" ? { ...checked.value, editToken: value.editToken } : null;
  } catch {
    return null;
  }
}

function writeSaved(slug: string, value: Saved | null, guestCode?: string) {
  try {
    if (value) window.localStorage.setItem(storageKey(slug, guestCode), JSON.stringify(value));
    else window.localStorage.removeItem(storageKey(slug, guestCode));
  } catch { /* Storage blocked: the answer is still sent, it just cannot be edited later. */ }
}

/**
 * Guest reply form. The guest's edit token lives only in this browser and lets
 * them change their own answer later; it is sent in the request body, never in a URL.
 */
export default function RsvpForm({ slug, t, guest }: { slug: string; t: ExtrasCopy; guest: { code: string; name: string } | null }) {
  const code = guest?.code;
  const [saved, setSaved] = useState<Saved | null>(null);
  const [editing, setEditing] = useState(true);
  const [name, setName] = useState(guest?.name ?? "");
  const [attending, setAttending] = useState<boolean | null>(null);
  const [partySize, setPartySize] = useState(1);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const value = readSaved(slug, code);
    if (!value) return;
    queueMicrotask(() => {
      setSaved(value); setEditing(false);
      setName(value.name); setAttending(value.attending); setPartySize(Math.max(1, value.partySize)); setNote(value.note);
    });
  }, [slug, code]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const input = { name, attending: attending === true, partySize: attending ? partySize : 0, note };
    if (attending === null) { setError(t.errorGeneric); return; }
    const checked = validateRsvp(input);
    if (!checked.ok) { setError(checked.field === "name" ? t.errorName : t.errorGeneric); return; }
    setSending(true); setError("");
    try {
      const send = (editToken?: string) => fetch(`/api/i/${slug}/rsvp`, {
        method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store",
        body: JSON.stringify({ ...checked.value, ...(editToken ? { editToken } : {}), ...(code ? { guestCode: code } : {}) }),
      });
      let response = await send(saved?.editToken);
      if (response.status === 409 && saved) {
        // The earlier answer is gone (e.g. removed by support): send it as a new one.
        writeSaved(slug, null, code);
        response = await send();
      }
      if (response.status === 429) { setError(t.errorLimit); return; }
      if (response.status === 404) { setError(t.closed); return; }
      if (!response.ok) { setError(t.errorGeneric); return; }
      const body = (await response.json()) as { editToken?: string };
      const editToken = body.editToken ?? saved?.editToken;
      const next = editToken ? { ...checked.value, editToken } : null;
      if (next) writeSaved(slug, next, code);
      setSaved(next ?? { ...checked.value, editToken: "" });
      setEditing(false);
    } catch {
      setError(t.errorGeneric);
    } finally {
      setSending(false);
    }
  }

  if (saved && !editing) {
    return (
      <section className="extras-card extras-rsvp is-done scroll-reveal" aria-live="polite">
        <svg className="extras-rsvp-check" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="22" /><path d="M13 22.5l6 6 12-13" /></svg>
        <h2>{saved.attending ? t.thanksComing : t.thanksDeclined}</h2>
        <p>{saved.name}{saved.attending ? ` · ${saved.partySize} ${t.people}` : ""}</p>
        {saved.editToken && <button type="button" className="extras-link-button" onClick={() => setEditing(true)}>{t.change}</button>}
      </section>
    );
  }

  return (
    <section className="extras-card extras-rsvp scroll-reveal" aria-labelledby="rsvp-title">
      <h2 id="rsvp-title">{guest ? t.rsvpTitleNamed.replace("{name}", guest.name) : t.rsvpTitle}</h2>
      <p className="extras-help">{t.rsvpHelp}</p>
      <form onSubmit={(event) => void submit(event)} noValidate>
        <label htmlFor="rsvp-name">{t.name}</label>
        <input id="rsvp-name" value={name} onChange={(e) => { setName(e.target.value); setError(""); }} placeholder={t.namePlaceholder} maxLength={rsvpLimits.name} autoComplete="name" required aria-invalid={error === t.errorName} />
        <div className="extras-choice" role="radiogroup" aria-label={t.rsvpTitle}>
          <button type="button" role="radio" aria-checked={attending === true} className={attending === true ? "is-selected" : ""} onClick={() => { setAttending(true); setError(""); }}>{t.coming}</button>
          <button type="button" role="radio" aria-checked={attending === false} className={attending === false ? "is-selected" : ""} onClick={() => { setAttending(false); setError(""); }}>{t.notComing}</button>
        </div>
        {attending && <div className="extras-party">
          <label htmlFor="rsvp-party">{t.partySize}</label>
          <div className="extras-stepper">
            <button type="button" aria-label="−" onClick={() => setPartySize((n) => Math.max(1, n - 1))} disabled={partySize <= 1}>−</button>
            <output id="rsvp-party" aria-live="polite">{partySize}</output>
            <button type="button" aria-label="+" onClick={() => setPartySize((n) => Math.min(rsvpLimits.partySize, n + 1))} disabled={partySize >= rsvpLimits.partySize}>+</button>
          </div>
        </div>}
        <label htmlFor="rsvp-note">{t.note}</label>
        <textarea id="rsvp-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder={t.notePlaceholder} maxLength={rsvpLimits.note} rows={2} />
        {error && <p className="extras-error" role="alert">{error}</p>}
        <button type="submit" className="extras-submit btn-sheen" disabled={sending || attending === null}>{sending ? t.sending : t.send}</button>
      </form>
    </section>
  );
}
