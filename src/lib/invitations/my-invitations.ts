import { invitationEventTypes, invitationLocales, type InvitationDetails, type InvitationEventType, type InvitationLocale } from "./draft";
import { accessKey, readServerRef, serverRefKey, type ServerDraftRef } from "./draft-sync";
import { isInvitationTemplateId, type InvitationTemplateId } from "./templates";

// What this browser remembers about the invitations made in it (no accounts).

export type DeviceInvitation = {
  key: string;
  ref: ServerDraftRef | null;
  /** The builder's local copy; null when only the payment token is left. */
  local: { locale: InvitationLocale; eventType: InvitationEventType; templateId: InvitationTemplateId; details: InvitationDetails } | null;
};

const draftPrefix = "astron:invitation-draft:v2:";

function parseDraft(draftKey: string, raw: string | null): DeviceInvitation["local"] {
  const [locale, eventType, templateId] = draftKey.slice(draftPrefix.length).split(":");
  if (!invitationLocales.includes(locale as InvitationLocale) || !invitationEventTypes.includes(eventType as InvitationEventType) || !isInvitationTemplateId(templateId)) return null;
  let value: Record<string, unknown> = {};
  try {
    value = (JSON.parse(raw ?? "{}") ?? {}) as Record<string, unknown>;
  } catch {
    // A damaged local copy still has a server draft to show.
  }
  const text = (name: string) => (typeof value[name] === "string" ? (value[name] as string) : "");
  return {
    locale: locale as InvitationLocale,
    eventType: eventType as InvitationEventType,
    templateId,
    details: { title: text("title"), hosts: text("hosts"), date: text("date"), time: text("time"), venue: text("venue"), address: text("address"), message: text("message"), ...(text("subtype") ? { subtype: text("subtype") } : {}), ...(text("age") ? { age: text("age") } : {}) },
  };
}

/** Reads the builder's drafts and the order tokens, one entry per invitation. */
export function listDeviceInvitations(storage: Storage = window.localStorage): DeviceInvitation[] {
  const keys = Array.from({ length: storage.length }, (_, i) => storage.key(i)!);
  const draftKeys = new Set(keys.filter((key) => key.startsWith(draftPrefix)).map((key) => key.replace(/:server$/, "")));
  const found: DeviceInvitation[] = [];
  const seen = new Set<string>();
  for (const draftKey of draftKeys) {
    const ref = readServerRef(serverRefKey(draftKey));
    const local = parseDraft(draftKey, storage.getItem(draftKey));
    if (ref) seen.add(ref.id);
    // An untouched local copy without a server draft is not an invitation yet.
    if (ref || local?.details.hosts.trim()) found.push({ key: ref?.id ?? draftKey, ref, local });
  }
  const orderPrefix = accessKey("");
  for (const key of keys) {
    if (!key.startsWith(orderPrefix)) continue;
    const id = key.slice(orderPrefix.length);
    const token = storage.getItem(key);
    if (token && !seen.has(id)) found.push({ key: id, ref: { id, token }, local: null });
  }
  return found;
}
