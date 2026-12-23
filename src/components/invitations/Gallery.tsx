"use client";

import { useEffect, useRef, useState } from "react";
import type { ExtrasCopy } from "@/lib/invitations/extras-copy";

type Photo = { id: string; width: number; height: number };

/** The hosts' photos: a swipeable strip, and a full-screen view on tap. */
export default function Gallery({ slug, photos, t }: { slug: string; photos: Photo[]; t: ExtrasCopy }) {
  const [open, setOpen] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const src = (photo: Photo) => `/api/i/${slug}/photos/${photo.id}`;

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open !== null && !element.open) element.showModal();
    if (open === null && element.open) element.close();
  }, [open]);

  useEffect(() => {
    if (open === null) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "ArrowRight") setOpen((index) => (index === null ? index : (index + 1) % photos.length));
      if (event.key === "ArrowLeft") setOpen((index) => (index === null ? index : (index - 1 + photos.length) % photos.length));
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, photos.length]);

  if (photos.length === 0) return null;
  const current = open === null ? null : photos[open];

  return (
    <section className="extras-card extras-gallery scroll-reveal" aria-labelledby="gallery-title">
      <h2 id="gallery-title">{t.galleryTitle}</h2>
      <ul className={`extras-gallery-strip is-${Math.min(photos.length, 3)}`}>
        {photos.map((photo, index) => <li key={photo.id}>
          <button type="button" onClick={() => setOpen(index)} aria-label={`${t.photo} ${index + 1} / ${photos.length}`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- served from our API, already sized */}
            <img src={src(photo)} alt="" width={photo.width} height={photo.height} loading="lazy" decoding="async" />
          </button>
        </li>)}
      </ul>
      <dialog ref={dialog} className="extras-lightbox" aria-label={t.galleryTitle} onClose={() => setOpen(null)} onClick={(event) => { if (event.target === event.currentTarget) setOpen(null); }}>
        {current && <>
          {/* eslint-disable-next-line @next/next/no-img-element -- served from our API, already sized */}
          <img src={src(current)} alt={`${t.photo} ${(open ?? 0) + 1} / ${photos.length}`} width={current.width} height={current.height} />
          <button type="button" className="extras-lightbox-close" onClick={() => setOpen(null)} aria-label={t.close}>×</button>
          {photos.length > 1 && <>
            <button type="button" className="extras-lightbox-nav is-prev" onClick={() => setOpen(((open ?? 0) - 1 + photos.length) % photos.length)} aria-label={t.previousPhoto}>‹</button>
            <button type="button" className="extras-lightbox-nav is-next" onClick={() => setOpen(((open ?? 0) + 1) % photos.length)} aria-label={t.nextPhoto}>›</button>
            <p className="extras-lightbox-count">{(open ?? 0) + 1} / {photos.length}</p>
          </>}
        </>}
      </dialog>
    </section>
  );
}
