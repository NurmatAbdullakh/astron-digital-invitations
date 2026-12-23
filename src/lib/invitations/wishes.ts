// Guest book: short public wishes guests leave on an invitation.

export const wishLimits = { author: 80, message: 400, perInvitation: 500, shown: 100 } as const;

export type WishInput = { author: string; message: string };
export type Wish = WishInput & { id: string; createdAt: string };

const controlCharacters = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;

export type WishValidation = { ok: true; value: WishInput } | { ok: false; field: "body" | "author" | "message" };

export function validateWish(raw: unknown): WishValidation {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { ok: false, field: "body" };
  const input = raw as Record<string, unknown>;
  const author = typeof input.author === "string" ? input.author.replace(/\s+/g, " ").trim() : null;
  if (!author || author.length > wishLimits.author || controlCharacters.test(author)) return { ok: false, field: "author" };
  // Up to two blank lines in a row; longer gaps are squeezed.
  const message = typeof input.message === "string" ? input.message.replace(/\r\n?/g, "\n").replace(/\n{3,}/g, "\n\n").trim() : null;
  if (!message || message.length > wishLimits.message || controlCharacters.test(message)) return { ok: false, field: "message" };
  return { ok: true, value: { author, message } };
}
