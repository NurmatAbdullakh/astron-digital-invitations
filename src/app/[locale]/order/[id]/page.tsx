import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { invitationLocales, type InvitationLocale } from "@/lib/invitations/draft";
import { botUsername } from "@/lib/telegram/webapp";
import { manualInstructions } from "@/server/payments/manual/service";
import ManualInstructions from "./ManualInstructions";
import ManualPayment from "./ManualPayment";
import OrderStatus from "./OrderStatus";

export const metadata: Metadata = { title: "Astron", robots: { index: false, follow: false }, referrer: "no-referrer" };

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Where Click and Payme send the guest back. The status itself is read with the guest's token. */
export default async function OrderPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  if (!invitationLocales.includes(locale as InvitationLocale) || !uuid.test(id)) notFound();
  const invitationId = id.toLowerCase();
  const card = await manualInstructions(invitationId).catch(() => null);
  const manual = card && (
    <ManualPayment locale={locale as InvitationLocale} invitationId={invitationId} testMode={card.testMode}>
      <ManualInstructions locale={locale as InvitationLocale} invitationId={invitationId} {...card} />
    </ManualPayment>
  );
  return <OrderStatus locale={locale as InvitationLocale} invitationId={invitationId} botName={botUsername(process.env.TELEGRAM_BOT_USERNAME)} manual={manual} />;
}
