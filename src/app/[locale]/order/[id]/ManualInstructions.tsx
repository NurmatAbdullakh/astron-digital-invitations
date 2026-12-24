// Server component: card details are read from the environment and never enter a client bundle.
import { formatSum } from "@/lib/invitations/draft-sync";
import type { InvitationLocale } from "@/lib/invitations/draft";

const copy = {
  uz: { title: "Kartaga pul o‘tkazing", amount: "Aniq summa", card: "Karta raqami", holder: "Karta egasi", bank: "Bank", order: "Buyurtma raqami",
    steps: ["Bank ilovangizdan aynan shu summani kartaga o‘tkazing.", "Summa, qabul qiluvchi va tranzaksiya raqami ko‘rinadigan chek skrinshotini oling.", "Skrinshotni quyida yuklang. Administrator pul tushganini tekshirgach, taklifnoma e’lon qilinadi."] },
  ru: { title: "Переведите на карту", amount: "Точная сумма", card: "Номер карты", holder: "Получатель", bank: "Банк", order: "Номер заказа",
    steps: ["Переведите ровно эту сумму на карту из приложения вашего банка.", "Сделайте скриншот чека, где видны сумма, получатель и номер операции.", "Загрузите скриншот ниже. Приглашение будет опубликовано после того, как администратор проверит поступление денег."] },
  en: { title: "Transfer to our card", amount: "Exact amount", card: "Card number", holder: "Card holder", bank: "Bank", order: "Order number",
    steps: ["Transfer exactly this amount to the card from your bank app.", "Take a screenshot of the receipt showing the amount, recipient and transaction number.", "Upload it below. Your invitation is published after an administrator confirms the money arrived."] },
} as const;

type Props = { locale: InvitationLocale; cardNumber: string; cardHolder: string; bank: string | null; orderNumber: string; amountMinor: number };

export default function ManualInstructions({ locale, cardNumber, cardHolder, bank, orderNumber, amountMinor }: Props) {
  const t = copy[locale];
  return (
    <>
      <h1>{t.title}</h1>
      <dl className="order-meta">
        <div><dt>{t.amount}</dt><dd><strong>{formatSum(amountMinor, locale)}</strong></dd></div>
        <div><dt>{t.order}</dt><dd>{orderNumber}</dd></div>
        <div><dt>{t.card}</dt><dd><strong>{cardNumber.replace(/(.{4})(?=.)/g, "$1 ")}</strong></dd></div>
        <div><dt>{t.holder}</dt><dd>{cardHolder}</dd></div>
        {bank && <div><dt>{t.bank}</dt><dd>{bank}</dd></div>}
      </dl>
      <ol className="order-steps">{t.steps.map((step) => <li key={step}>{step}</li>)}</ol>
    </>
  );
}
