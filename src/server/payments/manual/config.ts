// Manual card transfer configuration. Server-only values: the card is never a client constant.
import type { Env } from "@/server/commerce/config";
import { getAdminCredentials } from "@/server/admin/auth";

export type ManualConfig = {
  cardNumber: string;
  cardHolder: string;
  bank: string | null;
  uploadDir: string;
};

/** Fails closed: production review mode requires an admin; test mode is explicitly opt-in. */
export function getManualConfig(env: Env = process.env): ManualConfig | null {
  if (env.MANUAL_PAYMENT_ENABLED?.trim() !== "true" || !getAdminCredentials(env)) return null;
  const cardNumber = (env.MANUAL_PAYMENT_CARD_NUMBER ?? "").replace(/\s/g, "");
  const cardHolder = env.MANUAL_PAYMENT_CARD_HOLDER?.trim();
  const uploadDir = env.MANUAL_PAYMENT_UPLOAD_DIR?.trim() || (env.NODE_ENV === "production" ? "" : ".data/receipts");
  if (!/^\d{16,19}$/.test(cardNumber) || !cardHolder || !uploadDir) return null;
  return { cardNumber, cardHolder, bank: env.MANUAL_PAYMENT_BANK?.trim() || null, uploadDir };
}
