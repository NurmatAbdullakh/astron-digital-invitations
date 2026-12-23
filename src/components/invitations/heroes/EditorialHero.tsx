import { Names, type HeroView } from "./shared";

/** Editorial: a magazine cover — masthead, huge stacked names, accent cover block, ruled info strip (spec §4.2). */
export default function EditorialHero({ view }: { view: HeroView }) {
  const { date, copy, split } = view;
  const coverMark = "single" in split ? (Array.from(split.single)[0] ?? "&").toLocaleUpperCase() : "&";
  const cells = [
    { label: copy.labels.date, value: date?.full ?? "" },
    { label: copy.labels.time, value: view.time },
    { label: copy.labels.venue, value: view.venue },
  ].filter((cell) => cell.value);
  return (
    <div className="ed-layout">
      <div className="ed-mast">
        <p className="ed-mast-row"><span>№ 01</span>{date && <span>{date.numeric}</span>}</p>
        <p className="ed-mast-sub">{[copy.invite, view.title].filter(Boolean).join(" · ")}</p>
      </div>
      <Names view={view} className="ed-names" />
      <div className="ed-cover" aria-hidden="true"><span>{coverMark}</span></div>
      {cells.length > 0 && (
        <dl className="ed-strip">
          {cells.map((cell) => <div key={cell.label}><dt>{cell.label}</dt><dd>{cell.value}</dd></div>)}
        </dl>
      )}
    </div>
  );
}
