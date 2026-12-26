import { parseFilters, type SearchParams } from "@/server/admin/analytics-math";
import { loadAnalytics } from "@/server/admin/analytics-service";
import { label, paymentsData, templateIds } from "@/server/admin/analytics-views";
import { Empty, Kpi, Rate, Shell, Table, Unavailable } from "../ui";

export const dynamic = "force-dynamic";

function duration(seconds: number | null) {
  if (seconds === null) return "—";
  if (seconds < 3600) return `${Math.round(seconds / 60)} мин`;
  return `${Math.floor(seconds / 3600)} ч ${Math.round((seconds % 3600) / 60)} мин`;
}

export default async function AnalyticsPaymentsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const filters = parseFilters(await searchParams, templateIds);
  const data = await loadAnalytics(filters, (db, scope) => paymentsData(db, scope, filters));
  if (!data) return <Shell view="payments" filters={filters}><Unavailable /></Shell>;
  const { health, pendingReview } = data;
  const empty = !health.receipts && !health.manualByStatus.length && !health.paymentsByStatus.length && !health.closedOrders.length;

  return (
    <Shell view="payments" filters={filters}>
      <ul className="admin-kpis">
        <Kpi title="Чеки отправлены" value={health.receipts} />
        <Kpi title="Доля подтверждённых" value={<Rate part={health.approved} base={health.approved + health.rejected} />} hint="Из всех решений по чекам" />
        <Kpi title="Медиана проверки" value={duration(health.medianReviewSeconds)} hint="От чека до оплаты" />
        <Kpi title="Ждут проверки" value={pendingReview} hint="Сейчас, без учёта периода" />
      </ul>
      {empty ? <Empty /> : (
        <div className="admin-columns">
          <section>
            <h2>Переводы на карту по статусам</h2>
            <Table caption="Переводы по статусам" head={["Статус", "Количество"]} rows={health.manualByStatus.map((r) => [label(r.key), r.n])} />
          </section>
          <section>
            <h2>Платежи по способам</h2>
            <Table caption="Платежи по способам" head={["Способ", "Статус", "Количество"]} rows={health.paymentsByStatus.map((r) => [label(r.provider), label(r.status), r.n])} />
          </section>
          <section>
            <h2>Закрытые заказы</h2>
            <Table caption="Закрытые заказы" head={["Статус", "Количество"]} rows={health.closedOrders.map((r) => [label(r.key), r.n])} />
          </section>
        </div>
      )}
    </Shell>
  );
}
