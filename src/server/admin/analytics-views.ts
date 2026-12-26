import type { Queryable } from "@/server/invitations/repository";
import { invitationTemplates } from "@/lib/invitations/templates";
import { byTemplate, currentStates, daily, featureFields, features, funnel, kpis, paymentHealth, pendingReview, salesSplits, type CurrentState, type FunnelRow, type Scope } from "./analytics";
import { addDays, rate, sortRows, type AnalyticsFilters, type SortDir, type SortKey } from "./analytics-math";

// The data of each analytics page, shared by the page and its CSV export.

export const views = ["overview", "templates", "funnel", "features", "payments"] as const;
export type View = (typeof views)[number];

export const templateIds: string[] = invitationTemplates.map((t) => t.id);
export const templateName = (id: string) => invitationTemplates.find((t) => t.id === id)?.name.ru ?? id;

const labels: Record<string, string> = {
  click: "Click", payme: "Payme", manual: "Перевод на карту", unknown: "Не определён",
  wedding: "Свадьба", birthday: "День рождения", family: "Семейное", corporate: "Корпоратив", graduation: "Выпускной", newyear: "Новогоднее поздравление", genderparty: "Гендер-пати",
  uz: "Узбекский", ru: "Русский", en: "Английский",
  hosts: "Хозяева", title: "Заголовок", date: "Дата", time: "Время", venue: "Место", address: "Адрес", message: "Сообщение",
  pending_payment: "Ждёт оплаты", receipt_submitted: "Чек отправлен", processing: "Чек обрабатывается", pending_review: "На проверке",
  approved: "Подтверждён", rejected: "Отклонён", test_delivered: "Выдано в тестовом режиме", expired: "Истёк", cancelled: "Отменён",
  initiated: "Начат", pending: "В процессе", unverified: "Не проверен", succeeded: "Успешен", failed: "Ошибка", refunded: "Возврат",
};
export const label = (key: string) => labels[key] ?? key;

export const stateLabels: Record<CurrentState, string> = {
  draft: "Заполняют черновик (заказа нет)",
  unpaid: "Заказ оформлен, не оплачен",
  review: "Чек на проверке",
  rejected: "Чек отклонён",
  closed: "Заказ отменён или истёк",
  paid: "Оплатили",
  test: "Получили в тестовом режиме",
};

export async function overviewData(db: Queryable, scope: Scope, filters: AnalyticsFilters) {
  const current = await kpis(db, scope, filters.current);
  const previous = await kpis(db, scope, filters.previous);
  const found = new Map((await daily(db, scope, filters.current)).map((row) => [row.day, row]));
  const days = Array.from({ length: filters.days }, (_, i) => {
    const day = addDays(filters.fromDay, i);
    return found.get(day) ?? { day, revenueMinor: 0, paid: 0, test: 0, drafts: 0 };
  });
  return {
    current, previous, days,
    splits: await salesSplits(db, scope, filters.current),
    pendingReview: await pendingReview(db, scope),
  };
}

export async function templatesData(db: Queryable, scope: Scope, filters: AnalyticsFilters, sort: SortKey, dir: SortDir) {
  const found = new Map((await byTemplate(db, scope, filters.current)).map((row) => [row.template, row]));
  // Every template is listed, also those nobody picked; unknown ids from old rows are kept.
  const ids = filters.template ? [filters.template] : [...new Set([...templateIds, ...found.keys()])];
  const rows = ids.map((id) => {
    const row = found.get(id) ?? { template: id, drafts: 0, checkouts: 0, paid: 0, test: 0, revenueMinor: 0, draftsPaid: 0, draftsTest: 0 };
    return { ...row, conversion: rate(row.draftsPaid, row.drafts) };
  });
  return sortRows(rows, sort, dir);
}

const emptyStages = () => ({ drafts: 0, checkout: 0, manual: 0, receipt: 0, delivered: 0, paid: 0, test: 0, published: 0 });
export type Stages = ReturnType<typeof emptyStages>;

function addStages(total: Stages, row: FunnelRow) {
  total.drafts += row.invitations;
  total.checkout += row.checkout;
  total.manual += row.manual;
  total.receipt += row.receipt;
  total.published += row.published;
  if (row.state === "paid") total.paid += row.invitations;
  if (row.state === "test") total.test += row.invitations;
  total.delivered = total.paid + total.test;
}

