import Link from "next/link";
import { filterQuery, parseFilters, parseSort, type SearchParams, type SortKey } from "@/server/admin/analytics-math";
import { loadAnalytics } from "@/server/admin/analytics-service";
import { templateIds, templateName, templatesData } from "@/server/admin/analytics-views";
import { sum } from "../../format";
import { Bar, Empty, Rate, Shell, Table, Unavailable } from "../ui";

export const dynamic = "force-dynamic";

const columns: [SortKey, string][] = [
  ["template", "Шаблон"], ["paid", "Оплачено"], ["test", "Выдано в тестовом режиме (без оплаты)"], ["revenueMinor", "Выручка"],
  ["drafts", "Черновики"], ["checkouts", "Оформления"], ["conversion", "Черновик → оплата"],
];

export default async function AnalyticsTemplatesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const filters = parseFilters(params, templateIds);
  const { sort, dir } = parseSort(params);
  const rows = await loadAnalytics(filters, (db, scope) => templatesData(db, scope, filters, sort, dir));
  const top = Math.max(0, ...(rows ?? []).map((r) => r.paid + r.test));
  const head = columns.map(([key, title]) => (
    <Link key={key} href={`/admin/analytics/templates?${filterQuery(filters, { sort: key, dir: key === sort && dir === "desc" ? "asc" : "desc" })}`}>
      {title}{key === sort ? (dir === "desc" ? " ↓" : " ↑") : ""}
    </Link>
  ));

  return (
    <Shell view="templates" filters={filters} extra={{ sort, dir }}>
      {!rows ? <Unavailable /> : (
        <>
          {rows.every((r) => !r.drafts && !r.paid && !r.test && !r.checkouts) && <Empty />}
          <Table caption="Шаблоны" head={head} rows={rows.map((r) => [
            <span key="t" className="admin-named">{templateName(r.template)}<Bar part={r.paid + r.test} base={top} /></span>,
            r.paid, r.test, sum(r.revenueMinor), r.drafts, r.checkouts, <Rate key="c" part={r.draftsPaid} base={r.drafts} />,
          ])} />
          <p className="admin-note">Полоса под названием: сколько приглашений получено по шаблону (оплата и тестовый режим). Таблицу можно прокрутить вбок.</p>
        </>
      )}
    </Shell>
  );
}
