"use client";

import { useState, type FormEvent } from "react";
import type { ExtrasCopy } from "@/lib/invitations/extras-copy";
import { validateWish, wishLimits, type Wish } from "@/lib/invitations/wishes";

const PAGE = 6;

/** Public guest book: wishes from other guests, newest first, and a form to add one. */
export default function Guestbook({ slug, t, initial, guest, locale }: { slug: string; t: ExtrasCopy; initial: Wish[]; guest: { code: string; name: string } | null; locale: string }) {
  const [wishes, setWishes] = useState(initial);
  const [shown, setShown] = useState(PAGE);
  const [author, setAuthor] = useState(guest?.name ?? "");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [thanks, setThanks] = useState(false);
  const dateFormat = new Intl.DateTimeFormat(locale === "uz" ? "uz-UZ" : locale === "ru" ? "ru-RU" : "en-US", { day: "numeric", month: "long" });

  async function submit(event: FormEvent) {
    event.preventDefault();
    const checked = validateWish({ author, message });
    if (!checked.ok) { setError(checked.field === "author" ? t.errorName : t.wishError); return; }
    setSending(true); setError(""); setThanks(false);
    try {
      const response = await fetch(`/api/i/${slug}/wishes`, {
        method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store",
        body: JSON.stringify({ ...checked.value, ...(guest ? { guestCode: guest.code } : {}) }),
      });
      if (response.status === 429) { setError(t.errorLimit); return; }
      if (response.status === 409) { setError(t.wishFull); return; }
      if (response.status === 404) { setError(t.closed); return; }
      if (!response.ok) { setError(t.wishError); return; }
      const body = (await response.json()) as { wish?: Wish };
      if (body.wish) setWishes((list) => [body.wish as Wish, ...list]);
      setMessage(""); setThanks(true);
    } catch {
      setError(t.wishError);
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="extras-card extras-wishes scroll-reveal" aria-labelledby="wishes-title">
      <h2 id="wishes-title">{t.wishesTitle}</h2>
      <p className="extras-help">{t.wishesHelp}</p>
      <form className="extras-form" onSubmit={(event) => void submit(event)} noValidate>
        <label htmlFor="wish-author">{t.wishAuthor}</label>
        <input id="wish-author" value={author} onChange={(e) => { setAuthor(e.target.value); setError(""); }} maxLength={wishLimits.author} autoComplete="name" required />
        <label htmlFor="wish-message">{t.wishMessage}</label>
        <textarea id="wish-message" value={message} onChange={(e) => { setMessage(e.target.value); setError(""); setThanks(false); }} placeholder={t.wishPlaceholder} maxLength={wishLimits.message} rows={3} required />
        {error && <p className="extras-error" role="alert">{error}</p>}
        {thanks && <p className="extras-success" role="status">{t.wishThanks}</p>}
        <button type="submit" className="extras-submit btn-sheen" disabled={sending || !message.trim() || !author.trim()}>{sending ? t.wishSending : t.wishSend}</button>
      </form>
      {wishes.length === 0 ? <p className="extras-wishes-empty">{t.wishesEmpty}</p> : <ul className="extras-wishes-list">
        {wishes.slice(0, shown).map((wish) => <li key={wish.id}>
          <p>{wish.message}</p>
          <footer><strong>{wish.author}</strong><time dateTime={wish.createdAt}>{dateFormat.format(new Date(wish.createdAt))}</time></footer>
        </li>)}
      </ul>}
      {wishes.length > shown && <button type="button" className="extras-link-button" onClick={() => setShown((n) => n + PAGE)}>{t.wishesMore}</button>}
    </section>
  );
}
