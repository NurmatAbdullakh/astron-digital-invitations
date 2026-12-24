import Link from "next/link";
import { adminDecisionLog, adminReviewQueue } from "@/server/payments/manual/service";
import { flagLabels } from "@/server/payments/manual/validation";
import { sum, when } from "../format";

const results: Record<string, string> = {
  approved: "Платёж подтверждён, приглашение опубликовано.",
  rejected: "Чек отклонён, клиент увидит причину.",
  already_approved: "Этот заказ уже был подтверждён.",
  not_reviewable: "Решение не принято: статус или чек изменились. Проверьте ещё раз.",
  reason_required: "Укажите причину отклонения.",
  duplicate_transaction: "Не подтверждено: этот номер операции уже использован в другом заказе.",
  incomplete: "Не подтверждено: в приглашении не хватает обязательных полей.",
  not_found: "Платёж не найден.",
};

const fieldLabels = { amount: "Сумма", currency: "Валюта", datetime: "Дата и время", transaction_id: "Номер операции", recipient_card: "Карта получателя", recipient_name: "Получатель", status: "Статус" } as const;

export default async function AdminPaymentsPage({ searchParams }: { searchParams: Promise<{ result?: string }> }) {
  const { result = "" } = await searchParams;
  const [queue, log] = await Promise.all([adminReviewQueue(), adminDecisionLog()]);

  return (
    <main>
      <p><Link href="/admin">← Все заказы</Link></p>
      <header className="admin-head"><h1>Переводы на карту</h1></header>
      {results[result] && <p className="admin-note" role="status"><strong>{results[result]}</strong></p>}
      <p className="admin-warning">Перед подтверждением проверьте в приложении банка, что деньги действительно пришли. Скриншот и распознанные поля это не доказывают.</p>
      {queue.length === 0 && <p>Нет чеков на проверке.</p>}
      {queue.map((item) => (
        <article className="admin-receipt" key={item.manual_id}>
          {/* eslint-disable-next-line @next/next/no-img-element -- authenticated admin-only route */}
          <a href={`/admin/receipts/${item.receipt_id}`} target="_blank" rel="noopener noreferrer"><img src={`/admin/receipts/${item.receipt_id}`} alt={`Чек заказа ${item.order_number}`} /></a>
          <div>
            <h2><Link href={`/admin/orders/${item.order_id}`}>{item.order_number}</Link> · {sum(item.amount_minor)} <span className="admin-status">{item.status}</span></h2>
            <p>ID заказа: <span className="admin-mono">{item.order_id}</span><br />Контакт: {item.customer_phone ?? "—"} · {when(item.updated_at)}</p>
            {item.status === "cancelled" && <p className="admin-warning">Чек отменён, заказ: {item.order_status}. Если деньги пришли и на карту, и другим способом, верните лишний платёж.</p>}
            <dl>
              {Object.entries(fieldLabels).map(([key, label]) => (
                <div key={key}><dt>{label}</dt><dd>{item.extracted?.[key as keyof typeof fieldLabels] ?? "—"}</dd></div>
              ))}
            </dl>
            <ul className="admin-flags">
              {item.flags.length === 0 && <li>Автоматических замечаний нет — всё равно проверьте банк.</li>}
              {item.flags.map((flag) => <li key={flag} className="admin-flag">{flagLabels[flag] ?? flag}</li>)}
            </ul>
            {item.status === "pending_review" && <>
              <form method="post" action={`/admin/payments/${item.manual_id}/decision`}>
                <input type="hidden" name="receiptId" value={item.receipt_id} />
                <label><input type="checkbox" name="bankChecked" value="yes" required /> Деньги видны в банке</label>
                <button type="submit" name="action" value="approve">Подтвердить</button>
              </form>
              <form method="post" action={`/admin/payments/${item.manual_id}/decision`}>
                <input type="hidden" name="receiptId" value={item.receipt_id} />
                <input name="reason" required maxLength={300} placeholder="Причина (увидит клиент)" aria-label="Причина отклонения" />
                <button type="submit" name="action" value="reject">Отклонить</button>
              </form>
            </>}
          </div>
        </article>
      ))}

      <h2>Журнал решений</h2>
      <table className="admin-table">
        <thead><tr><th>Время</th><th>Заказ</th><th>Решение</th><th>Админ</th><th>Причина</th><th>Замечания</th></tr></thead>
        <tbody>
          {log.length === 0 && <tr><td colSpan={6}>Решений пока нет</td></tr>}
          {log.map((entry, index) => (
            <tr key={index}>
              <td>{when(entry.created_at)}</td><td>{entry.metadata.order}</td>
              <td>{entry.event_type === "manual_payment_approved" ? "подтверждён" : "отклонён"}</td>
              <td>{entry.actor_reference ?? "—"}</td><td>{entry.metadata.reason ?? "—"}</td>
              <td>{entry.metadata.flags?.join(", ") || "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
