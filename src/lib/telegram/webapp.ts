// Client helpers for the Telegram Mini App. Everything falls back to normal browser behaviour.

export type TelegramWebApp = {
  initData: string;
  ready(): void;
  expand(): void;
  isVersionAtLeast(version: string): boolean;
  setHeaderColor(color: string): void;
  setBackgroundColor(color: string): void;
  openLink(url: string): void;
  openTelegramLink(url: string): void;
  BackButton: { show(): void; hide(): void; onClick(callback: () => void): void; offClick(callback: () => void): void };
};

declare global {
  interface Window {
    Telegram?: { WebApp?: TelegramWebApp };
  }
}

/** The bridge only when the page really runs inside Telegram (the script defines the object everywhere). */
export function getWebApp(): TelegramWebApp | undefined {
  if (typeof window === "undefined") return undefined;
  const app = window.Telegram?.WebApp;
  return app?.initData ? app : undefined;
}

/** Leaves the site: the system browser inside Telegram (returns true), normal navigation otherwise. */
export function openExternal(url: string) {
  const app = getWebApp();
  if (!app) { window.location.assign(url); return false; }
  app.openLink(url);
  return true;
}

export function telegramShareUrl(url: string, text: string) {
  return `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
}
