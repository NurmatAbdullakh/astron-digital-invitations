"use client";

import { useEffect, useState } from "react";
import { getWebApp, onTelegramReady } from "@/lib/telegram/webapp";
import { isKeyboardOpen, visibleHeight, type ViewportReading } from "@/lib/telegram/viewport";

const TEXT_FIELD = 'textarea, input:not([type]), input[type="text"], input[type="search"], input[type="tel"], input[type="email"], input[type="url"], input[type="number"]';

/**
 * Publishes the visible viewport as --app-h / --app-top and reports whether the keyboard is open.
 * Once the viewport settles, the focused field is scrolled into view.
 */
export function useKeyboardViewport() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const visual = window.visualViewport;
    const coarse = window.matchMedia("(pointer: coarse)");
    let settle = 0;
    let deferred = 0;

    function measure() {
      const app = getWebApp();
      // Pinch zoom also shrinks the visual viewport; it is not a keyboard.
      const zoomed = (visual?.scale ?? 1) > 1.01;
      const active = document.activeElement;
      const reading: ViewportReading = {
        innerHeight: window.innerHeight,
        visualHeight: zoomed ? undefined : visual?.height,
        telegramHeight: app?.viewportHeight,
        telegramStableHeight: app?.viewportStableHeight,
        coarsePointer: coarse.matches,
        textFocused: Boolean(active?.matches(TEXT_FIELD)),
      };
      root.style.setProperty("--app-h", `${visibleHeight(reading)}px`);
      root.style.setProperty("--app-top", `${zoomed ? 0 : visual?.offsetTop ?? 0}px`);
      setOpen(isKeyboardOpen(reading));
    }
    function reveal() {
      window.clearTimeout(settle);
      settle = window.setTimeout(() => {
        const active = document.activeElement;
        if (active?.matches("input, textarea")) active.scrollIntoView({ block: "nearest" });
      }, 250);
    }
    function update() { measure(); reveal(); }
    // activeElement is only right after the focus change has finished.
    function focusChanged() { window.clearTimeout(deferred); deferred = window.setTimeout(update); }

    let telegram = getWebApp();
    function watchTelegram() {
      telegram = getWebApp();
      telegram?.onEvent?.("viewportChanged", update);
      measure();
    }
    watchTelegram();
    const offReady = onTelegramReady(watchTelegram);
    visual?.addEventListener("resize", update);
    visual?.addEventListener("scroll", measure);
    window.addEventListener("resize", update);
    document.addEventListener("focusin", focusChanged);
    document.addEventListener("focusout", focusChanged);
    return () => {
      offReady();
      telegram?.offEvent?.("viewportChanged", update);
      visual?.removeEventListener("resize", update);
      visual?.removeEventListener("scroll", measure);
      window.removeEventListener("resize", update);
      document.removeEventListener("focusin", focusChanged);
      document.removeEventListener("focusout", focusChanged);
      window.clearTimeout(settle);
      window.clearTimeout(deferred);
      root.style.removeProperty("--app-h");
      root.style.removeProperty("--app-top");
    };
  }, []);

  return open;
}
