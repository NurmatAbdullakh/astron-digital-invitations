"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Sticky category chips; keeps the selected chip in view when the row overflows. */
export default function Chips({ label, active, children }: { label: string; active: string; children: ReactNode }) {
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    const node = nav.current;
    const chip = node?.querySelector<HTMLElement>("[aria-current]");
    if (node && chip) node.scrollLeft = chip.offsetLeft - (node.clientWidth - chip.offsetWidth) / 2;
  }, [active]);
  return <nav className="cine-chips" ref={nav} aria-label={label}>{children}</nav>;
}
