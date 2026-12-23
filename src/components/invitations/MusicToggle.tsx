"use client";

import { useEffect, useRef, useState } from "react";
import type { InvitationMusicTheme } from "@/lib/invitations/draft";
import { InvitationMusic } from "@/lib/music/engine";

/**
 * Background music for the public invitation. Browsers only play sound after the
 * guest interacts, so it starts on the first tap (opening the envelope counts) and
 * a floating button turns it on and off. A guest who turns it off is not overruled.
 */
export default function MusicToggle({ theme, storageKey, labels }: { theme: InvitationMusicTheme; storageKey: string; labels: { on: string; off: string } }) {
  const [playing, setPlaying] = useState(false);
  const player = useRef<InvitationMusic | null>(null);
  const declined = useRef(false);

  useEffect(() => {
    const music = new InvitationMusic(theme);
    player.current = music;
    try { declined.current = window.sessionStorage.getItem(storageKey) === "off"; } catch { /* storage blocked */ }

    async function firstGesture(event: Event) {
      // The button handles its own clicks.
      if ((event.target as Element | null)?.closest?.(".music-toggle")) return;
      if (declined.current || music.playing) return;
      if (await music.start()) { setPlaying(true); removeListeners(); }
    }
    const events = ["pointerup", "keydown", "touchend"] as const;
    function removeListeners() { events.forEach((name) => document.removeEventListener(name, firstGesture, true)); }
    events.forEach((name) => document.addEventListener(name, firstGesture, true));

    function onVisibility() { void music.setHidden(document.visibilityState === "hidden"); }
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      removeListeners();
      document.removeEventListener("visibilitychange", onVisibility);
      music.close();
    };
  }, [theme, storageKey]);

  async function toggle() {
    const music = player.current;
    if (!music) return;
    if (music.playing) {
      music.stop(); setPlaying(false); declined.current = true;
      try { window.sessionStorage.setItem(storageKey, "off"); } catch { /* storage blocked */ }
      return;
    }
    declined.current = false;
    try { window.sessionStorage.removeItem(storageKey); } catch { /* storage blocked */ }
    setPlaying(await music.start());
  }

  return (
    <button type="button" className={`music-toggle ${playing ? "is-playing" : ""}`} onClick={() => void toggle()} aria-pressed={playing} aria-label={playing ? labels.off : labels.on} title={playing ? labels.off : labels.on}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V5l11-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="17" cy="16" r="3" /></svg>
      <span className="music-bars" aria-hidden="true"><i /><i /><i /></span>
    </button>
  );
}
