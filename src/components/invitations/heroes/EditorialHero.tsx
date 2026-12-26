import { eventTypeNames } from "@/lib/invitations/invitation-copy";
import { timePhrase } from "@/lib/invitations/content";
import { mastheads, stickers } from "./editorial-copy";
import { Names, type HeroView } from "./shared";

/** The cover line above the masthead: issue (the month), month and year, event. */
export function IssueLine({ view }: { view: HeroView }) {
  const { date } = view;
  return (
    <p className="ed-issue">
      <span>№ {date?.monthNumber ?? "01"}</span>
      {date && <span>{date.monthName} {date.year}</span>}
      <span>{eventTypeNames[view.locale][view.eventType]}</span>
    </p>
  );
}

/** The masthead as SVG text, so it spans the full measure exactly whatever the word. */
export function Masthead({ view }: { view: HeroView }) {
  return (
    <svg className="ed-masthead" viewBox="0 0 1000 236" aria-hidden="true" focusable="false">
      <text x="0" y="224" textLength="1000" lengthAdjust="spacingAndGlyphs">{mastheads[view.eventType][view.locale]}</text>
    </svg>
  );
}

/**
 * Editorial v2 «Журнал» (spec §10.8): a fashion-magazine cover. Masthead, cover lines, an original
 * two-colour ink still life (public/templates/editorial), huge serif names and a bar code.
 */
export default function EditorialHero({ view }: { view: HeroView }) {
  const { date } = view;
  const time = timePhrase(view.time, view.locale);
  // The cover line already names the event; do not print it twice.
  const sameAsEvent = view.title.toLocaleLowerCase() === eventTypeNames[view.locale][view.eventType].toLocaleLowerCase();
  return (
    <div className="ed-layout">
      <IssueLine view={view} />
      <Masthead view={view} />
      <div className="ed-lines">
        <p className="ed-invite">{view.copy.invite}</p>
        {view.title && !sameAsEvent && <p className="ed-title">{view.title}</p>}
      </div>
      <div className="ed-stage">
        <div className="ed-art" data-depth="-0.07" aria-hidden="true" />
        {view.enteredAge !== null && <p className="ed-age" aria-hidden={view.title.includes(String(view.enteredAge)) || undefined}>{view.enteredAge}</p>}
        <p className="ed-sticker">{stickers[view.locale]}</p>
      </div>
      <Names view={view} className="ed-names" />
      <div className="ed-foot">
        {date && (
          <p className="ed-date">
            <b>{date.day}</b>
            <span>{date.monthName}<small>{date.weekday}</small></span>
          </p>
        )}
        {(time || view.venue) && (
          <p className="ed-where">
            {time && <span className="ed-time">{time}</span>}
            {view.venue && <span className="ed-venue">{view.venue}</span>}
          </p>
        )}
        <span className="ed-barcode" aria-hidden="true" />
      </div>
    </div>
  );
}
