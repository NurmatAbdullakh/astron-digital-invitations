"use client";

import { Children, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

type Labels = { carousel: string; slide: string; pause: string; play: string; previous: string; next: string };

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const subscribeVisibility = (onChange: () => void) => {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
};

/**
 * Scroll-snap carousel: swipe natively, arrows, dots and 5 s autoplay that waits while hovered, focused,
 * touched or in a hidden tab, and is off with reduced motion. A copy of the first slide after the last
 * one makes the loop seamless: once it settles there, the track jumps back to the real first slide.
 */
export default function HeroCarousel({ children, labels }: { children: ReactNode; labels: Labels }) {
  const track = useRef<HTMLDivElement>(null);
  const settle = useRef(0);
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [touched, setTouched] = useState(false);
  const [stopped, setStopped] = useState(false);
  const hidden = useSyncExternalStore(subscribeVisibility, () => document.hidden, () => false);
  const slides = Children.toArray(children);
  const count = slides.length;
  const held = hovered || focused || touched || hidden;

  const jump = (slide: number) => track.current?.scrollTo({ left: slide * track.current.clientWidth, behavior: "instant" });

  /** `next` may be -1 or `count`: both wrap around in the direction of travel. */
  function go(next: number) {
    const node = track.current;
    if (!node) return;
    let from = Math.round(node.scrollLeft / node.clientWidth);
    if (from >= count) { jump(0); from = 0; next -= count; }
    if (next < 0) { jump(count); next = count - 1; }
    node.scrollTo({ left: next * node.clientWidth, behavior: reducedMotion() ? "instant" : "smooth" });
  }

  function onScroll() {
    const node = track.current;
    if (!node) return;
    setIndex(Math.round(node.scrollLeft / node.clientWidth) % count);
    window.clearTimeout(settle.current);
    settle.current = window.setTimeout(() => {
      if (node.scrollLeft >= count * node.clientWidth - 2) jump(0);
    }, 150);
  }

  useEffect(() => () => window.clearTimeout(settle.current), []);

  useEffect(() => {
    if (held || stopped || count < 2 || reducedMotion()) return;
    const timer = window.setTimeout(() => go(index + 1), 5000);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- go only reads the track ref and count
  }, [index, held, stopped, count]);

  return (
    <section className="cine-carousel" aria-roledescription="carousel" aria-label={labels.carousel}
      onPointerEnter={(event) => { if (event.pointerType === "mouse") setHovered(true); }} onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}
      onTouchStart={() => setTouched(true)} onTouchEnd={() => setTouched(false)} onTouchCancel={() => setTouched(false)}>
      <div className="cine-track" ref={track} onScroll={onScroll}>
        {slides.map((slide, i) => <div className="cine-page" key={i}>{slide}</div>)}
        {count > 1 && <div className="cine-page" aria-hidden="true" inert>{slides[0]}</div>}
      </div>
      {count > 1 && (
        <>
          <button type="button" className="cine-arrow cine-arrow--prev" aria-label={labels.previous} onClick={() => go(index - 1)}><span aria-hidden="true">‹</span></button>
          <button type="button" className="cine-arrow cine-arrow--next" aria-label={labels.next} onClick={() => go(index + 1)}><span aria-hidden="true">›</span></button>
          <div className="cine-dots">
            {slides.map((_, i) => (
              <button key={i} type="button" className="cine-dot" aria-label={`${labels.slide} ${i + 1}`} aria-current={i === index || undefined} onClick={() => go(i)} />
            ))}
            <button type="button" className="cine-pause" aria-label={stopped ? labels.play : labels.pause} onClick={() => setStopped(!stopped)}>
              <span aria-hidden="true">{stopped ? "▶" : "❚❚"}</span>
            </button>
          </div>
        </>
      )}
    </section>
  );
}
