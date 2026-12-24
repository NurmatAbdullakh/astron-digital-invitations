import type { CSSProperties } from "react";
import { Names, type HeroView } from "./shared";

/** Weddings, birthdays and family days lead with the names; company events and graduations with the event. */
export function summitLines({ eventType, hosts, title }: Pick<HeroView, "eventType" | "hosts" | "title">) {
  const personal = Boolean(hosts) && (!title || eventType === "wedding" || eventType === "birthday" || eventType === "family");
  return personal ? { personal, headline: hosts, sub: title } : { personal, headline: title || hosts, sub: title ? hosts : "" };
}

/**
 * Summit v2 (spec §10.12): an invented skyline inside drafting orbits, a confident headline with a
 * serif line, and the facts set as a programme. Art: public/templates/summit (CSS backgrounds).
 */
export default function SummitHero({ view }: { view: HeroView }) {
  const { date, copy, venue, address, time } = view;
  const Heading = view.nameTag;
  const { personal, headline, sub } = summitLines(view);
  const cyrillic = /\p{Script=Cyrillic}/u.test(headline);
  return (
    <div className="su-layout">
      <div className="su-top">
        <p className="tpl-kicker su-kicker">{copy.invite}</p>
        {date && <p className="su-code" aria-hidden="true">{date.dayMonth}<i />{date.year}</p>}
      </div>
      <div className="su-art" aria-hidden="true">
        <div className="su-sky" data-depth="0.08" />
      </div>
      <div className="su-head">
        {sub && <p className="su-sub">{sub}</p>}
        {personal ? <Names view={view} className="su-title" /> : (
          <Heading className="tpl-names su-title" data-scale={view.title ? view.titleScale : view.scale} data-script={cyrillic ? "cyrl" : "latn"}
            style={{ "--len": view.title ? view.titleLength : view.nameLength } as CSSProperties}>{headline}</Heading>
        )}
      </div>
      {(date || time || venue || address) && (
        <dl className="su-agenda">
          {date && (
            <div className="su-row su-row--date">
              <dt>{copy.labels.date}</dt>
              <dd>{date.full}<small>{date.weekday}</small></dd>
            </div>
          )}
          {time && <div className="su-row su-row--time"><dt>{copy.labels.time}</dt><dd>{time}</dd></div>}
          {(venue || address) && (
            <div className="su-row su-row--venue">
              <dt>{venue ? copy.labels.venue : copy.labels.address}</dt>
              <dd>{venue || address}{venue && address && <small>{address}</small>}</dd>
            </div>
          )}
        </dl>
      )}
    </div>
  );
}
