// Guest answers to an invitation (RSVP). Shared by the public form and the API,
// which re-validates everything before it reaches PostgreSQL.

export const rsvpLimits = { name: 80, note: 300, partySize: 10 } as const;

export type RsvpInput = {
  name: string;
  attending: boolean;
  /** People coming, the guest included. 0 when not attending. */
  partySize: number;
  note: string;
};

export type RsvpValidation = { ok: true; value: RsvpInput } | { ok: false; field: keyof RsvpInput | "body" };

const controlCharacters = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;

export function validateRsvp(raw: unknown): RsvpValidation {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { ok: false, field: "body" };
  const input = raw as Record<string, unknown>;
  const name = typeof input.name === "string" ? input.name.trim() : null;
  if (!name || name.length > rsvpLimits.name || controlCharacters.test(name) || /[\r\n]/.test(name)) return { ok: false, field: "name" };
  if (typeof input.attending !== "boolean") return { ok: false, field: "attending" };
  const attending = input.attending;
  const partySize = attending ? input.partySize : 0;
  if (typeof partySize !== "number" || !Number.isInteger(partySize) || partySize < (attending ? 1 : 0) || partySize > rsvpLimits.partySize) {
    return { ok: false, field: "partySize" };
  }
  const note = input.note === undefined ? "" : typeof input.note === "string" ? input.note.trim() : null;
  if (note === null || note.length > rsvpLimits.note || controlCharacters.test(note)) return { ok: false, field: "note" };
  return { ok: true, value: { name, attending, partySize, note } };
}

export type RsvpResponse = RsvpInput & { id: string; createdAt: string; updatedAt: string };

export type RsvpSummary = { responses: number; attending: number; declined: number; guests: number };

export function summarizeRsvp(responses: Pick<RsvpResponse, "attending" | "partySize">[]): RsvpSummary {
  let attending = 0;
  let guests = 0;
  for (const response of responses) {
    if (!response.attending) continue;
    attending += 1;
    guests += response.partySize;
  }
  return { responses: responses.length, attending, declined: responses.length - attending, guests };
}
