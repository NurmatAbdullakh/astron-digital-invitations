import { invitationLocales, offeredEventTypes, type InvitationEventType } from "./draft";
import { eventTypeNames } from "./invitation-copy";
import { showcaseType } from "./occasions";
import { invitationTemplates, type InvitationTemplateEntry } from "./templates";

// Lower case, ё as е, and no apostrophes: guests type o‘, o', oʻ or plain o.
const normalize = (value: string) => value.toLocaleLowerCase("ru").replace(/ё/g, "е").replace(/['`´ʻʼ‘’]/g, "");

/** `type` picks the sample on the card; `asked` is set only when the guest searched for that event. */
export type SearchHit = { template: InvitationTemplateEntry; type: InvitationEventType; asked?: InvitationEventType };

/** Every word must appear in the name, description or event types, in any of the three languages. */
export function searchTemplates(query: string): SearchHit[] {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  return invitationTemplates.flatMap((template: InvitationTemplateEntry) => {
    const recommended = offeredEventTypes.filter((type) => (template.recommendedFor as readonly InvitationEventType[]).includes(type));
    const typeText = (type: InvitationEventType) => normalize(invitationLocales.map((lang) => eventTypeNames[lang][type]).join(" "));
    const text = [...invitationLocales.flatMap((lang) => [template.name[lang], template.description[lang]].map(normalize)), ...recommended.map(typeText)].join(" ");
    if (!words.every((word) => text.includes(word))) return [];
    // A searched event type decides which sample the card shows.
    const asked = recommended.find((type) => words.some((word) => word.length > 1 && typeText(type).includes(word)));
    return [{ template, type: asked ?? showcaseType(template), asked }];
  });
}
