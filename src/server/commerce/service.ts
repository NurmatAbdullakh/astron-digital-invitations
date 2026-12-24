import "server-only";

import type { InvitationLocale } from "@/lib/invitations/draft";
import { getDatabasePool, withDatabaseTransaction } from "@/server/db/pool";
import { findByAccess } from "@/server/invitations/repository";
import { hashAccessToken } from "@/server/invitations/secrets";
import { dropIdleManualPayment, ensureManualPayment } from "@/server/payments/manual/payments";
import { buildClickPayUrl } from "./click";
import { availableProviders, getCommerceConfig, type ProviderId } from "./config";
import { latestOrderForInvitation, startCheckout, type CustomerContact } from "./orders";
import { buildPaymeCheckoutUrl } from "./payme";

export function checkoutOffer() {
  const config = getCommerceConfig();
  const providers = availableProviders(config);
  return { available: providers.length > 0, priceMinor: providers.length ? config.priceMinor : null, currency: config.currency, providers };
}

export type GuestCheckout =
  | { kind: "ok"; orderNumber: string; amountMinor: number; payUrl: string; manual?: true }
  | { kind: "unavailable" | "not_found" | "incomplete" | "already_paid" };

export async function beginGuestCheckout(invitationId: string, accessToken: string, provider: ProviderId, contact: CustomerContact): Promise<GuestCheckout> {
  const config = getCommerceConfig();
  if (config.priceMinor === null || config.siteUrl === null || !availableProviders(config).includes(provider)) return { kind: "unavailable" };
  const siteUrl = config.siteUrl;
  const priceMinor = config.priceMinor;
  let onOrderPage = false;
  const result = await withDatabaseTransaction(async (db) => {
    const opened = await startCheckout(db, { invitationId, tokenHash: hashAccessToken(accessToken), contact, priceMinor, currency: config.currency });
    if (opened.kind !== "ok") return opened;
    if (provider === "manual") {
      await ensureManualPayment(db, opened.order.id);
      onOrderPage = true;
    } else {
      // A receipt under review must not be followed by a second charge.
      onOrderPage = (await dropIdleManualPayment(db, opened.order.id)) === "in_review";
    }
    return opened;
  });
  if (result.kind !== "ok") return result;

  const { order, locale } = result;
  const returnUrl = `${siteUrl}/${locale}/order/${invitationId}`;
  if (onOrderPage) return { kind: "ok", orderNumber: order.orderNumber, amountMinor: order.amountMinor, payUrl: `/${locale}/order/${invitationId}`, manual: true };
  const payUrl = provider === "payme"
    ? buildPaymeCheckoutUrl(config.payme!, order.orderNumber, order.amountMinor, returnUrl, locale as InvitationLocale)
    : buildClickPayUrl(config.click!, order.orderNumber, order.amountMinor, returnUrl);
  return { kind: "ok", orderNumber: order.orderNumber, amountMinor: order.amountMinor, payUrl };
}

/** Draft plus checkout state for the guest who holds the token. */
export async function getGuestInvitationStatus(invitationId: string, accessToken: string) {
  const db = getDatabasePool();
  const record = await findByAccess(db, invitationId, hashAccessToken(accessToken));
  if (!record) return null;
  const order = await latestOrderForInvitation(db, invitationId);
  return { record, order };
}

export function runInTransaction<T>(operation: Parameters<typeof withDatabaseTransaction<T>>[0]) {
  return withDatabaseTransaction(operation);
}
