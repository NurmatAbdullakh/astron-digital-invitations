"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Script from "next/script";
import { usePathname, useRouter } from "next/navigation";
import { getWebApp, isTelegramLaunch, TELEGRAM_READY_EVENT } from "@/lib/telegram/webapp";

// The dark catalogue background (catalog-first.css).
const BACKGROUND = "#0d0b0a";
const noSubscription = () => () => undefined;
const ROOT = /^\/(?:(?:uz|ru|en)(?:\/templates)?)?\/?$/;

/** Mini App behaviour; does nothing outside Telegram. */
export default function TelegramBridge() {
  const pathname = usePathname();
  const router = useRouter();
  const [active, setActive] = useState(false);
  // Ordinary visitors never request telegram.org.
  const launched = useSyncExternalStore(noSubscription, () => isTelegramLaunch(window.location.hash, () => window.sessionStorage), () => false);

  function init() {
    const app = getWebApp();
    if (!app) return;
    app.ready();
    app.expand();
    if (app.isVersionAtLeast("6.9")) app.setHeaderColor(BACKGROUND);
    if (app.isVersionAtLeast("6.1")) app.setBackgroundColor(BACKGROUND);
    document.documentElement.dataset.tg = "";
    setActive(true);
    window.dispatchEvent(new Event(TELEGRAM_READY_EVENT));
  }

  useEffect(() => {
    const app = getWebApp();
    if (!active || !app?.isVersionAtLeast("6.1")) return;
    if (ROOT.test(pathname)) { app.BackButton.hide(); return; }
    const back = () => {
      // Opened straight on an inner page (e.g. the "My invitations" button): go to the catalogue.
      if (window.history.length > 1) window.history.back();
      else router.push(`/${pathname.split("/")[1]}/templates`);
    };
    app.BackButton.onClick(back);
    app.BackButton.show();
    return () => app.BackButton.offClick(back);
  }, [active, pathname, router]);

  useEffect(() => {
    const app = getWebApp();
    if (!active || !app) return;
    // External links leave through Telegram; new-tab links to our own site stay in the Mini App.
    function onClick(event: MouseEvent) {
      const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!app || !(anchor instanceof HTMLAnchorElement) || event.defaultPrevented || anchor.hasAttribute("download")) return;
      const url = new URL(anchor.href);
      if (url.protocol !== "https:" && url.protocol !== "http:") return;
      if (url.origin === window.location.origin) {
        if (anchor.target !== "_blank") return;
        event.preventDefault();
        router.push(`${url.pathname}${url.search}${url.hash}`);
        return;
      }
      event.preventDefault();
      if (url.hostname === "t.me" && app.isVersionAtLeast("6.1")) app.openTelegramLink(url.href);
      else app.openLink(url.href);
    }
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [active, router]);

  if (!launched) return null;
  return <Script src="https://telegram.org/js/telegram-web-app.js" strategy="afterInteractive" onReady={init} />;
}
