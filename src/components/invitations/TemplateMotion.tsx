"use client";

import { useEffect, useRef } from "react";

/**
 * Motion for a template page (botanical v2), all transform/opacity and all off with
 * prefers-reduced-motion:
 * - scroll reveal: each block of .tpl-body and the footer rise in once (IntersectionObserver);
 * - hero parallax: [data-depth] layers drift with the scroll of the page or of the preview frame;
 * - the falling petals pause while the hero is off screen.
 * Content is visible without JavaScript: blocks start hidden only after this runs.
 */
export default function TemplateMotion() {
  const anchor = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = anchor.current?.closest<HTMLElement>(".tpl-root");
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // ── reveal ──
    const items = Array.from(root.querySelectorAll<HTMLElement>(".tpl-body > *, .tpl-footer"));
    const reveal = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-in");
        reveal.unobserve(entry.target);
      }
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.08 });
    // Blocks already in view on load show at once (no flash of hidden content above the fold).
    const viewport = window.innerHeight;
    for (const item of items) {
      if (item.getBoundingClientRect().top < viewport * 0.9) item.classList.add("is-in");
      else reveal.observe(item);
    }
    root.dataset.reveal = "on";

    // ── parallax and petals ──
    const hero = root.querySelector<HTMLElement>(".tpl-hero[data-mode=page]");
    const layers = hero ? Array.from(hero.querySelectorAll<HTMLElement>("[data-depth]")) : [];
    const scroller = root.closest<HTMLElement>(".tpl-phone");
    let frame = 0;
    const update = () => {
      frame = 0;
      if (!hero) return;
      const top = hero.getBoundingClientRect().top - (scroller?.getBoundingClientRect().top ?? 0);
      if (top > 0 || -top > hero.offsetHeight) return;
      for (const layer of layers) layer.style.translate = `0 ${(-top * Number(layer.dataset.depth)).toFixed(1)}px`;
    };
    const onScroll = () => { if (!frame) frame = window.requestAnimationFrame(update); };
    const target: HTMLElement | Window = scroller ?? window;
    target.addEventListener("scroll", onScroll, { passive: true });

    const visibility = hero ? new IntersectionObserver(([entry]) => {
      hero.classList.toggle("is-offscreen", !entry?.isIntersecting);
    }) : null;
    if (hero) visibility?.observe(hero);

    return () => {
      reveal.disconnect();
      visibility?.disconnect();
      target.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
      delete root.dataset.reveal;
    };
  }, []);

  return <span ref={anchor} hidden />;
}
