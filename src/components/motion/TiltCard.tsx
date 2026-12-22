"use client";

import { useRef, type ReactNode } from "react";

/**
 * 3D tilt with a light that follows the pointer (design spec E4). Fine pointers only;
 * does nothing with reduced motion. Writes CSS variables once per animation frame.
 */
export default function TiltCard({ children, className = "", max = 6 }: { children: ReactNode; className?: string; max?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef(0);

  function enabled() {
    return window.matchMedia("(pointer: fine)").matches && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function onMove(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || !enabled()) return;
    const node = event.currentTarget;
    const { left, top, width, height } = node.getBoundingClientRect();
    const x = (event.clientX - left) / width;
    const y = (event.clientY - top) / height;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      node.style.setProperty("--tilt-x", `${((0.5 - y) * max * 2).toFixed(2)}deg`);
      node.style.setProperty("--tilt-y", `${((x - 0.5) * max * 2).toFixed(2)}deg`);
      node.style.setProperty("--glare-x", `${(x * 100).toFixed(1)}%`);
      node.style.setProperty("--glare-y", `${(y * 100).toFixed(1)}%`);
      node.dataset.tilting = "true";
    });
  }

  function onLeave() {
    cancelAnimationFrame(frame.current);
    const node = ref.current;
    if (!node) return;
    node.style.setProperty("--tilt-x", "0deg");
    node.style.setProperty("--tilt-y", "0deg");
    delete node.dataset.tilting;
  }

  return (
    <div ref={ref} className={`tilt-card ${className}`} onPointerMove={onMove} onPointerLeave={onLeave}>
      {children}
      <span className="tilt-glare" aria-hidden="true" />
    </div>
  );
}
