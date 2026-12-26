import { formatSum } from "@/lib/invitations/draft-sync";
import type { InvitationLocale } from "@/lib/invitations/draft";
import { getCommerceConfig } from "@/server/commerce/config";

const promise = {
  uz: ["5 daqiqada", "doimiy havola + QR-kod"],
  ru: ["за 5 минут", "постоянная ссылка + QR-код"],
  en: ["in 5 minutes", "permanent link + QR code"],
} as const;

/** Server only: the price is the server's, never a constant. Without a configured price only the promise shows. */
export default function OfferLine({ locale }: { locale: InvitationLocale }) {
  const { priceMinor } = getCommerceConfig();
  const [time, result] = promise[locale];
  return (
    <p className="offer-line">
      {priceMinor !== null && <><strong>{formatSum(priceMinor, locale)}</strong> · </>}{time} · <span style={{ whiteSpace: "nowrap" }}>{result}</span>
    </p>
  );
}
