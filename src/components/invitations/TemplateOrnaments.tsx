import { useId } from "react";
import type { InvitationTemplateId } from "@/lib/invitations/templates";

// Original SVG and CSS ornaments of the template collection (spec §4). All decorative: aria-hidden.

function svgId(prefix: string, id: string) {
  return `${prefix}-${id.replace(/[^a-zA-Z0-9_-]/g, "")}`;
}

/** Heritage: an 8-point star (two squares) tile with a turquoise centre — simple original geometry. */
export function PatternStrip({ className = "", height = 28 }: { className?: string; height?: number }) {
  const id = svgId("he-tile", useId());
  const tile = height;
  const square = tile / 2;
  const offset = (tile - square) / 2;
  const centre = tile / 2;
  return (
    <svg className={`he-strip ${className}`} height={height} aria-hidden="true" focusable="false" preserveAspectRatio="none">
      <defs>
        <pattern id={id} width={tile} height={tile} patternUnits="userSpaceOnUse">
          <rect x={offset} y={offset} width={square} height={square} fill="none" stroke="#E9C46A" strokeWidth="1" />
          <rect x={offset} y={offset} width={square} height={square} fill="none" stroke="#E9C46A" strokeWidth="1" transform={`rotate(45 ${centre} ${centre})`} />
          <circle cx={centre} cy={centre} r={tile / 9} fill="#2F7D7A" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

/** Heritage: a rosette medallion — 12 petals, a ring and an 8-point star. */
export function Medallion({ className = "" }: { className?: string }) {
  return (
    <svg className={`he-medallion ${className}`} viewBox="-50 -50 100 100" aria-hidden="true" focusable="false">
      <g className="he-petals">
        {Array.from({ length: 12 }, (_, index) => (
          <ellipse key={index} cx="0" cy="-34" rx="5" ry="14" fill="#E9C46A" transform={`rotate(${index * 30})`} style={{ animationDelay: `${700 + index * 50}ms` }} />
        ))}
      </g>
      <circle r="22" fill="none" stroke="#2F7D7A" strokeWidth="3" />
      <rect x="-11" y="-11" width="22" height="22" fill="#E9C46A" />
      <rect x="-11" y="-11" width="22" height="22" fill="#E9C46A" transform="rotate(45)" />
      <circle r="5" fill="#8E2F25" />
    </svg>
  );
}

function EightPointStar({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="-10 -10 20 20" aria-hidden="true" focusable="false">
      <rect x="-6" y="-6" width="12" height="12" fill="#C9A227" />
      <rect x="-6" y="-6" width="12" height="12" fill="#C9A227" transform="rotate(45)" />
    </svg>
  );
}

function Star4({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M12 0L14 10 24 12 14 14 12 24 10 14 0 12 10 10Z" fill="currentColor" />
    </svg>
  );
}

/** Botanical: a short curved stem with two leaves. */
export function Sprig({ className = "" }: { className?: string }) {
  return (
    <svg className={`bo-sprig ${className}`} width="28" height="14" viewBox="0 0 28 14" aria-hidden="true" focusable="false">
      <path d="M2 12C9 12 17 9 26 3" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M10 10.5C10 6.5 13 4.5 16 4.6C15.6 8 13.4 10 10 10.5Z" fill="currentColor" opacity=".75" />
      <path d="M17 7.6C19.5 9.8 22.6 10.4 25 9.2C23.4 6.8 20.2 6.2 17 7.6Z" fill="currentColor" opacity=".55" />
    </svg>
  );
}

function Squiggle({ color = "#5BA3FF", width = 30 }: { color?: string; width?: number }) {
  return (
    <svg className="co-squiggle" width={width} height="12" viewBox="0 0 30 12" aria-hidden="true" focusable="false">
      <path d="M0 6Q5 0 10 6T20 6T30 6" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/** The mark above (or before) a block title. `index` is 1-based among the blocks shown. */
export function SectionMark({ template, index }: { template: InvitationTemplateId; index: number }) {
  const number = String(index).padStart(2, "0");
  switch (template) {
    case "botanical": return <Sprig className="tpl-mark" />;
    case "editorial": return <span className="tpl-mark ed-mark" aria-hidden="true"><i>{number}</i><span /></span>;
    case "minimal": return <span className="tpl-mark mi-mark" aria-hidden="true" />;
    case "night": return <span className="tpl-mark ni-mark" aria-hidden="true"><Star4 size={14} /></span>;
    case "heritage": return <span className="tpl-mark he-mark" aria-hidden="true"><i /><EightPointStar /><i /></span>;
    case "confetti": return <span className="tpl-mark" aria-hidden="true"><Squiggle /></span>;
    case "summit": return <span className="tpl-mark su-mark" aria-hidden="true">{number} /</span>;
    case "campus": return <span className="tpl-mark ca-mark" aria-hidden="true" />;
  }
}

/** Between consecutive blocks. Editorial and summit draw none (their titles separate the blocks). */
export function Divider({ template }: { template: InvitationTemplateId }) {
  switch (template) {
    case "botanical":
      return (
        <div className="tpl-divider" aria-hidden="true">
          <svg width="140" height="14" viewBox="0 0 140 14" focusable="false">
            <path d="M0 7H58M82 7H140" stroke="var(--t-line)" strokeWidth="1" />
            <g transform="translate(70 7)" fill="currentColor">
              <ellipse rx="3" ry="6" transform="translate(0 -4.5) scale(.75)" />
              <ellipse rx="3" ry="6" transform="translate(0 4.5) scale(.75)" />
              <ellipse rx="6" ry="3" transform="translate(-4.5 0) scale(.75)" />
              <ellipse rx="6" ry="3" transform="translate(4.5 0) scale(.75)" />
              <circle r="1.6" fill="var(--t-bg)" />
            </g>
          </svg>
        </div>
      );
    case "minimal": return <div className="tpl-divider mi-divider" aria-hidden="true" />;
    case "night": return <div className="tpl-divider ni-divider" aria-hidden="true"><i /><Star4 size={10} /><i /></div>;
    case "heritage": return <div className="tpl-divider" aria-hidden="true"><PatternStrip className="he-divider" height={14} /></div>;
    case "confetti": return <div className="tpl-divider co-divider" aria-hidden="true"><i /><i /><i /><i /><i /></div>;
    case "campus": return <div className="tpl-divider ca-divider" aria-hidden="true"><i /><i /><i /></div>;
    default: return <div className="tpl-divider" aria-hidden="true" />;
  }
}

/** Ornament around the message: heritage medallion above, botanical sprig below. */
export function MessageMark({ template, position }: { template: InvitationTemplateId; position: "before" | "after" }) {
  if (template === "heritage" && position === "before") return <Medallion className="he-medallion--mini" />;
  if (template === "botanical" && position === "after") return <Sprig className="tpl-message-mark" />;
  return null;
}

/** Ornament after the closing signature. */
export function ClosingMark({ template }: { template: InvitationTemplateId }) {
  if (template === "heritage") return <PatternStrip className="he-closing-strip" height={14} />;
  if (template === "confetti") return <span className="co-dots" aria-hidden="true"><i /><i /><i /></span>;
  return null;
}

/** Ornament at the top of the footer. */
export function FooterMark({ template }: { template: InvitationTemplateId }) {
  if (template === "botanical") return <Sprig className="tpl-footer-mark" />;
  if (template === "heritage") return <PatternStrip className="he-footer-strip" height={14} />;
  if (template === "editorial") return <span className="ed-footer-mast" aria-hidden="true">ASTRON</span>;
  return null;
}
