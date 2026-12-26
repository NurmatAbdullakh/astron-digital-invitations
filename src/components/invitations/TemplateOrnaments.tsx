import { initialsOf } from "@/lib/invitations/initials";
import type { InvitationTemplateId } from "@/lib/invitations/templates";
import Constellation from "./heroes/constellation";

// Original SVG and CSS ornaments of the template collection (spec §4). All decorative: aria-hidden.

/** The mark above (or before) a block title. `index` is 1-based among the blocks shown. */
export function SectionMark({ template, index }: { template: InvitationTemplateId; index: number }) {
  const number = String(index).padStart(2, "0");
  switch (template) {
    case "botanical": return <span className="tpl-mark bo-mark" aria-hidden="true" />;
    case "editorial": return <span className="tpl-mark ed-mark" aria-hidden="true"><i>{number}</i><span /></span>;
    case "minimal": return <span className="tpl-mark mi-mark" aria-hidden="true" />;
    case "night": return <span className="tpl-mark ni-mark" aria-hidden="true" />;
    case "heritage": return <span className="tpl-mark he-mark" aria-hidden="true" />;
    case "confetti": return <span className="tpl-mark co-mark" aria-hidden="true" />;
    case "summit": return <span className="tpl-mark su-mark" aria-hidden="true">{number}</span>;
    case "campus": return <span className="tpl-mark ca-mark" aria-hidden="true" />;
    case "atlas": return <span className="tpl-mark at-mark" aria-hidden="true" />;
    case "nikoh": return <span className="tpl-mark nk-mark" aria-hidden="true" />;
    case "cloudlet": return <span className="tpl-mark cl-mark" aria-hidden="true" />;
    case "balloons": return <span className="tpl-mark bl-mark" aria-hidden="true" />;
    case "lullaby": return <span className="tpl-mark lu-mark" aria-hidden="true" />;
    case "frost": return <span className="tpl-mark fr-mark" aria-hidden="true" />;
    case "archa": return <span className="tpl-mark ar-mark" aria-hidden="true" />;
    case "cake": return <span className="tpl-mark ck-mark" aria-hidden="true" />;
    case "neon": return <span className="tpl-mark nn-mark" aria-hidden="true" />;
    case "carnival": return <span className="tpl-mark kn-mark" aria-hidden="true" />;
    case "bowtie": return <span className="tpl-mark bt-mark" aria-hidden="true"><i /><b /></span>;
    case "teddy": return <span className="tpl-mark td-mark" aria-hidden="true" />;
    case "fireworks": return <span className="tpl-mark fw-mark" aria-hidden="true" />;
    case "snowglobe": return <span className="tpl-mark sg-mark" aria-hidden="true" />;
  }
}

/** Between consecutive blocks. Editorial draws none and summit hides its own (their titles separate the blocks). */
export function Divider({ template }: { template: InvitationTemplateId }) {
  switch (template) {
    case "botanical": return <div className="tpl-divider bo-divider" aria-hidden="true"><span /></div>;
    case "minimal": return <div className="tpl-divider mi-divider" aria-hidden="true"><span /></div>;
    case "night": return <div className="tpl-divider ni-divider" aria-hidden="true"><span /></div>;
    case "heritage": return <div className="tpl-divider he-divider" aria-hidden="true"><span /></div>;
    case "confetti": return <div className="tpl-divider co-divider" aria-hidden="true"><span /></div>;
    case "campus": return <div className="tpl-divider ca-divider" aria-hidden="true"><span /></div>;
    case "atlas": return <div className="tpl-divider at-divider" aria-hidden="true"><span /></div>;
    case "nikoh": return <div className="tpl-divider nk-divider" aria-hidden="true"><span /></div>;
    case "cloudlet": return <div className="tpl-divider cl-divider" aria-hidden="true"><span /></div>;
    case "balloons": return <div className="tpl-divider bl-divider" aria-hidden="true"><span /></div>;
    case "lullaby": return <div className="tpl-divider lu-divider" aria-hidden="true"><span /></div>;
    case "frost": return <div className="tpl-divider fr-divider" aria-hidden="true"><span /></div>;
    case "archa": return <div className="tpl-divider ar-divider" aria-hidden="true"><span /></div>;
    case "cake": return <div className="tpl-divider ck-divider" aria-hidden="true"><span /></div>;
    case "neon": return <div className="tpl-divider nn-divider" aria-hidden="true"><span /></div>;
    case "carnival": return <div className="tpl-divider kn-divider" aria-hidden="true"><span /></div>;
    case "bowtie": return <div className="tpl-divider bt-divider" aria-hidden="true"><span /></div>;
    case "teddy": return <div className="tpl-divider td-divider" aria-hidden="true"><span /></div>;
    case "fireworks": return <div className="tpl-divider fw-divider" aria-hidden="true"><span /></div>;
    case "snowglobe": return <div className="tpl-divider sg-divider" aria-hidden="true"><span /></div>;
    default: return <div className="tpl-divider" aria-hidden="true" />;
  }
}

