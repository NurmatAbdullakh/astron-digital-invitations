"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import type { InvitationLocale } from "@/lib/invitations/draft";
import { unitWord, type InvitationCopy } from "@/lib/invitations/invitation-copy";

const DAY = 86_400;

function subscribe(onChange: () => void) {
  const timer = window.setInterval(onChange, 1000);
  return () => window.clearInterval(timer);
}
const nowInSeconds = () => Math.floor(Date.now() / 1000);
// The server renders placeholders; the browser fills in real numbers after hydration (no mismatch).
const serverNow = () => null;

type Props = {
  /** ISO start with offset, e.g. 2027-06-12T18:00:00+05:00 (Tashkent). */
  startsAt: string;
  locale: InvitationLocale;
  copy: Pick<InvitationCopy, "countdownTitle" | "countdownToday" | "units">;
  headingId: string;
  /** Section mark and divider are server-rendered ornaments. */
  mark: ReactNode;
  divider: ReactNode;
  index: number;
};

/** Display-only countdown to the start (spec §3.6). Stores nothing and sends nothing. */
export default function Countdown({ startsAt, locale, copy, headingId, mark, divider, index }: Props) {
  const now = useSyncExternalStore(subscribe, nowInSeconds, serverNow);
  const start = Math.floor(new Date(startsAt).getTime() / 1000);
  if (Number.isNaN(start)) return null;
  const left = now === null ? null : start - now;
  // From 24 hours after the start the block disappears.
  if (left !== null && left <= -DAY) return null;

  const units = [
    { key: "days", value: left === null ? null : Math.floor(left / DAY), forms: copy.units.days },
    { key: "hours", value: left === null ? null : Math.floor((left % DAY) / 3600), forms: copy.units.hours },
    { key: "minutes", value: left === null ? null : Math.floor((left % 3600) / 60), forms: copy.units.minutes },
    { key: "seconds", value: left === null ? null : left % 60, forms: copy.units.seconds },
  ];

  return (
    <>
      {divider}
      <section className="tpl-block tpl-countdown" aria-labelledby={headingId} data-index={index}>
        <header className="tpl-head">{mark}<h2 id={headingId}>{copy.countdownTitle}</h2></header>
        {left !== null && left <= 0 ? (
          <p className="tpl-card tpl-count-today">{copy.countdownToday}</p>
        ) : (
          <div className="tpl-card tpl-count" role="timer" aria-live="off" aria-labelledby={headingId}>
            {units.map((unit) => (
              <div className="tpl-count-cell" key={unit.key}>
                <span className="tpl-count-num">{unit.value === null ? "··" : unit.key === "days" ? unit.value : String(unit.value).padStart(2, "0")}</span>
                <span className="tpl-count-label">{unitWord(unit.forms, unit.value ?? 5, locale)}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
