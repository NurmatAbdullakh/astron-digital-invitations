"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

/** Horizontal scroll-snap row with prev/next arrows on fine pointers (CSS hides them on touch). */
export default function Rail({ id, title, previous, next, children }: { id: string; title: string; previous: string; next: string; children: ReactNode }) {
  const list = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  const measure = useCallback(() => {
    const node = list.current;
    if (node) setEdges({ start: node.scrollLeft < 2, end: node.scrollLeft + node.clientWidth > node.scrollWidth - 2 });
  }, []);

  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  const scroll = (direction: number) => list.current?.scrollBy({ left: direction * list.current.clientWidth * 0.8, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  const scrollable = !(edges.start && edges.end);

  return (
    <section className="cine-row" aria-labelledby={id}>
      <div className="cine-row-head">
        <h2 id={id}>{title}</h2>
        {scrollable && (
          <div className="cine-arrows">
            <button type="button" aria-label={`${previous}: ${title}`} disabled={edges.start} onClick={() => scroll(-1)}>←</button>
            <button type="button" aria-label={`${next}: ${title}`} disabled={edges.end} onClick={() => scroll(1)}>→</button>
          </div>
        )}
      </div>
      <ul className="cine-rail" ref={list} onScroll={measure}>{children}</ul>
    </section>
  );
}
