import Link from "next/link";
import { notFound } from "next/navigation";
import { adminOrderDetail } from "@/server/admin/service";
import { sum, when } from "../../format";
import { publicInvitationPath } from "@/lib/invitations/share-url";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const paymeStates: Record<string, string> = { "1": "создана", "2": "проведена", "-1": "отменена до проведения", "-2": "отменена после проведения" };

export default async function AdminOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!uuid.test(id)) notFound();
  const detail = await adminOrderDetail(id);
  if (!detail) notFound();
  const { order, payments, events, audit } = detail;
  const details = order.event_details;

  return (
    <main>
      <p><Link href="/admin">← Все заказы</Link></p>
      <header className="admin-head"><h1>Заказ {order.order_number}</h1><span className={`admin-status admin-status-${order.status}`}>{order.status}</span></header>
      <section className="admin-grid">
        <dl>
          <dt>Сумма</dt><dd>{sum(order.amount_minor)}</dd>
          <dt>Создан</dt><dd>{when(order.created_at)}</dd>
          <dt>Оплачен</dt><dd>{when(order.paid_at)}</dd>
          <dt>Клиент</dt><dd>{order.customer_name ?? "—"}</dd>
          <dt>Телефон</dt><dd>{order.customer_phone ?? "—"}</dd>
          <dt>Email</dt><dd>{order.customer_email ?? "—"}</dd>
        </dl>
        <dl>
          <dt>Приглашение</dt><dd>{order.invitation_status} · {order.event_type} · {order.template_id} · {order.locale}</dd>
          <dt>Публичная ссылка</dt><dd>{order.public_slug && order.invitation_status === "published" ? <a href={publicInvitationPath(order.public_slug)} target="_blank" rel="noopener noreferrer">/{order.locale}/i/{order.public_slug}</a> : "—"}</dd>
          <dt>Опубликовано</dt><dd>{when(order.published_at)}</dd>
          <dt>Заголовок</dt><dd>{details.title || "—"}</dd>
          <dt>Имена</dt><dd>{details.hosts || "—"}</dd>
          <dt>Дата</dt><dd>{details.date || "—"} {details.time}</dd>
        </dl>
      </section>

      <h2>Платежи</h2>
      <table className="admin-table">
        <thead><tr><th>Провайдер</th><th>Транзакция</th><th>Статус</th><th>Состояние Payme</th><th>Сумма</th><th>Создан</th><th>Проведён</th><th>Отменён</th></tr></thead>
        <tbody>
          {payments.length === 0 && <tr><td colSpan={8}>Платежей нет</td></tr>}
          {payments.map((p) => (
            <tr key={p.id}>
              <td>{p.provider}</td><td className="admin-mono">{p.provider_transaction_id ?? "—"}</td><td>{p.status}</td>
              <td>{p.provider_state === null ? "—" : `${p.provider_state} ${paymeStates[String(p.provider_state)] ?? ""}`}{p.cancel_reason !== null ? ` (причина ${p.cancel_reason})` : ""}</td>
              <td>{sum(p.amount_minor)}</td><td>{when(p.created_at)}</td><td>{when(p.performed_at)}</td><td>{when(p.cancelled_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>Колбэки провайдеров</h2>
      <table className="admin-table">
        <thead><tr><th>Время</th><th>Провайдер</th><th>Метод</th><th>Обработка</th><th>Код ошибки</th></tr></thead>
        <tbody>
          {events.length === 0 && <tr><td colSpan={5}>Нет событий</td></tr>}
          {events.map((e, index) => <tr key={index}><td>{when(e.received_at)}</td><td>{e.provider}</td><td>{e.event_type}</td><td>{e.processing_status}</td><td>{e.processing_error ?? "—"}</td></tr>)}
        </tbody>
      </table>

      <h2>История приглашения</h2>
      <table className="admin-table">
        <thead><tr><th>Время</th><th>Событие</th><th>Кто</th><th>Данные</th></tr></thead>
        <tbody>
          {audit.map((a, index) => <tr key={index}><td>{when(a.created_at)}</td><td>{a.event_type}</td><td>{a.actor_type}</td><td className="admin-mono">{JSON.stringify(a.metadata)}</td></tr>)}
        </tbody>
      </table>
    </main>
  );
}
