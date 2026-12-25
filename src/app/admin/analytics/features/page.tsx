import { featureFields, type Cohort } from "@/server/admin/analytics";
import { formatPoints, parseFilters, pointDelta, rate, type SearchParams } from "@/server/admin/analytics-math";
import { loadAnalytics } from "@/server/admin/analytics-service";
import { featuresData, label, templateIds, templateName } from "@/server/admin/analytics-views";
import { Bar, Empty, Rate, Shell, Table, Unavailable } from "../ui";

export const dynamic = "force-dynamic";

export default async function AnalyticsFeaturesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const filters = parseFilters(await searchParams, templateIds);
  const data = await loadAnalytics(filters, (db, scope) => featuresData(db, scope, filters));
  const note = "По черновикам, созданным в периоде.";
  if (!data) return <Shell view="features" filters={filters} note={note}><Unavailable /></Shell>;
  const { current, previous } = data;
  const { bases } = current;
  const named = (name: string, part: number) => <span key="n" className="admin-named">{name}<Bar part={part} base={bases.drafts} /></span>;
  const change = (part: number, before: number) => formatPoints(pointDelta(rate(part, bases.drafts), rate(before, previous.bases.drafts)));

  const choices = (title: string, dimension: "template" | "locale" | "eventType", name: (key: string) => string) => (
    <section>
      <h2>{title}</h2>
      <Table caption={title} head={["Выбор", "Доля черновиков", "Изменение"]}
        rows={current.choices[dimension].map((c) => [
          named(name(c.key), c.drafts),
          <Rate key="r" part={c.drafts} base={bases.drafts} />,
          change(c.drafts, previous.choices[dimension].find((p) => p.key === c.key)?.drafts ?? 0),
        ])} />
    </section>
  );

  return (
    <Shell view="features" filters={filters} note={note}>
      {bases.drafts === 0 ? <Empty /> : (
        <>
          <h2>Заполнение полей</h2>
          <Table caption="Заполнение полей" head={["Поле", "Все черновики", "Изменение", "Оплаченные", "Тестовый режим"]}
            rows={featureFields.map((field) => {
              const used = current.fields[field];
              const cell = (cohort: Cohort) => <Rate key={cohort} part={used[cohort]} base={bases[cohort]} />;
              return [named(label(field), used.drafts), cell("drafts"), change(used.drafts, previous.fields[field].drafts), cell("paid"), cell("test")];
            })} />
          <p className="admin-note">Порядок полей как в конструкторе. Пустой заголовок означает стандартный заголовок шаблона.</p>
          <div className="admin-columns">
            {choices("Выбор шаблона", "template", templateName)}
            {choices("Язык приглашения", "locale", label)}
            {choices("Тип события", "eventType", label)}
          </div>
        </>
      )}
    </Shell>
  );
}
