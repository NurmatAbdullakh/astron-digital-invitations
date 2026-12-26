import { delta, formatDelta, formatPoints, parseFilters, pointDelta, rate, type SearchParams } from "@/server/admin/analytics-math";
import { loadAnalytics } from "@/server/admin/analytics-service";
import type { SplitRow } from "@/server/admin/analytics";
import { label, overviewData, templateIds } from "@/server/admin/analytics-views";
import { sum } from "../format";
import { dayLabel, Empty, Kpi, Rate, Shell, Table, TrendChart, Unavailable } from "./ui";

export const dynamic = "force-dynamic";

const testTitle = "Выдано в тестовом режиме (без оплаты)";

export default async function AnalyticsOverviewPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const filters = parseFilters(await searchParams, templateIds);
  const data = await loadAnalytics(filters, (db, scope) => overviewData(db, scope, filters));
  if (!data) return <Shell view="overview" filters={filters}><Unavailable /></Shell>;
  const { current: now, previous: before, days, splits } = data;
  const aov = (k: typeof now) => (k.paid ? k.revenueMinor / k.paid : null);
  const change = (key: "revenueMinor" | "paid" | "test" | "drafts") => formatDelta(delta(now[key], before[key]));
  const split = (title: string, rows: SplitRow[]) => (
    <section>
      <h2>{title}</h2>
      <Table caption={title} head={["Значение", "Оплачено", "Выручка", "Тестовый режим"]}
        rows={rows.map((r) => [label(r.key), r.paid, sum(r.revenueMinor), r.test])} />
    </section>
  );
  const dayKeys = days.map((d) => d.day);
  const empty = !now.drafts && !now.paid && !now.test && !now.checkouts && !now.refunded;

  return (
    <Shell view="overview" filters={filters}>
      <ul className="admin-kpis">
        <Kpi title="Выручка" value={sum(now.revenueMinor)} change={change("revenueMinor")} />
        <Kpi title="Оплаченные заказы" value={now.paid} change={change("paid")} />
        <Kpi title={testTitle} value={now.test} change={change("test")} hint="Не входит в выручку" />
        <Kpi title="Средний чек" value={sum(aov(now))} change={formatDelta(now.paid && before.paid ? delta(aov(now)!, aov(before)!) : null)} />
        <Kpi title="Черновики" value={now.drafts} change={change("drafts")} />
        <Kpi title="Оформление → оплата" value={<Rate part={now.checkoutsPaid} base={now.checkouts} />}
          change={formatPoints(pointDelta(rate(now.checkoutsPaid, now.checkouts), rate(before.checkoutsPaid, before.checkouts)))} />
        <Kpi title="Оформление → тестовая выдача" value={<Rate part={now.checkoutsTest} base={now.checkouts} />}
          change={formatPoints(pointDelta(rate(now.checkoutsTest, now.checkouts), rate(before.checkoutsTest, before.checkouts)))} />
        <Kpi title="Чеки на проверке" value={data.pendingReview} hint="Сейчас, без учёта периода" />
        {now.refunded > 0 && <Kpi title="Возвраты" value={now.refunded} hint={`${sum(now.refundedMinor)}, не в выручке`} />}
      </ul>
      {empty ? <Empty /> : (
        <>
          <h2>По дням</h2>
          <div className="admin-charts">
            <TrendChart title="Выручка" kind="bars" days={dayKeys} values={days.map((d) => d.revenueMinor)} format={(v) => sum(v)} />
            <TrendChart title="Оплаченные заказы" kind="line" days={dayKeys} values={days.map((d) => d.paid)} format={String} />
            <TrendChart title={testTitle} kind="line" days={dayKeys} values={days.map((d) => d.test)} format={String} />
            <TrendChart title="Черновики" kind="line" days={dayKeys} values={days.map((d) => d.drafts)} format={String} />
          </div>
          <details>
            <summary>Таблица по дням</summary>
            <Table caption="Показатели по дням" head={["День", "Выручка", "Оплачено", "Тестовый режим", "Черновики"]}
              rows={[...days].reverse().map((d) => [dayLabel(d.day), sum(d.revenueMinor), d.paid, d.test, d.drafts])} />
          </details>
          <div className="admin-columns">
            {split("По способу оплаты", splits.provider)}
            {split("По типу события", splits.eventType)}
            {split("По языку", splits.locale)}
          </div>
        </>
      )}
    </Shell>
  );
}