/** Ornament around the message: heritage medallion above, botanical sprig below. */
export function MessageMark({ template, position }: { template: InvitationTemplateId; position: "before" | "after" }) {
  if (template === "bowtie" && position === "before") return <span className="bt-duet" aria-hidden="true" />;
  if (template === "teddy" && position === "before") return <span className="td-peek" aria-hidden="true" />;
  if (template === "balloons" && position === "before") return <span className="bl-trio" aria-hidden="true"><i /><i /><i /></span>;
  if (template === "carnival" && position === "before") return <span className="kn-message-flags" aria-hidden="true" />;
  if (template === "cake" && position === "before") return <span className="ck-message-bow" aria-hidden="true" />;
  if (template === "neon" && position === "before") return <span className="nn-message-glasses" aria-hidden="true" />;
  if (template === "confetti" && position === "before") return <span className="co-trio" aria-hidden="true"><i /><i /><i /></span>;
  if (template === "minimal" && position === "before") return <span className="mi-message-leaf" aria-hidden="true" />;
  if (template === "editorial") return <span className={position === "before" ? "ed-quote" : "ed-bloom"} aria-hidden="true">{position === "before" ? "“" : null}</span>;
  if (template === "heritage" && position === "before") return <span className="he-medallion-mini" aria-hidden="true" />;
  if (template === "night" && position === "before") return <span className="ni-message-moon" aria-hidden="true" />;
  if (template === "cloudlet" && position === "before") return <span className="cl-message-heart" aria-hidden="true" />;
  if (template === "nikoh" && position === "before") return <span className="nk-letter-spray" aria-hidden="true" />;
  if (template === "lullaby" && position === "before") return <span className="lu-window-moon" aria-hidden="true" />;
  if (template === "frost" && position === "before") return <span className="fr-crown" aria-hidden="true" />;
  if (template === "archa" && position === "before") return <span className="ar-message-bauble" aria-hidden="true" />;
  if (template === "fireworks" && position === "before") return <span className="fw-crown" aria-hidden="true" />;
  if (template === "snowglobe" && position === "before") return <span className="sg-window-mark" aria-hidden="true" />;
  if (template === "botanical" && position === "before") return <span className="bo-letter-flowers" aria-hidden="true" />;
  return null;
}

