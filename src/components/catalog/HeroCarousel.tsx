"use client";

import { Children, useEffect, useRef, useState, type ReactNode } from "react";

type Labels = { carousel: string; slide: string; pause: string; play: string };

/** Scroll-snap carousel: swipe natively, dots, 6 s autoplay that stops on hover, focus, touch and reduced motion. */
export default function HeroCarousel({ children, labels }: { children: ReactNode; labels: Labels }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);
  const [stopped, setStopped] = useState(false);
  const count = Children.count(children);

  function go(next: number) {
    const node = track.current;
    node?.scrollTo({ left: next * node.clientWidth, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }

  useEffect(() => {
    if (held || stopped || count < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setTimeout(() => go((index + 1) % count), 6000);
    return () => window.clearTimeout(timer);
  }, [index, held, stopped, count]);

  return (
    <section className="cine-carousel" aria-roledescription="carousel" aria-label={labels.carousel}
      onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setHeld(false); }}
      onTouchStart={() => setStopped(true)}>
      <div className="cine-track" ref={track} onScroll={(event) => setIndex(Math.round(event.currentTarget.scrollLeft / event.currentTarget.clientWidth))}>
        {children}
      </div>
      {count > 1 && (
        <div className="cine-dots">
          {Array.from({ length: count }, (_, i) => (
            <button key={i} type="button" className="cine-dot" aria-label={`${labels.slide} ${i + 1}`} aria-current={i === index || undefined} onClick={() => go(i)} />
          ))}
          <button type="button" className="cine-pause" aria-label={stopped ? labels.play : labels.pause} onClick={() => setStopped(!stopped)}>
            <span aria-hidden="true">{stopped ? "▶" : "❚❚"}</span>
          </button>
        </div>
      )}
    </section>
  );
}
