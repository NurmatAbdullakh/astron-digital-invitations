import "server-only";

import { withDatabaseTransaction, getDatabasePool } from "@/server/db/pool";
import { findByAccess } from "@/server/invitations/repository";
import { hashAccessToken } from "@/server/invitations/secrets";
import { getManualConfig } from "./config";
import { getReceiptExtractor } from "./extractor";
import { readReceiptFile } from "./files";
import { decide, decisionLog, guestManualView, receiptFile, recordCardNumberCopy, reviewQueue, submitReceipt, type Decision } from "./payments";

const owns = async (invitationId: string, token: string) =>
  Boolean(await findByAccess(getDatabasePool(), invitationId, hashAccessToken(token)));

export async function guestManualStatus(invitationId: string, token: string) {
  if (!(await owns(invitationId, token))) return null;
  const config = getManualConfig();
  return withDatabaseTransaction((db) => guestManualView(db, invitationId, Boolean(config?.testMode)));
}

export async function guestRecordCardCopy(invitationId: string, token: string) {
  const config = getManualConfig();
  if (!config?.testMode) return { kind: "unavailable" as const };
  if (!(await owns(invitationId, token))) return { kind: "not_found" as const };
  const result = await withDatabaseTransaction((db) => recordCardNumberCopy(db, invitationId));
  return result === "not_found" ? { kind: "not_found" as const }
    : result === "not_accepting" ? { kind: "not_accepting" as const }
    : { kind: "ok" as const, status: result };
}

export async function guestSubmitReceipt(invitationId: string, token: string, bytes: Buffer) {
  const config = getManualConfig();
  if (!config) return { kind: "unavailable" as const };
  if (!(await owns(invitationId, token))) return { kind: "not_found" as const };
  return submitReceipt(
    { run: withDatabaseTransaction, extractor: getReceiptExtractor(), uploadDir: config.uploadDir, cardNumber: config.cardNumber, testMode: config.testMode },
    invitationId,
    bytes,
  );
}

/**
 * What the order page needs for a manual transfer: card details while the payment is open,
 * `card: null` once it was delivered (the page keeps the step frame), null for other orders.
 */
export async function manualInstructions(invitationId: string) {
  const config = getManualConfig();
  if (!config) return null;
  const view = await withDatabaseTransaction((db) => guestManualView(db, invitationId, config.testMode));
  if (!view || view.status === "expired" || view.status === "cancelled") return null;
  if (view.status === "approved" || view.status === "test_delivered") return { card: null };
  const { cardNumber, cardHolder, bank, testMode } = config;
  return { card: { cardNumber, cardHolder, bank, testMode, orderNumber: view.orderNumber, amountMinor: view.amountMinor } };
}

export const adminReviewQueue = () => reviewQueue(getDatabasePool());
export const adminDecisionLog = () => decisionLog(getDatabasePool());
export const adminDecide = (decision: Decision) => withDatabaseTransaction((db) => decide(db, decision));

export async function adminReceiptImage(receiptId: string) {
  // Readable even after manual payment is switched off.
  const dir = process.env.MANUAL_PAYMENT_UPLOAD_DIR?.trim() || (process.env.NODE_ENV === "production" ? "" : ".data/receipts");
  const file = dir ? await receiptFile(getDatabasePool(), receiptId) : null;
  return file ? { bytes: await readReceiptFile(dir, file.file_name), mime: file.mime } : null;
}
