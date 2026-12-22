import { json } from "@/server/http";
import { checkoutOffer } from "@/server/commerce/service";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Public price and enabled providers. Checkout is off until a price and credentials are configured. */
export function GET() {
  return json(checkoutOffer());
}
