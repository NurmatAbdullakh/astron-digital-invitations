"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { photoLimits, type InvitationPhoto } from "@/lib/invitations/photos";
import type { ServerDraftRef } from "@/lib/invitations/draft-sync";

export type PhotoCopy = {
  label: string; help: string; add: string; uploading: string; remove: string; error: string; full: string; offline: string; locked: string; count: string;
};

/**
 * Re-encodes a photo in the browser: the longer side down to 1600 px, JPEG.
 * Drawing to a canvas drops EXIF (location, camera); the server strips metadata again.
 */
async function prepare(file: File): Promise<Blob | null> {
  let bitmap: ImageBitmap;
  try { bitmap = await createImageBitmap(file, { imageOrientation: "from-image" }); } catch { return null; }
  const scale = Math.min(1, photoLimits.targetSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  for (const quality of [0.84, 0.72, 0.6]) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (blob && blob.size <= photoLimits.maxBytes) return blob;
  }
  return null;
}

/** The hosts' gallery in the builder. Needs the server draft, which `ensureServer` creates on demand. */
export default function PhotoUploader({ t, ensureServer }: { t: PhotoCopy; ensureServer: () => Promise<ServerDraftRef | null> }) {
  const [photos, setPhotos] = useState<InvitationPhoto[]>([]);
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const urls = useRef<string[]>([]);

  const loadPreview = useCallback(async (ref: ServerDraftRef, photo: InvitationPhoto) => {
    try {
      const response = await fetch(`/api/invitations/${ref.id}/photos/${photo.id}`, { headers: { Authorization: `Bearer ${ref.token}` }, cache: "no-store" });
      if (!response.ok) return;
      const url = URL.createObjectURL(await response.blob());
      urls.current.push(url);
      setPreviews((current) => ({ ...current, [photo.id]: url }));
    } catch { /* the tile stays blank */ }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const ref = await ensureServer();
      if (!ref || cancelled) return;
      try {
        const response = await fetch(`/api/invitations/${ref.id}/photos`, { headers: { Authorization: `Bearer ${ref.token}` }, cache: "no-store" });
        if (!response.ok || cancelled) return;
        const body = (await response.json()) as { photos: InvitationPhoto[] };
        setPhotos(body.photos);
        body.photos.forEach((photo) => void loadPreview(ref, photo));
      } catch { /* offline: the uploader still works later */ }
    })();
    const created = urls.current;
    return () => { cancelled = true; created.forEach((url) => URL.revokeObjectURL(url)); };
  }, [ensureServer, loadPreview]);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setError("");
    const ref = await ensureServer();
    if (!ref) { setError(t.offline); return; }
    setBusy(true);
    let count = photos.length;
    for (const file of Array.from(files)) {
      if (count >= photoLimits.perInvitation) { setError(t.full); break; }
      const blob = await prepare(file);
      if (!blob) { setError(t.error); continue; }
      try {
        const response = await fetch(`/api/invitations/${ref.id}/photos`, { method: "POST", headers: { "Content-Type": "image/jpeg", Authorization: `Bearer ${ref.token}` }, body: blob });
        if (response.status === 409) {
          const body = (await response.json().catch(() => ({}))) as { error?: string };
          setError(body.error === "gallery_full" ? t.full : t.locked);
          break;
        }
        if (!response.ok) { setError(t.error); continue; }
        const { photo } = (await response.json()) as { photo: InvitationPhoto };
        count += 1;
        setPhotos((current) => [...current, photo]);
        const url = URL.createObjectURL(blob);
        urls.current.push(url);
        setPreviews((current) => ({ ...current, [photo.id]: url }));
      } catch {
        setError(t.offline);
        break;
      }
    }
    setBusy(false);
    if (input.current) input.current.value = "";
  }

  async function remove(photo: InvitationPhoto) {
    const ref = await ensureServer();
    if (!ref) { setError(t.offline); return; }
    try {
      const response = await fetch(`/api/invitations/${ref.id}/photos?photo=${photo.id}`, { method: "DELETE", headers: { Authorization: `Bearer ${ref.token}` } });
      if (response.ok || response.status === 404) setPhotos((current) => current.filter((item) => item.id !== photo.id));
      else setError(t.error);
    } catch {
      setError(t.offline);
    }
  }

  return (
    <div className="guided-photos">
      <p className="guided-photos-label">{t.label} <span className="guided-optional">· {t.count.replace("{n}", String(photos.length)).replace("{max}", String(photoLimits.perInvitation))}</span></p>
      <ul className="guided-photos-grid">
        {photos.map((photo, index) => <li key={photo.id}>
          {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
          {previews[photo.id] ? <img src={previews[photo.id]} alt="" /> : <span className="guided-photos-blank" />}
          <button type="button" onClick={() => void remove(photo)} aria-label={`${t.remove} ${index + 1}`}>×</button>
        </li>)}
        {photos.length < photoLimits.perInvitation && <li className="guided-photos-add">
          <label className={busy ? "is-busy" : ""}>
            <input ref={input} type="file" accept="image/*" multiple disabled={busy} onChange={(event) => void upload(event.target.files)} />
            <span aria-hidden="true">{busy ? "…" : "+"}</span>
            <small>{busy ? t.uploading : t.add}</small>
          </label>
        </li>}
      </ul>
      <p className="guided-field-help">{t.help}</p>
      {error && <p className="guided-error" role="alert">{error}</p>}
    </div>
  );
}
