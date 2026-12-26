import type { InvitationEventType, InvitationLocale } from "@/lib/invitations/draft";

/** Editorial v2: the "magazine name" on the cover, one short word per event type (spec §10.8). */
export const mastheads: Record<InvitationEventType, Record<InvitationLocale, string>> = {
  wedding: { uz: "NIKOH", ru: "СОЮЗ", en: "VOWS" },
  birthday: { uz: "BAYRAM", ru: "ПОВОД", en: "CHEERS" },
  family: { uz: "OILA", ru: "СЕМЬЯ", en: "HOME" },
  corporate: { uz: "KECHA", ru: "ВЕЧЕР", en: "GALA" },
  graduation: { uz: "FINAL", ru: "ФИНАЛ", en: "FINALE" },
  newyear: { uz: "YANGI YIL", ru: "ПОЛНОЧЬ", en: "MIDNIGHT" },
  genderparty: { uz: "SURPRIZ", ru: "СЮРПРИЗ", en: "REVEAL" },
};

/** The round sticker on the cover: short enough for a 94 px burst. */
export const stickers: Record<InvitationLocale, string> = { uz: "Kutamiz!", ru: "Ждём вас!", en: "Join us!" };