export async function funnelData(db: Queryable, scope: Scope, filters: AnalyticsFilters) {
  const rows = await funnel(db, scope, filters.current);
  const total = emptyStages();
  const byTemplate = new Map<string, Stages>();
  const byLocale = new Map<string, Stages>();
  const states = Object.fromEntries(currentStates.map((s) => [s, 0])) as Record<CurrentState, number>;
  for (const row of rows) {
    addStages(total, row);
    states[row.state] += row.invitations;
    for (const [map, key] of [[byTemplate, row.template], [byLocale, row.locale]] as const) {
      const stages = map.get(key) ?? emptyStages();
      addStages(stages, row);
      map.set(key, stages);
    }
  }
  return { total, states, byTemplate: [...byTemplate], byLocale: [...byLocale] };
}

export async function featuresData(db: Queryable, scope: Scope, filters: AnalyticsFilters) {
  return { current: await features(db, scope, filters.current), previous: await features(db, scope, filters.previous) };
}

export const paymentsData = async (db: Queryable, scope: Scope, filters: AnalyticsFilters) => ({
  health: await paymentHealth(db, scope, filters.current),
  pendingReview: await pendingReview(db, scope),
});

export type Cell = string | number | null;

const sums = (minor: number) => minor / 100;
const percent = (part: number, base: number) => {
  const value = rate(part, base);
  return value === null ? null : Math.round(value * 1000) / 10;
};

/** The CSV table of a view: aggregates only. */
export async function csvRows(db: Queryable, scope: Scope, filters: AnalyticsFilters, view: View, sort: SortKey, dir: SortDir): Promise<Cell[][]> {
  if (view === "templates") {
    const rows = await templatesData(db, scope, filters, sort, dir);
    return [
      ["Шаблон", "Черновики", "Оформления", "Оплачено", "Выдано в тестовом режиме (без оплаты)", "Выручка, сум", "Черновик → оплата, %"],
      ...rows.map((r) => [templateName(r.template), r.drafts, r.checkouts, r.paid, r.test, sums(r.revenueMinor), percent(r.draftsPaid, r.drafts)]),
    ];
  }
  if (view === "funnel") {
    const { total, states, byTemplate, byLocale } = await funnelData(db, scope, filters);
    const stages = (group: string, name: string, s: Stages): Cell[] => [group, name, s.drafts, s.checkout, s.receipt, s.paid, s.test, s.published];
    return [
      ["Разрез", "Значение", "Черновики", "Оформление", "Чек отправлен", "Оплачено", "Тестовый режим", "Опубликовано"],
      stages("Всего", "Всего", total),
      ...byTemplate.map(([key, s]) => stages("Шаблон", templateName(key), s)),
      ...byLocale.map(([key, s]) => stages("Язык", label(key), s)),
      ...currentStates.map((state) => ["Сейчас", stateLabels[state], states[state]]),
    ];
  }
  if (view === "features") {
    const { current } = await featuresData(db, scope, filters);
    const { bases } = current;
    return [
      ["Раздел", "Значение", "Черновики", "База черновиков", "Черновики, %", "Оплаченные", "База оплаченных", "Тестовый режим", "База тестового режима"],
      ...featureFields.map((f) => {
        const used = current.fields[f];
        return ["Поле", label(f), used.drafts, bases.drafts, percent(used.drafts, bases.drafts), used.paid, bases.paid, used.test, bases.test];
      }),
      ...(["template", "locale", "eventType"] as const).flatMap((dimension) =>
        current.choices[dimension].map((c) => [
          { template: "Шаблон", locale: "Язык", eventType: "Тип события" }[dimension],
          dimension === "template" ? templateName(c.key) : label(c.key),
          c.drafts, bases.drafts, percent(c.drafts, bases.drafts),
        ]),
      ),
    ];
  }
  if (view === "payments") {
    const { health, pendingReview } = await paymentsData(db, scope, filters);
    return [
      ["Раздел", "Значение", "Количество"],
      ["Чеки", "Отправлено", health.receipts],
      ["Чеки", "Подтверждено", health.approved],
      ["Чеки", "Отклонено", health.rejected],
      ["Чеки", "Ждут проверки сейчас", pendingReview],
      ["Чеки", "Медиана проверки, секунд", health.medianReviewSeconds === null ? null : Math.round(health.medianReviewSeconds)],
      ...health.manualByStatus.map((r) => ["Переводы на карту", label(r.key), r.n]),
      ...health.paymentsByStatus.map((r) => ["Платежи", `${label(r.provider)}: ${label(r.status)}`, r.n]),
      ...health.closedOrders.map((r) => ["Закрытые заказы", label(r.key), r.n]),
    ];
  }
  const { days } = await overviewData(db, scope, filters);
  return [
    ["День", "Выручка, сум", "Оплачено", "Выдано в тестовом режиме (без оплаты)", "Черновики"],
    ...days.map((d) => [d.day, sums(d.revenueMinor), d.paid, d.test, d.drafts]),
  ];
}
