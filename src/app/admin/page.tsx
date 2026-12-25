import Link from "next/link";
import { adminOrderSummary, adminSearchOrders } from "@/server/admin/service";
import { sum, when } from "./format";
import { publicInvitationPath } from "@/lib/invitations/share-url";

const statuses = ["pending_payment", "paid", "cancelled", "failed", "expired", "refunded"];

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  const { q = "", status = "" } = await searchParams;
  const [orders, summary] = await Promise.all([adminSearchOrders(q, statuses.includes(status) ? status : undefined), adminOrderSummary()]);

  return (
    <main>
      <header className="admin-head">
        <h1>Заказы</h1>
        <Link href="/admin/payments">Переводы на карту →</Link>
        <Link href="/admin/analytics">Аналитика →</Link>
        <ul className="admin-summary">
          {summary.map((row) => <li key={row.status}><span>{row.status}</span><strong>{row.n}</strong>{row.status === "paid" && <em>{sum(row.total_minor)}</em>}</li>)}
        </ul>
      </header>
      <form className="admin-search" role="search">
        <label htmlFor="q">Номер заказа, slug, телефон или email</label>
        <div>
          <input id="q" name="q" defaultValue={q} maxLength={100} autoComplete="off" />
          <select name="status" defaultValue={status} aria-label="Статус">
            <option value="">Все статусы</option>
            {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <button type="submit">Найти</button>
        </div>
      </form>
      <p className="admin-note">Показаны последние 50. Статус оплаты меняется колбэками Click/Payme или решением по чеку перевода.</p>
      <table className="admin-table">
        <thead><tr><th>Заказ</th><th>Создан</th><th>Статус</th><th>Сумма</th><th>Провайдер</th><th>Телефон</th><th>Приглашение</th></tr></thead>
        <tbody>
          {orders.length === 0 && <tr><td colSpan={7}>Ничего не найдено</td></tr>}
          {orders.map((o) => (
            <tr key={o.id}>
              <td><Link href={`/admin/orders/${o.id}`}>{o.order_number}</Link></td>
              <td>{when(o.created_at)}</td>
              <td><span className={`admin-status admin-status-${o.status}`}>{o.status}</span></td>
              <td>{sum(o.amount_minor)}</td>
              <td>{o.provider ?? "—"}</td>
              <td>{o.customer_phone ?? "—"}</td>
              <td>{o.public_slug && o.invitation_status === "published" ? <a href={publicInvitationPath(o.public_slug)} target="_blank" rel="noopener noreferrer">{o.public_slug}</a> : o.invitation_status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
