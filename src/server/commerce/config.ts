// Checkout configuration from the environment. Everything fails closed: with no
// approved price or no merchant credentials, that provider (or checkout) is off.

import { getManualConfig, type ManualConfig } from "@/server/payments/manual/config";

export type PaymeConfig = { merchantId: string; key: string; checkoutUrl: string; accountField: string };
export type ClickConfig = { serviceId: string; merchantId: string; secretKey: string; payUrl: string };
export type CommerceConfig = {
  priceMinor: number | null;
  currency: "UZS";
  payme: PaymeConfig | null;
  click: ClickConfig | null;
  manual: ManualConfig | null;
  /** New checkouts through Click/Payme (ONLINE_PROVIDERS_ENABLED=true). Callbacks of existing orders work either way. */
  onlineProviders: boolean;
  /** Absolute origin for provider return links; null disables checkout. */
  siteUrl: string | null;
};

export type Env = Record<string, string | undefined>;

const MAX_PRICE_UZS = 10_000_000;

function text(env: Env, key: string) {
  const value = env[key]?.trim();
  return value ? value : null;
}

/** INVITATION_PRICE_UZS is whole sum (e.g. 49000); stored as tiyin (×100), the unit Payme uses. */
export function parsePriceMinor(value: string | null): number | null {
  if (!value || !/^\d+$/.test(value)) return null;
  const sum = Number(value);
  if (!Number.isSafeInteger(sum) || sum < 1000 || sum > MAX_PRICE_UZS) return null;
  return sum * 100;
}

function httpsUrl(value: string, allowHttp: boolean) {
  try {
    const url = new URL(value);
    const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    if (url.protocol === "https:" || ((allowHttp || local) && url.protocol === "http:")) return url.toString().replace(/\/$/, "");
  } catch {
    // fall through
  }
  return null;
}

export function getCommerceConfig(env: Env = process.env): CommerceConfig {
  const production = env.NODE_ENV === "production";
  const siteValue = text(env, "NEXT_PUBLIC_SITE_URL");
  const siteUrl = siteValue ? httpsUrl(siteValue, !production) : production ? null : "http://localhost:3000";

  const paymeMerchant = text(env, "PAYME_MERCHANT_ID");
  const paymeKey = text(env, "PAYME_KEY");
  const paymeCheckout = httpsUrl(text(env, "PAYME_CHECKOUT_URL") ?? "https://checkout.paycom.uz", false);
  const payme = paymeMerchant && paymeKey && paymeCheckout
    ? { merchantId: paymeMerchant, key: paymeKey, checkoutUrl: paymeCheckout, accountField: text(env, "PAYME_ACCOUNT_FIELD") ?? "order_id" }
    : null;

  const clickService = text(env, "CLICK_SERVICE_ID");
  const clickMerchant = text(env, "CLICK_MERCHANT_ID");
  const clickSecret = text(env, "CLICK_SECRET_KEY");
  const clickPayUrl = httpsUrl(text(env, "CLICK_PAY_URL") ?? "https://my.click.uz/services/pay", false);
  const click = clickService && clickMerchant && clickSecret && clickPayUrl && /^\d+$/.test(clickService) && /^\d+$/.test(clickMerchant)
    ? { serviceId: clickService, merchantId: clickMerchant, secretKey: clickSecret, payUrl: clickPayUrl }
    : null;

  return { priceMinor: parsePriceMinor(text(env, "INVITATION_PRICE_UZS")), currency: "UZS", payme, click, manual: getManualConfig(env), onlineProviders: text(env, "ONLINE_PROVIDERS_ENABLED") === "true", siteUrl };
}

export type ProviderId = "click" | "payme" | "manual";

export function availableProviders(config: CommerceConfig): ProviderId[] {
  if (config.priceMinor === null || config.siteUrl === null) return [];
  const providers: ProviderId[] = [];
  if (config.onlineProviders && config.click) providers.push("click");
  if (config.onlineProviders && config.payme) providers.push("payme");
  if (config.manual) providers.push("manual");
  return providers;
}
