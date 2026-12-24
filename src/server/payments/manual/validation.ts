import type { ReceiptFields } from "./extractor";

export const flagLabels = {
  extraction_unavailable: "Автоматическое распознавание выключено",
  extraction_failed: "Распознавание не удалось",
  amount_missing: "Сумма не прочитана",
  amount_mismatch: "Сумма не совпадает с заказом",
  currency_mismatch: "Другая валюта",
  recipient_missing: "Карта получателя не прочитана",
  recipient_mismatch: "Карта получателя не наша",
  transaction_id_missing: "Номер операции не прочитан",
  status_not_success: "Чек не подтверждает успешный перевод",
  duplicate_transaction: "Номер операции уже встречался в другом заказе",
  duplicate_image: "Этот же файл уже загружали для другого заказа",
} as const;

export type Flag = keyof typeof flagLabels;

export function normalizeTransactionId(value: string | null) {
  const normalized = value?.replace(/\s/g, "").toUpperCase().slice(0, 120);
  return normalized || null;
}

/** Compares what was read with the order. An empty list is NOT an approval. */
export function validateReceipt(fields: ReceiptFields, expected: { amountMinor: number; currency: string; cardNumber: string }): Flag[] {
  const flags: Flag[] = [];
  if (fields.amount === null) flags.push("amount_missing");
  else if (Math.round(fields.amount * 100) !== expected.amountMinor) flags.push("amount_mismatch");
  if (fields.currency && fields.currency.toUpperCase() !== expected.currency) flags.push("currency_mismatch");
  // Receipts mask the middle of the card; only the visible last four digits are comparable.
  const last4 = fields.recipient_card?.replace(/[\s-]/g, "").match(/\d{4}$/)?.[0];
  if (!last4) flags.push("recipient_missing");
  else if (last4 !== expected.cardNumber.slice(-4)) flags.push("recipient_mismatch");
  if (!normalizeTransactionId(fields.transaction_id)) flags.push("transaction_id_missing");
  if (fields.status !== "success") flags.push("status_not_success");
  return flags;
}
