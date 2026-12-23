"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

type Stage = "sealed" | "opening" | "open";

/**
 * Envelope opening for the public invitation (design spec E10). The invitation is
 * rendered from the start; the envelope is a decorative overlay with a real button.
 * Reduced motion skips straight to the open invitation.
 */
export default function EnvelopeIntro({ children, openLabel, initials, addressee }: { children: ReactNode; openLabel: string; initials: string; addressee?: { label: string; name: string } }) {
  const [stage, setStage] = useState<Stage>("sealed");
  const cardRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const started = useRef(false);

  useEffect(() => {
    const list = timers.current;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      started.current = true;
      list.push(window.setTimeout(() => setStage("open"), 0));
    } else {
      // A personal greeting needs a moment to be read before the envelope opens.
      list.push(window.setTimeout(() => open(false), addressee ? 3200 : 1400));
    }
    return () => list.forEach((id) => window.clearTimeout(id));
  // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once on mount
  }, []);

  function open(moveFocus: boolean) {
    if (started.current) return;
    started.current = true;
    setStage("opening");
    timers.current.push(window.setTimeout(() => {
      setStage("open");
      if (moveFocus) cardRef.current?.focus();
    }, 1500));
  }

  return (
    <div className={`envelope-intro is-${stage}`}>
      {/* Without JavaScript there is no envelope: show the invitation. */}
      <noscript><style>{".envelope{display:none}.envelope-intro .envelope-card{opacity:1!important;transform:none!important}"}</style></noscript>
      <div className="envelope-card" ref={cardRef} tabIndex={-1}>{children}</div>
      {stage !== "open" && (
        <div className="envelope" aria-hidden={stage !== "sealed"}>
          <div className="envelope-back" />
          <div className="envelope-pocket" />
          {addressee && <p className="envelope-to"><span>{addressee.label}</span>{addressee.name}</p>}
          <div className="envelope-flap" />
          <button type="button" className="envelope-seal" onClick={() => open(true)} aria-label={openLabel} disabled={stage !== "sealed"}>
            <span aria-hidden="true">{initials}</span>
          </button>
          <span className="envelope-hint" aria-hidden="true">{openLabel}</span>
        </div>
      )}
      {stage !== "sealed" && (
        <div className="envelope-sparkles" aria-hidden="true">
          {Array.from({ length: 14 }, (_, index) => <i key={index} style={{ "--i": index } as React.CSSProperties} />)}
        </div>
      )}
    </div>
  );
}
