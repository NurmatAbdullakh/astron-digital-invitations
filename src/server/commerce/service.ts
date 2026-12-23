import "server-only";

import type { InvitationLocale } from "@/lib/invitations/draft";
import { getDatabasePool, withDatabaseTransaction } from "@/server/db/pool";
import { findByAccess } from "@/server/invitations/repository";
import { hashAccessToken } from "@/server/invitations/secrets";
import { buildClickPayUrl } from "./click";
import { getTrialConfig } from "@/server/invitations/trial-config";
import { availableProviders, getCommerceConfig, type ProviderId } from "./config";
import { latestOrderForInvitation, startCheckout, type CustomerContact } from "./orders";
import { buildPaymeCheckoutUrl } from "./payme";

export function checkoutOffer() {
  const config = getCommerceConfig();
  const providers = availableProviders(config);
  const trial = getTrialConfig();
  return {
    available: providers.length > 0, priceMinor: providers.length ? config.priceMinor : null, currency: config.currency, providers,
    // The trial only makes sense when there is something to pay for afterwards.
    trialDays: providers.length && trial ? trial.days : 0, trialGuests: providers.length && trial ? trial.guestLimit : 0,
  };
}

export type GuestCheckout =
  | { kind: "ok"; orderNumber: string; amountMinor: number; payUrl: string }
  | { kind: "unavailable" | "not_found" | "incomplete" | "already_paid" };

export async function beginGuestCheckout(invitationId: string, accessToken: string, provider: ProviderId, contact: CustomerContact): Promise<GuestCheckout> {
  const config = getCommerceConfig();
  if (config.priceMinor === null || config.siteUrl === null || !availableProviders(config).includes(provider)) return { kind: "unavailable" };
  const siteUrl = config.siteUrl;
  const priceMinor = config.priceMinor;
  const result = await withDatabaseTransaction((db) =>
    startCheckout(db, { invitationId, tokenHash: hashAccessToken(accessToken), contact, priceMinor, currency: config.currency }),
  );
  if (result.kind !== "ok") return result;

  const { order, locale } = result;
  const returnUrl = `${siteUrl}/${locale}/order/${invitationId}`;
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
