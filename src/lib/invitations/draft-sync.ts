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
