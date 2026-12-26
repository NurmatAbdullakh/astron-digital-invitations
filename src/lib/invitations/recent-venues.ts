// Venues this browser used before, offered again in the builder. Never leaves the device.

export type RecentVenue = { venue: string; address: string };

const key = "astron:recent-venues:v1";
const limit = 3;

export function readRecentVenues(storage: Storage = window.localStorage): RecentVenue[] {
  try {
    const value: unknown = JSON.parse(storage.getItem(key) ?? "[]");
    if (!Array.isArray(value)) return [];
    return value
      .filter((item): item is RecentVenue => typeof item?.venue === "string" && typeof item?.address === "string")
      .map(({ venue, address }) => ({ venue: venue.slice(0, 80), address: address.slice(0, 140) }))
      .slice(0, limit);
  } catch {
    return [];
  }
}

/** Puts the venue first; an entry without a name is not worth a chip. */
export function rememberVenue(venue: string, address: string, storage: Storage = window.localStorage) {
  const entry = { venue: venue.trim(), address: address.trim() };
  if (!entry.venue) return;
  const rest = readRecentVenues(storage).filter((item) => item.venue.toLowerCase() !== entry.venue.toLowerCase());
  try {
    storage.setItem(key, JSON.stringify([entry, ...rest].slice(0, limit)));
  } catch {
    // Storage blocked: there is just nothing to offer next time.
  }
}
