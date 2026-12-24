// Client helpers for the Telegram Mini App. Everything falls back to normal browser behaviour.

export type TelegramWebApp = {
  initData: string;
  /** Unverified: good for UI hints such as the language, never for anything else. */
  initDataUnsafe?: { start_param?: string; user?: { language_code?: string } };
  viewportHeight?: number;
  viewportStableHeight?: number;
  isVerticalSwipesEnabled?: boolean;
  disableVerticalSwipes?(): void;
  enableClosingConfirmation?(): void;
  disableClosingConfirmation?(): void;
  onEvent?(event: "viewportChanged", callback: () => void): void;
  offEvent?(event: "viewportChanged", callback: () => void): void;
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

const LAUNCH_FLAG = "astron.tg";

/**
 * Whether Telegram opened this tab: its launch parameters are in the URL hash on the first page,
 * and the session flag keeps the answer through later navigation and reloads.
 */
export function isTelegramLaunch(hash: string, storage: () => Pick<Storage, "getItem" | "setItem">) {
  const launched = /[#&?]tgWebApp(Data|Platform)=/.test(hash);
  try {
    if (launched) storage().setItem(LAUNCH_FLAG, "1");
    return launched || storage().getItem(LAUNCH_FLAG) === "1";
  } catch {
    return launched;
  }
}

/** Fired by TelegramBridge once the script has loaded. */
export const TELEGRAM_READY_EVENT = "astron:tg-ready";

export function onTelegramReady(callback: () => void) {
  window.addEventListener(TELEGRAM_READY_EVENT, callback);
  return () => window.removeEventListener(TELEGRAM_READY_EVENT, callback);
}

/** A public bot username (without @), or "" when unset or malformed. */
export function botUsername(value: string | undefined) {
  const name = value?.trim().replace(/^@/, "") ?? "";
  return /^[A-Za-z0-9_]{5,32}$/.test(name) ? name : "";
}

/** The bridge only when the page really runs inside Telegram (the script defines the object everywhere). */
export function getWebApp(): TelegramWebApp | undefined {
  if (typeof window === "undefined") return undefined;
  const app = window.Telegram?.WebApp;
  return app?.initData ? app : undefined;
}

/** Swiping down must scroll, not close the Mini App (Bot API 7.7+). */
export function disableSwipes(app: TelegramWebApp) {
  if (app.isVersionAtLeast("7.7")) app.disableVerticalSwipes?.();
}

/** Clients that cannot block the swipe ask before closing instead (6.2 – 7.6). Returns the undo. */
export function confirmClosing(app: TelegramWebApp | undefined) {
  if (!app || app.isVersionAtLeast("7.7") || !app.isVersionAtLeast("6.2")) return undefined;
  app.enableClosingConfirmation?.();
  return () => app.disableClosingConfirmation?.();
}

// Telegram BackButton: an open sheet or an inner builder step takes it over from the bridge.
const backHandlers: (() => void)[] = [];
const backListeners = new Set<() => void>();
const backChanged = () => backListeners.forEach((listener) => listener());

export function pushBackHandler(handler: () => void) {
  backHandlers.push(handler);
  backChanged();
  return () => {
    const index = backHandlers.lastIndexOf(handler);
    if (index >= 0) backHandlers.splice(index, 1);
    backChanged();
  };
}
export const topBackHandler = () => backHandlers.at(-1);
export function subscribeBackHandlers(listener: () => void) {
  backListeners.add(listener);
  return () => void backListeners.delete(listener);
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
