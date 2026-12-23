import type { InvitationDraftInput, InvitationDetails } from "./draft";

// Browser side of the guest draft API. The guest's access token lives only in
// this browser's localStorage and is sent in the Authorization header, never in a URL.

export type ServerDraftRef = { id: string; token: string };
export type SyncOutcome = "saved" | "offline" | "locked" | "expired" | "incomplete" | "trialDate" | "lost";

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
      if (response.status === 409) {
        const body = (await response.json().catch(() => ({}))) as { reason?: string };
        return body.reason === "window" ? "expired" : body.reason === "trial_date" ? "trialDate" : "locked";
      }
      // A published invitation must keep its names and date; the edit is kept locally.
      if (response.status === 422) return "incomplete";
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

/** Loads the server copy when this browser has no local draft (e.g. storage was trimmed). */
export async function loadServerDraft(key: string): Promise<InvitationDetails | null> {
  const ref = readServerRef(key);
  if (!ref) return null;
  try {
    const response = await fetch(`/api/invitations/${ref.id}`, { headers: { Authorization: `Bearer ${ref.token}` }, cache: "no-store" });
    if (response.status === 404) {
      writeServerRef(key, null);
      return null;
    }
    if (!response.ok) return null;
    const body = (await response.json()) as { details?: InvitationDetails };
    return body.details ?? null;
  } catch {
    return null;
  }
}

// --- Checkout ---------------------------------------------------------------

export type CheckoutOffer = { available: boolean; priceMinor: number | null; currency: string; providers: Array<"click" | "payme">; trialDays?: number; trialGuests?: number };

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

/** Forgets this browser's link to a server draft, so the builder starts a new invitation. */
export function forgetServerDraft(key: string) {
  writeServerRef(key, null);
}

export function readAccessToken(invitationId: string) {
  try {
    return window.localStorage.getItem(accessKey(invitationId));
  } catch {
    return null;
  }
}

export type CheckoutStart =
  | { ok: true; invitationId: string; payUrl: string }
  | { ok: false; reason: "phone" | "incomplete" | "paid" | "unavailable" | "offline" };

/** Saves the latest draft, opens an order at the server price and returns the payment link. */
export async function startCheckout(key: string, draft: InvitationDraftInput, provider: "click" | "payme", phone: string): Promise<CheckoutStart> {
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
      const body = (await response.json()) as { payUrl?: unknown };
      return typeof body.payUrl === "string" ? { ok: true, invitationId: ref.id, payUrl: body.payUrl } : { ok: false, reason: "offline" };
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
  /** Free trial end, when one was started; the link works until then without payment. */
  trialEndsAt?: string | null;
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

export type TrialStart =
  | { ok: true; publicSlug: string; trialEndsAt: string }
  | { ok: false; reason: "incomplete" | "too_soon" | "used" | "paid" | "unavailable" | "offline" };

/** Saves the latest draft, then starts its free trial. */
export async function startTrial(key: string, draft: InvitationDraftInput): Promise<TrialStart> {
  const saved = await syncDraft(key, draft);
  if (saved !== "saved") return { ok: false, reason: saved === "locked" ? "paid" : "offline" };
  const ref = readServerRef(key);
  if (!ref) return { ok: false, reason: "offline" };
  try { window.localStorage.setItem(accessKey(ref.id), ref.token); } catch { /* the order page then cannot find it */ }
  try {
    const response = await fetch(`/api/invitations/${ref.id}/trial`, { method: "POST", headers: { Authorization: `Bearer ${ref.token}` }, cache: "no-store" });
    const body = (await response.json().catch(() => ({}))) as { publicSlug?: string; trialEndsAt?: string; error?: string };
    if (response.ok && body.publicSlug && body.trialEndsAt) return { ok: true, publicSlug: body.publicSlug, trialEndsAt: body.trialEndsAt };
    if (body.error === "invitation_incomplete") return { ok: false, reason: "incomplete" };
    if (body.error === "event_too_soon") return { ok: false, reason: "too_soon" };
    if (body.error === "trial_used") return { ok: false, reason: "used" };
    if (body.error === "already_paid") return { ok: false, reason: "paid" };
    if (body.error === "trial_unavailable") return { ok: false, reason: "unavailable" };
    return { ok: false, reason: "offline" };
  } catch {
    return { ok: false, reason: "offline" };
  }
}

export function formatSum(amountMinor: number, locale: "uz" | "ru" | "en") {
  const sum = new Intl.NumberFormat(locale === "en" ? "en-US" : "ru-RU", { maximumFractionDigits: 2 }).format(amountMinor / 100);
  return locale === "en" ? `${sum} UZS` : locale === "ru" ? `${sum} сум` : `${sum} so‘m`;
}
