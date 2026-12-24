import type { InvitationDraftInput, InvitationDetails } from "./draft";

// Browser side of the guest draft API. The guest's access token lives only in
// this browser's localStorage and is sent in the Authorization header, never in a URL.

export type ServerDraftRef = { id: string; token: string };
export type SyncOutcome = "saved" | "offline" | "locked" | "lost";

export function serverRefKey(draftKey: string) {
  return `${draftKey}:server`;
}

export function readServerRef(key: string): ServerDraftRef | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<ServerDraftRef>;
    return typeof value.id === "string" && typeof value.token === "string" ? { id: value.id, token: value.token } : null;
  } catch {
    return null;
  }
}

function writeServerRef(key: string, ref: ServerDraftRef | null) {
  try {
    if (ref) window.localStorage.setItem(key, JSON.stringify(ref));
    else window.localStorage.removeItem(key);
  } catch {
    // Storage blocked: the draft still syncs for this session.
  }
}

/** Creates the server draft on first save, then keeps it updated. Never throws. */
export async function syncDraft(key: string, draft: InvitationDraftInput): Promise<SyncOutcome> {
  const ref = readServerRef(key);
  try {
    if (ref) {
      const response = await fetch(`/api/invitations/${ref.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${ref.token}` },
        body: JSON.stringify(draft),
        cache: "no-store",
      });
      if (response.ok) return "saved";
      if (response.status === 409) return "locked";
      if (response.status === 404) {
        // Token expired or draft removed: start a fresh server draft from the local copy.
        writeServerRef(key, null);
        return syncDraft(key, draft);
      }
      return "offline";
    }
    const response = await fetch("/api/invitations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draft),
      cache: "no-store",
    });
    if (!response.ok) return "offline";
    const created = (await response.json()) as { id?: unknown; accessToken?: unknown };
    if (typeof created.id !== "string" || typeof created.accessToken !== "string") return "offline";
    writeServerRef(key, { id: created.id, token: created.accessToken });
    return "saved";
  } catch {
    return "offline";
  }
}

// --- Checkout ---------------------------------------------------------------

export type CheckoutOffer = { available: boolean; priceMinor: number | null; currency: string; providers: Array<"click" | "payme" | "manual"> };

export async function loadCheckoutOffer(): Promise<CheckoutOffer | null> {
  try {
    const response = await fetch("/api/checkout", { cache: "no-store" });
    return response.ok ? ((await response.json()) as CheckoutOffer) : null;
  } catch {
    return null;
  }
}

/** The order page finds the guest's token by invitation id; it stays in this browser only. */
export function accessKey(invitationId: string) {
  return `astron:invitation-access:${invitationId}`;
}

export function readAccessToken(invitationId: string) {
  try {
    return window.localStorage.getItem(accessKey(invitationId));
  } catch {
    return null;
  }
}

export type CheckoutStart =
  | { ok: true; invitationId: string; payUrl: string; manual: boolean }
  | { ok: false; reason: "phone" | "incomplete" | "paid" | "unavailable" | "offline" };

/** Saves the latest draft, opens an order at the server price and returns the payment link. */
export async function startCheckout(key: string, draft: InvitationDraftInput, provider: "click" | "payme" | "manual", phone: string): Promise<CheckoutStart> {
  const saved = await syncDraft(key, draft);
  if (saved !== "saved" && saved !== "locked") return { ok: false, reason: "offline" };
  const ref = readServerRef(key);
  if (!ref) return { ok: false, reason: "offline" };
  try {
    window.localStorage.setItem(accessKey(ref.id), ref.token);
  } catch {
    // Without storage the order page cannot show the result on return; payment still works.
  }
  try {
    const response = await fetch(`/api/invitations/${ref.id}/checkout`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${ref.token}` },
      body: JSON.stringify({ provider, contact: { phone } }),
      cache: "no-store",
    });
    if (response.status === 201) {
      const body = (await response.json()) as { payUrl?: unknown; manual?: unknown };
      return typeof body.payUrl === "string" ? { ok: true, invitationId: ref.id, payUrl: body.payUrl, manual: body.manual === true } : { ok: false, reason: "offline" };
    }
    if (response.status === 409) return { ok: false, reason: "paid" };
    if (response.status === 422) {
      const body = (await response.json().catch(() => ({}))) as { field?: string; error?: string };
      return { ok: false, reason: body.error === "invitation_incomplete" ? "incomplete" : "phone" };
    }
    if (response.status === 503) {
      const body = (await response.json().catch(() => ({}))) as { error?: string };
      return { ok: false, reason: body.error === "checkout_unavailable" ? "unavailable" : "offline" };
    }
    return { ok: false, reason: "offline" };
  } catch {
    return { ok: false, reason: "offline" };
  }
}

export type GuestStatus = {
  status: "draft" | "pending_payment" | "paid" | "published" | "cancelled";
  locale: "uz" | "ru" | "en";
  eventType: string;
  templateId: string;
  publicSlug: string | null;
  details: InvitationDetails;
  order: { orderNumber: string; status: string; amountMinor: number; currency: string; paidAt: string | null } | null;
};

export async function loadGuestStatus(invitationId: string, token: string): Promise<GuestStatus | "not_found" | null> {
  try {
    const response = await fetch(`/api/invitations/${invitationId}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
    if (response.status === 404) return "not_found";
    return response.ok ? ((await response.json()) as GuestStatus) : null;
  } catch {
    return null;
  }
}

export function formatSum(amountMinor: number, locale: "uz" | "ru" | "en") {
  const sum = new Intl.NumberFormat(locale === "en" ? "en-US" : "ru-RU", { maximumFractionDigits: 2 }).format(amountMinor / 100);
  return locale === "en" ? `${sum} UZS` : locale === "ru" ? `${sum} сум` : `${sum} so‘m`;
}

// --- Reopening the builder ----------------------------------------------------

export type BuilderAction = "reuse" | "new" | "ask";

/**
 * What the builder does with the invitation this browser already has for a combination.
 * An unknown answer (offline, expired) keeps it: syncDraft deals with a missing one.
 */
export function builderAction(ref: ServerDraftRef | null, status: GuestStatus["status"] | "not_found" | null): BuilderAction {
  if (!ref || status === null || status === "not_found" || status === "draft") return "reuse";
  return status === "pending_payment" ? "ask" : "new";
}

/**
 * Frees the combination for a new draft. The old invitation keeps its access token,
 * so it stays in "My invitations". Returns false when storage refuses the token.
 */
export function detachInvitation(draftKey: string, ref: ServerDraftRef) {
  try {
    window.localStorage.setItem(accessKey(ref.id), ref.token);
    window.localStorage.removeItem(serverRefKey(draftKey));
    window.localStorage.removeItem(draftKey);
    return true;
  } catch {
    return false;
  }
}
