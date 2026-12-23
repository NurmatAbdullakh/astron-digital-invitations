"use client";

import { useEffect, useState } from "react";
import type { InvitationLocale } from "@/lib/invitations/draft";
import { pluralize } from "@/lib/invitations/extras-copy";

type Labels = { title: string; days: string; hours: string; minutes: string; seconds: string; today: string };

function parts(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return { days: Math.floor(total / 86400), hours: Math.floor((total % 86400) / 3600), minutes: Math.floor((total % 3600) / 60), seconds: total % 60 };
}

/** Live countdown to the event start. Rendered after mount, so server and client never disagree. */
export default function Countdown({ startsAt, labels, locale }: { startsAt: string; labels: Labels; locale: InvitationLocale }) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const target = new Date(startsAt).getTime();
  // A day after the start there is nothing to count down to.
  if (now !== null && now > target + 24 * 3600 * 1000) return null;
  const left = now === null ? null : parts(target - now);

  return (
    <section className="extras-card extras-countdown scroll-reveal" aria-labelledby="countdown-title">
      <h2 id="countdown-title">{labels.title}</h2>
      {left && target - (now ?? 0) <= 0 ? <p className="extras-countdown-today">{labels.today}</p> : (
        <div className="extras-countdown-grid" role="timer" aria-live="off">
          {([["days", labels.days], ["hours", labels.hours], ["minutes", labels.minutes], ["seconds", labels.seconds]] as const).map(([key, label]) => (
            <div key={key}><strong>{left ? String(left[key]).padStart(key === "days" ? 1 : 2, "0") : "··"}</strong><span>{pluralize(label, left ? left[key] : 0, locale)}</span></div>
          ))}
        </div>
      )}
    </section>
  );
}
