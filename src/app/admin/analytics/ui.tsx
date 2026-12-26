import Link from "next/link";
import type { ReactNode } from "react";
import { barRects, filterQuery, formatRate, linePoints, LOW_DATA_BASE, rate, type AnalyticsFilters } from "@/server/admin/analytics-math";
import { label, templateIds, templateName, type View } from "@/server/admin/analytics-views";
import { locales, providers } from "@/server/admin/analytics-math";

const tabs: { view: View; path: string; title: string }[] = [
  { view: "overview", path: "", title: "Обзор" },
  { view: "templates", path: "/templates", title: "Шаблоны" },
  { view: "funnel", path: "/funnel", title: "Воронка" },
  { view: "features", path: "/features", title: "Функции" },
  { view: "payments", path: "/payments", title: "Оплаты" },
];
const ranges = [["today", "Сегодня"], ["7d", "7 дней"], ["30d", "30 дней"], ["90d", "90 дней"], ["custom", "Свой период"]];

export const dayLabel = (day: string) => day.split("-").reverse().join(".");

export function Shell({ view, filters, extra = {}, note, children }: {
  view: View; filters: AnalyticsFilters; extra?: Record<string, string>; note?: string; children: ReactNode;
}) {
  const current = tabs.find((t) => t.view === view)!;
  const action = `/admin/analytics${current.path}`;
  return (
    <main className="admin-analytics">
      <p><Link href="/admin">← Все заказы</Link></p>
      <header className="admin-head">
        <h1>Аналитика</h1>
        <a href={`/admin/analytics/export?${filterQuery(filters, { ...extra, view })}`} download>Скачать CSV</a>
      </header>
      <nav className="admin-tabs" aria-label="Разделы аналитики">
        {tabs.map((t) => (
          <Link key={t.view} href={`/admin/analytics${t.path}?${filterQuery(filters)}`} aria-current={t.view === view ? "page" : undefined}>{t.title}</Link>
        ))}
      </nav>
      {/* The key resets the fields when the filters change through a link. */}
      <form className="admin-filters" action={action} key={filterQuery(filters)}>
        <label>Период
          <select name="range" defaultValue={filters.range}>{ranges.map(([value, title]) => <option key={value} value={value}>{title}</option>)}</select>
        </label>
        <label>С<input type="date" name="from" defaultValue={filters.fromDay} /></label>
        <label>По<input type="date" name="to" defaultValue={filters.toDay} /></label>
        <label>Шаблон
          <select name="template" defaultValue={filters.template ?? ""}>
            <option value="">Все</option>{templateIds.map((id) => <option key={id} value={id}>{templateName(id)}</option>)}
          </select>
        </label>
        <label>Язык
          <select name="locale" defaultValue={filters.locale ?? ""}>
            <option value="">Все</option>{locales.map((l) => <option key={l} value={l}>{label(l)}</option>)}
          </select>
        </label>
        <label>Способ оплаты
          <select name="provider" defaultValue={filters.provider ?? ""}>
            <option value="">Все</option>{providers.map((p) => <option key={p} value={p}>{label(p)}</option>)}
          </select>
        </label>
        <button type="submit">Показать</button>
      </form>
      <p className="admin-note">
        {dayLabel(filters.fromDay)} – {dayLabel(filters.toDay)}, время Ташкента. Сравнение с предыдущими {filters.days} дн.
        {" "}Даты «С» и «По» действуют для периода «Свой период».{note ? ` ${note}` : ""}
        {filters.provider && view !== "funnel" ? " Фильтр по оплате не меняет число черновиков: он применяется к заказам и платежам." : ""}
      </p>
      {children}
    </main>
  );
}

export const Unavailable = () => <p className="admin-warning" role="alert">База данных недоступна. Попробуйте обновить страницу.</p>;
export const Empty = () => <p className="admin-empty">За выбранный период данных нет.</p>;

/** "12,5% (5 из 40)", marked when the base is too small to trust. */
export function Rate({ part, base }: { part: number; base: number }) {
  return (
    <>
      {formatRate(rate(part, base))} <small>({part} из {base})</small>
      {base > 0 && base < LOW_DATA_BASE && <small className="admin-low"> мало данных</small>}
    </>
  );
}

export function Kpi({ title, value, change, hint }: { title: string; value: ReactNode; change?: string; hint?: ReactNode }) {
  return (
    <li>
      <span>{title}</span>
      <strong>{value}</strong>
      {change && <em>{change} <small>к прошлому периоду</small></em>}
      {hint && <small>{hint}</small>}
    </li>
  );
}

export function Table({ caption, head, rows }: { caption: string; head: ReactNode[]; rows: ReactNode[][] }) {
  return (
    <table className="admin-table" aria-label={caption}>
      <thead><tr>{head.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead>
      <tbody>
        {rows.length === 0 && <tr><td colSpan={head.length}>Нет данных</td></tr>}
        {rows.map((row, i) => <tr key={i}>{row.map((cell, j) => (j === 0 ? <th key={j} scope="row">{cell}</th> : <td key={j}>{cell}</td>))}</tr>)}
      </tbody>
    </table>
  );
}

const W = 600;
const H = 100;

/** Inline SVG; the numbers are in the data table below the charts. */
export function TrendChart({ title, days, values, kind, format }: {
  title: string; days: string[]; values: number[]; kind: "bars" | "line"; format: (value: number) => string;
}) {
  const max = Math.max(0, ...values);
  const points = kind === "line" ? linePoints(values, W - 8, H - 8) : [];
  return (
    <figure className="admin-chart">
      <figcaption><strong>{title}</strong> <span>максимум за день: {format(max)}</span></figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={`${title} по дням, максимум ${format(max)}`}>
        <line x1="0" y1={H - 0.5} x2={W} y2={H - 0.5} className="admin-axis" />
        {kind === "bars" && barRects(values, W, H - 4).map((r, i) => (
          <rect key={days[i]} x={r.x} y={r.y + 4} width={r.width} height={r.height}><title>{`${dayLabel(days[i])}: ${format(values[i])}`}</title></rect>
        ))}
        {kind === "line" && (
          <g transform="translate(4 4)">
            <polyline points={points.map((p) => `${p.x},${p.y}`).join(" ")} />
            {points.length === 1 && <path d={`M${points[0].x} ${points[0].y}h0.01`} />}
          </g>
        )}
      </svg>
      <p><span>{days.length > 0 && dayLabel(days[0])}</span><span>{days.length > 1 && dayLabel(days[days.length - 1])}</span></p>
    </figure>
  );
}

/** A bar drawn inside a table cell; the number next to it is the data. */
export function Bar({ part, base }: { part: number; base: number }) {
  return (
    <svg className="admin-bar" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true">
      <rect width={(rate(part, base) ?? 0) * 100} height="8" />
    </svg>
  );
}
