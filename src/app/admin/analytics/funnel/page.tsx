import { currentStates } from "@/server/admin/analytics";
import { parseFilters, type SearchParams } from "@/server/admin/analytics-math";
import { loadAnalytics } from "@/server/admin/analytics-service";
import { funnelData, label, stateLabels, templateIds, templateName, type Stages } from "@/server/admin/analytics-views";
import { Bar, Empty, Rate, Shell, Table, Unavailable } from "../ui";

export const dynamic = "force-dynamic";

export default async function AnalyticsFunnelPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const filters = parseFilters(await searchParams, templateIds);
  const data = await loadAnalytics(filters, (db, scope) => funnelData(db, scope, filters));
  const note = `Воронка по черновикам, созданным в периоде; дальнейшие шаги считаются до сегодняшнего дня.${filters.provider ? " С фильтром по оплате учитываются только приглашения с платежом этим способом." : ""}`;
  if (!data) return <Shell view="funnel" filters={filters} note={note}><Unavailable /></Shell>;
  const { total, states } = data;

  // [stage, count, base of the previous stage]
  const steps: [string, number, number][] = [
    ["Черновик", total.drafts, total.drafts],
    ["Оформление заказа", total.checkout, total.drafts],
    ["Получили приглашение (оплата или тест)", total.delivered, total.checkout],
    ["— из них оплатили", total.paid, total.checkout],
    ["— из них выдано в тестовом режиме (без оплаты)", total.test, total.checkout],
    ["Опубликовано", total.published, total.delivered],
  ];
  const stageTable = (title: string, rows: [string, Stages][]) => (
    <section>
      <h2>{title}</h2>
      <Table caption={title} head={["Значение", "Черновики", "Оформление", "Чек", "Оплачено", "Тест", "Опубликовано"]}
        rows={rows.map(([name, s]) => [name, s.drafts, s.checkout, s.receipt, s.paid, s.test, s.published])} />
    </section>
  );

  return (
    <Shell view="funnel" filters={filters} note={note}>
      {total.drafts === 0 ? <Empty /> : (
        <>
          <h2>Воронка</h2>
          <Table caption="Воронка" head={["Этап", "Приглашения", "От предыдущего этапа", "От всех черновиков", "Не дошли"]}
            rows={steps.map(([name, count, base]) => [
              <span key="s" className="admin-named">{name}<Bar part={count} base={total.drafts} /></span>,
              count,
              <Rate key="p" part={count} base={base} />,
              <Rate key="f" part={count} base={total.drafts} />,
              name.startsWith("—") ? "" : base - count,
            ])} />
          <h2>Перевод на карту (отдельная ветка)</h2>
          <Table caption="Ветка перевода на карту" head={["Этап", "Приглашения", "От предыдущего этапа"]} rows={[
            ["Выбрали перевод на карту", total.manual, <Rate key="m" part={total.manual} base={total.checkout} />],
            ["Отправили чек", total.receipt, <Rate key="r" part={total.receipt} base={total.manual} />],
          ]} />
          <h2>Где сейчас пользователи</h2>
          <Table caption="Текущее состояние" head={["Состояние", "Приглашения", "Доля"]}
            rows={currentStates.map((state) => [
              <span key="s" className="admin-named">{stateLabels[state]}<Bar part={states[state]} base={total.drafts} /></span>,
              states[state],
              <Rate key="r" part={states[state]} base={total.drafts} />,
            ])} />
          <p className="admin-note">Шаги конструктора и просмотры страниц пока не записываются, поэтому воронка начинается с черновика.</p>
          {stageTable("По шаблонам", data.byTemplate.map(([key, s]) => [templateName(key), s]))}
          {stageTable("По языкам", data.byLocale.map(([key, s]) => [label(key), s]))}
        </>
      )}
    </Shell>
  );
}