/** Ornament after the closing signature (botanical and heritage: a monogram in a frame, shown first by CSS order). */
export function ClosingMark({ template, hosts = "" }: { template: InvitationTemplateId; hosts?: string }) {
  if (template === "botanical" || template === "heritage") {
    const [first, second] = initialsOf(hosts);
    return (
      <span className={template === "heritage" ? "he-frame" : "bo-wreath"} aria-hidden="true">
        <span className={template === "heritage" ? "he-monogram" : "bo-monogram"}>
          {first ?? "✦"}{second && <><i>&amp;</i>{second}</>}
        </span>
      </span>
    );
  }
  if (template === "teddy") return <span className="td-yarn" aria-hidden="true" />;
  if (template === "snowglobe") {
    const letters = initialsOf(hosts);
    return <span className="sg-orb" aria-hidden="true"><b>{letters.length ? letters.join("·") : "✦"}</b><i /></span>;
  }
  if (template === "lullaby") return <span className="lu-closing-cradle" aria-hidden="true" />;
  if (template === "archa") {
    const letters = initialsOf(hosts);
    return <span className="ar-wreath" aria-hidden="true"><span>{letters.length ? letters.join("·") : "✦"}</span></span>;
  }
  if (template === "atlas") {
    const letters = initialsOf(hosts);
    return <span className="at-medallion" aria-hidden="true"><span>{letters.length ? letters.join("·") : "✦"}</span></span>;
  }
  if (template === "nikoh") {
    const [first, second] = initialsOf(hosts);
    return (
      <span className="nk-medallion" aria-hidden="true">
        <span className="nk-monogram">{first ?? "✦"}{second && <><i>&amp;</i>{second}</>}</span>
      </span>
    );
  }
  if (template === "cloudlet") {
    const letters = initialsOf(hosts);
    return (
      <span className="cl-keepsake" aria-hidden="true">
        <span className="cl-booties" />
        {letters.length > 0 && <span className="cl-initials">{letters.join(" · ")}</span>}
      </span>
    );
  }
  if (template === "minimal") {
    const letters = initialsOf(hosts);
    return letters.length ? <span className="mi-hanko" aria-hidden="true">{letters.join(" ")}</span> : null;
  }
  if (template === "night") return <span className="ni-medallion" aria-hidden="true"><Constellation name={hosts} /></span>;
  if (template === "summit") {
    const letters = initialsOf(hosts);
    return letters.length ? <span className="su-emblem" aria-hidden="true">{letters.join("")}</span> : null;
  }
  if (template === "campus") {
    const letters = initialsOf(hosts);
    return <span className="ca-wreath" aria-hidden="true">{letters.length ? letters.join(" ") : "✦"}</span>;
  }
  if (template === "bowtie") return <span className="bt-pair" aria-hidden="true"><i /><em>?</em><b /></span>;
  if (template === "fireworks") return <span className="fw-toast" aria-hidden="true" />;
  if (template === "frost") return <span className="fr-medallion" aria-hidden="true"><i /></span>;
  if (template === "cake") return <span className="ck-slice" aria-hidden="true" />;
  if (template === "neon") return <span className="nn-closing-heart" aria-hidden="true" />;
  if (template === "carnival") return <span className="kn-popcorn" aria-hidden="true" />;
  if (template === "editorial") return <span className="ed-stem" aria-hidden="true" />;
  if (template === "balloons") return <span className="bl-pair" aria-hidden="true" />;
  if (template === "confetti") return <span className="co-cupcake" aria-hidden="true" />;
  return null;
}

/** Ornament at the top of the footer. */
export function FooterMark({ template }: { template: InvitationTemplateId }) {
  if (template === "teddy") return <span className="td-footer-peek" aria-hidden="true" />;
  if (template === "fireworks") return <span className="fw-footer-city" aria-hidden="true" />;
  if (template === "frost") return <span className="fr-footer-drifts" aria-hidden="true" />;
  if (template === "bowtie") return <span className="bt-footer-mark" aria-hidden="true"><i /><b /></span>;
  if (template === "snowglobe") return <span className="sg-rooftops" aria-hidden="true" />;
  if (template === "botanical") return <span className="bo-mark tpl-footer-mark" aria-hidden="true" />;
  if (template === "cloudlet") return <span className="cl-footer-clouds" aria-hidden="true" />;
  if (template === "balloons") return <span className="bl-footer-mark" aria-hidden="true" />;
  if (template === "nikoh") return <span className="nk-footer-rings" aria-hidden="true" />;
  if (template === "archa") return <span className="ar-footer-baubles" aria-hidden="true"><i /><i /><i /></span>;
  if (template === "cake") return <span className="ck-footer-mark" aria-hidden="true" />;
  if (template === "neon") return <span className="nn-footer-mark" aria-hidden="true" />;
  if (template === "carnival") return <span className="kn-footer-fair" aria-hidden="true" />;
  if (template === "campus") return <span className="ca-books" aria-hidden="true" />;
  if (template === "atlas") return <span className="at-footer-band" aria-hidden="true" />;
  if (template === "summit") return <span className="su-footer-fins" aria-hidden="true" />;
  if (template === "confetti") return <span className="co-footer-mark" aria-hidden="true" />;
  if (template === "minimal") return <span className="mi-footer-mark" aria-hidden="true" />;
  if (template === "night") return <span className="ni-footer-horizon" aria-hidden="true" />;
  if (template === "heritage") return <span className="he-footer-band" aria-hidden="true" />;
  if (template === "editorial") return <span className="ed-footer-mast" aria-hidden="true">ASTRON<i /></span>;
  return null;
}
