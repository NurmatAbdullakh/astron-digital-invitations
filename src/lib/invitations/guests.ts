// Guest list contract, shared by the owner's page and the API.

export const guestLimits = { name: 80, perRequest: 200, perInvitation: 1000 } as const;

export type InvitationGuest = {
  id: string;
  code: string;
  name: string;
  createdAt: string;
  reply: { attending: boolean; partySize: number } | null;
};

const controlCharacters = /[\u0000-\u001F\u007F]/;

/**
 * Turns pasted text or a list into guest names: one per line, trimmed, empty
 * lines and exact repeats dropped. Returns null when any name is unusable.
 */
export function parseGuestNames(raw: unknown): string[] | null {
  const lines = typeof raw === "string" ? raw.split(/\r?\n/) : Array.isArray(raw) ? raw : null;
  if (!lines) return null;
  const names: string[] = [];
  const seen = new Set<string>();
  for (const line of lines) {
    if (typeof line !== "string") return null;
    const name = line.replace(/\s+/g, " ").trim();
    if (!name) continue;
    if (name.length > guestLimits.name || controlCharacters.test(name)) return null;
    const key = name.toLocaleLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    names.push(name);
  }
  return names.length > 0 && names.length <= guestLimits.perRequest ? names : null;
}

export function guestLink(origin: string, locale: string, slug: string, code: string) {
  return `${origin}/${locale}/i/${slug}?g=${code}`;
}
