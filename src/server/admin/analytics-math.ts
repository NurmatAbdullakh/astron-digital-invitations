// Pure helpers for /admin/analytics: periods, filters, rates, sorting and chart scaling.
// No database or React here; spec: docs/design/ANALYTICS-DASHBOARD-SPEC.md §1 and §3.

export const DAY_MS = 86_400_000;
/** Asia/Tashkent is UTC+5 all year (no daylight saving). */
const TASHKENT_OFFSET_MS = 5 * 3_600_000;
export const MAX_RANGE_DAYS = 366;
/** A rate over fewer cases than this is marked as low data. */
export const LOW_DATA_BASE = 30;

export const rangeKeys = ["today", "7d", "30d", "90d", "custom"] as const;
export type RangeKey = (typeof rangeKeys)[number];
export const providers = ["click", "payme", "manual"] as const;
export const locales = ["uz", "ru", "en"] as const;

export type Period = { from: Date; to: Date };
export type AnalyticsFilters = {
  range: RangeKey;
  /** Calendar days in Asia/Tashkent, both included. */
  fromDay: string;
  toDay: string;
  days: number;
  current: Period;
  previous: Period;
  template: string | null;
  locale: string | null;
  provider: string | null;
};

export type SearchParams = Record<string, string | string[] | undefined>;

export const tashkentDay = (date: Date) => new Date(date.getTime() + TASHKENT_OFFSET_MS).toISOString().slice(0, 10);
export const tashkentStart = (day: string) => new Date(Date.parse(`${day}T00:00:00Z`) - TASHKENT_OFFSET_MS);
export const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);

function validDay(value: string) {
  if (!/^20\d\d-\d\d-\d\d$/.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === value;
}

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";
const oneOf = (value: string, allowed: readonly string[]) => (allowed.includes(value) ? value : null);

/**
 * Half-open `[from, to)`. The current period never ends after `now`, and the previous one is the same
 * period shifted back by its length in days, so a partial today is compared with a partial day.
 */
export function parseFilters(params: SearchParams, templateIds: readonly string[], now = new Date()): AnalyticsFilters {
  const today = tashkentDay(now);
  let range = (oneOf(first(params.range), rangeKeys) ?? "30d") as RangeKey;
  let fromDay = first(params.from);
  let toDay = first(params.to);
  if (range === "custom" && validDay(fromDay) && validDay(toDay) && (fromDay <= today || toDay <= today)) {
    if (fromDay > toDay) [fromDay, toDay] = [toDay, fromDay];
    if (toDay > today) toDay = today;
    const earliest = addDays(toDay, 1 - MAX_RANGE_DAYS);
    if (fromDay < earliest) fromDay = earliest;
  } else {
    if (range === "custom") range = "30d";
    toDay = today;
    fromDay = addDays(today, 1 - (range === "today" ? 1 : Number(range.slice(0, -1))));
  }
  const days = Math.round((Date.parse(`${toDay}T00:00:00Z`) - Date.parse(`${fromDay}T00:00:00Z`)) / DAY_MS) + 1;
  const from = tashkentStart(fromDay);
  const end = tashkentStart(addDays(toDay, 1));
  const to = end > now ? now : end;
  const shift = days * DAY_MS;
  return {
    range, fromDay, toDay, days,
    current: { from, to },
    previous: { from: new Date(from.getTime() - shift), to: new Date(to.getTime() - shift) },
    template: oneOf(first(params.template), templateIds),
    locale: oneOf(first(params.locale), locales),
    provider: oneOf(first(params.provider), providers),
  };
}

/** The filters as a query string, for tabs, sort links and CSV. */
export function filterQuery(filters: AnalyticsFilters, extra: Record<string, string> = {}) {
  const query = new URLSearchParams({ range: filters.range });
  if (filters.range === "custom") {
    query.set("from", filters.fromDay);
    query.set("to", filters.toDay);
  }
  for (const key of ["template", "locale", "provider"] as const) {
    const value = filters[key];
    if (value) query.set(key, value);
  }
  for (const [key, value] of Object.entries(extra)) query.set(key, value);
  return query.toString();
}

export const rate = (part: number, base: number) => (base > 0 ? part / base : null);
/** Relative change of an amount or count; null ("n/a") when there was nothing before. */
export const delta = (current: number, previous: number) => (previous > 0 ? (current - previous) / previous : null);
/** Change of a rate, in percentage points. */
export const pointDelta = (current: number | null, previous: number | null) =>
  current === null || previous === null ? null : (current - previous) * 100;

const oneDecimal = (value: number) => (Math.round(value * 10) / 10).toString().replace(".", ",");
export const formatRate = (value: number | null) => (value === null ? "—" : `${oneDecimal(value * 100)}%`);
const signed = (value: number) => `${Math.round(value * 10) > 0 ? "+" : ""}${oneDecimal(value)}`;
export const formatDelta = (value: number | null) => (value === null ? "н/д" : `${signed(value * 100)}%`);
export const formatPoints = (value: number | null) => (value === null ? "н/д" : `${signed(value)} п.п.`);

export const templateSortKeys = ["template", "drafts", "checkouts", "paid", "test", "revenueMinor", "conversion"] as const;
export type SortKey = (typeof templateSortKeys)[number];
export type SortDir = "asc" | "desc";

/** Sorting happens on the aggregated rows; only allow-listed columns are accepted. */
export function parseSort(params: SearchParams): { sort: SortKey; dir: SortDir } {
  return {
    sort: (oneOf(first(params.sort), templateSortKeys) ?? "paid") as SortKey,
    dir: first(params.dir) === "asc" ? "asc" : "desc",
  };
}

export function sortRows<T extends { template: string }>(rows: readonly T[], sort: keyof T, dir: SortDir): T[] {
  const sign = dir === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const x = a[sort];
    const y = b[sort];
    const order = typeof x === "string" ? x.localeCompare(String(y)) : Number(x ?? -1) - Number(y ?? -1);
    return order * sign || a.template.localeCompare(b.template);
  });
}

/** Digits of the phones whose orders are tests, from ANALYTICS_EXCLUDE_PHONES (comma-separated). */
export function excludedPhones(value: string | undefined) {
  return (value ?? "")
    .split(",")
    .map((phone) => phone.replace(/\D/g, ""))
    .map((digits) => (digits.length === 9 ? `998${digits}` : digits))
    .filter((digits) => digits.length >= 9);
}

const round = (value: number) => Math.round(value * 100) / 100;

/** Bars from the baseline, scaled to the largest value. */
export function barRects(values: readonly number[], width: number, height: number) {
  const max = Math.max(0, ...values);
  const slot = values.length ? width / values.length : 0;
  return values.map((value, i) => {
    const h = max > 0 ? (Math.max(0, value) / max) * height : 0;
    return { x: round(i * slot + slot * 0.1), y: round(height - h), width: round(slot * 0.8), height: round(h) };
  });
}

/** Line points; a single value sits in the middle, zeros lie on the baseline. */
export function linePoints(values: readonly number[], width: number, height: number) {
  const max = Math.max(0, ...values);
  return values.map((value, i) => ({
    x: round(values.length === 1 ? width / 2 : (i * width) / (values.length - 1)),
    y: round(max > 0 ? height - (Math.max(0, value) / max) * height : height),
  }));
}
