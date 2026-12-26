"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

type Stage = "sealed" | "opening" | "open";

// Fixed (not random) start delays, so the falling pieces look scattered yet render the same everywhere.
// The popper burst: a fixed fan from the mouth, mostly up and to the sides.
const burst = Array.from({ length: 80 }, (_, index) => {
  const angle = ((-200 + ((index * 67) % 240)) * Math.PI) / 180;
  const reach = 22 + ((index * 37) % 61);
  return {
    "--x": `${(Math.cos(angle) * reach).toFixed(1)}vmin`, "--y": `${(Math.sin(angle) * reach * 0.62).toFixed(1)}vmax`,
    "--rot": `${((index * 97) % 540) - 270}deg`, "--delay": `${(index % 7) * 30}ms`, "--c": ["#FF6F61", "#8FD9C1", "#FFC233", "#B7B0F5", "#FFF4E6"][index % 5],
  };
});

const pieceDelays = [0, 260, 120, 420, 60, 340, 200, 480, 30, 300, 150, 390, 90, 450, 240, 10, 360, 180, 510, 70, 280, 130, 400, 220, 40, 330, 170, 460, 110, 250];

/**
 * Envelope opening for the public invitation (design spec E10). The invitation is
 * rendered from the start; the envelope is a decorative overlay with a real button.
 * Reduced motion skips straight to the open invitation. Colours come from the template
 * tokens (--t-env-*, see templates.css); `pieces` is 30 for the confetti template.
 * `variant="leaves"` (botanical v2): two watercolour bouquets cover the screen around a wax
 * seal and part to the sides when it opens; the pieces become falling petals.
 * `variant="door"` (heritage v2): a carved blue gate; its two leaves swing inwards from the
 * medallion knocker and warm light comes through.
 * `variant="lanterns"` (night v2): in the dark, five hanging lanterns light up one by one; then
 * they rise away and the night sky fades in.
 * `variant="vellum"` (minimal v2): a translucent vellum wrapper with a paper band and a stamp lies
 * over the invitation; the band slips off and the vellum slides up and away.
 * `variant="popper"` (confetti v2): a party popper on three paper sheets; it bursts confetti and a
 * round hole grows from its mouth through the sheets.
 * `variant="badge"` (summit v2): an access badge (`cover`) stands in a sleeve; it slides out and up,
 * then the sleeve drops away.
 * `variant="scroll"` (campus v2): a rolled diploma tied with a ribbon; the bow comes undone and the
 * two rolls part, unrolling the sheet onto the invitation.
 * `variant="veil"` (nikoh): a tulle bridal veil with a lace hem covers the invitation; it lifts
 * away upwards from a pearl-ringed monogram.
 * `variant="clouds"` (cloudlet): a pink and a blue cloud bank cover the invitation and drift apart
 * from a "?" seal; pink and blue dots fall.
 * `variant="pop"` (balloons): the giant reveal balloon floats in an evening of confetti; it swells,
 * pops into pink and blue pieces and the night fades to the invitation.
 * `variant="moon"` (lullaby): a blush cloud and a sky cloud part around a full-moon seal; stars fall.
 * `variant="teddy"`: a teddy bear peeks over a knitted blanket with a wooden button; the bear
 * ducks and the blanket slides down.
 * `variant="fireworks"`: a black sky with a gold dial; three shells burst, gold flies, night clears.
 * `variant="snowglobe"`: a small globe in the night; it shakes, a snowstorm fills the screen and
 * clears to the greeting.
 * `variant="frost"`: a frosted window pane lies over the greeting; a round hole melts in it.
 * `variant="bauble"` (archa): a dark fir-green evening; the garland lights come on around a red
 * glass bauble with the initials, then the bauble is drawn up and the warm room appears.
 * `variant="cakebox"` (cake): a striped patisserie box tied with a satin ribbon; the bow comes off,
 * the ribbons slide away and the lid lifts.
 * `variant="neon"` (neon): a dark room where a tube sign flickers on around the initials; it surges
 * and the view walks through it.
 * `variant="carnival"` (carnival): the big top's striped curtains under a scalloped valance; they are
 * drawn aside from a round ticket and paper stars fall.
 * `variant="bowtie"`: a split gift wrap, blush above and navy below meeting at a gold seam, with
 * the satin bow and the bow tie facing each other across a "?" button; the halves part up and down.
 * `variant="loom"` (atlas): six hanging lengths of ikat silk; they slide apart like warp threads
 * on a loom, alternately up and down, around a gold diamond seal.
 * `variant="cover"` (editorial v2): the closed magazine; its front cover (`cover`) flips open on the spine.
 */
export default function EnvelopeIntro({ children, openLabel, initials, pieces = 14, variant = "envelope", cover }: { children: ReactNode; openLabel: string; initials: string; pieces?: number; variant?: "envelope" | "leaves" | "door" | "cover" | "lanterns" | "vellum" | "popper" | "badge" | "scroll" | "loom" | "veil" | "cakebox" | "bauble" | "frost" | "clouds" | "pop" | "moon" | "snowglobe" | "fireworks" | "teddy" | "bowtie" | "carnival" | "neon"; cover?: ReactNode }) {
  const [stage, setStage] = useState<Stage>("sealed");
  const cardRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const started = useRef(false);
  // The bouquet intro holds a little longer so the seal and flowers are seen before they part.
  const timing = useRef(variant === "snowglobe" ? { wait: 2600, open: 2000 } : variant === "fireworks" ? { wait: 2800, open: 2000 } : variant === "teddy" ? { wait: 2800, open: 1700 } : variant === "bowtie" ? { wait: 2600, open: 1900 } : variant === "carnival" ? { wait: 2600, open: 1900 } : variant === "neon" ? { wait: 2700, open: 1700 } : variant === "cakebox" ? { wait: 2400, open: 1800 } : variant === "bauble" ? { wait: 2800, open: 1900 } : variant === "frost" ? { wait: 2600, open: 2000 } : variant === "moon" ? { wait: 2600, open: 1800 } : variant === "pop" ? { wait: 2800, open: 1900 } : variant === "clouds" ? { wait: 2600, open: 2000 } : variant === "veil" ? { wait: 2600, open: 2000 } : variant === "loom" ? { wait: 2400, open: 1900 } : variant === "scroll" ? { wait: 2600, open: 2300 } : variant === "badge" ? { wait: 2800, open: 2100 } : variant === "popper" ? { wait: 2800, open: 2300 } : variant === "vellum" ? { wait: 2400, open: 1800 } : variant === "lanterns" ? { wait: 3000, open: 1900 } : variant === "cover" ? { wait: 2600, open: 1700 } : variant === "door" ? { wait: 2600, open: 2000 } : variant === "leaves" ? { wait: 2400, open: 1700 } : { wait: 1400, open: 1500 });

  useEffect(() => {
    const list = timers.current;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      started.current = true;
      list.push(window.setTimeout(() => setStage("open"), 0));
    } else {
      list.push(window.setTimeout(() => open(false), timing.current.wait));
    }
    return () => list.forEach((id) => window.clearTimeout(id));
  }, []);

  function open(moveFocus: boolean) {
    if (started.current) return;
    started.current = true;
    setStage("opening");
    timers.current.push(window.setTimeout(() => {
      setStage("open");
      if (moveFocus) cardRef.current?.focus();
    }, timing.current.open));
  }

  return (
    <div className={`envelope-intro is-${stage}`}>
      {/* Without JavaScript there is no envelope: show the invitation. */}
      <noscript><style>{".envelope{display:none}.envelope-intro .envelope-card{opacity:1!important;transform:none!important}"}</style></noscript>
      <div className="envelope-card" ref={cardRef} tabIndex={-1}>{children}</div>
      {stage !== "open" && (
        <div className={`envelope envelope--${variant}`} aria-hidden={stage !== "sealed"}>
          {variant === "leaves" ? (
            <>
              <div className="leaves-veil" />
              <div className="leaves-panel leaves-panel--l" />
              <div className="leaves-panel leaves-panel--r" />
            </>
          ) : variant === "clouds" ? (
            <>
              <div className="cl-curtain cl-curtain--l" />
              <div className="cl-curtain cl-curtain--r" />
            </>
          ) : variant === "bowtie" ? (
            <>
              <div className="bt-half bt-half--top"><i /></div>
              <div className="bt-half bt-half--bottom"><i /></div>
            </>
          ) : variant === "veil" ? (
            <div className="veil-sheet"><div className="veil-rings" /><div className="veil-hem" /></div>
          ) : variant === "moon" ? (
            <>
              <div className="lu-night" />
              <div className="lu-curtain lu-curtain--l" />
              <div className="lu-curtain lu-curtain--r" />
            </>
          ) : variant === "teddy" ? (
            <>
              <div className="td-wall" />
              <div className="td-guest" />
              <div className="td-blanket" />
            </>
          ) : variant === "fireworks" ? (
            <>
              <div className="fw-night" />
              <div className="fw-shells"><i /><i /><i /></div>
              <div className="fw-sparks">{stage === "opening" && burst.map((piece, index) => <i key={index} style={{ ...piece, "--c": ["#E8C36A", "#F7E3B5", "#B8893A", "#FFFFFF"][index % 4] } as React.CSSProperties} />)}</div>
            </>
          ) : variant === "snowglobe" ? (
            <>
              <div className="sg-night" />
              <div className="sg-storm" />
            </>
          ) : variant === "frost" ? (
            <div className="fr-glass" />
          ) : variant === "bauble" ? (
            <div className="ar-night"><i className="ar-night-glow" /><i className="ar-night-thread" /></div>
          ) : variant === "carnival" ? (
            <>
              <div className="kn-drape kn-drape--l" />
              <div className="kn-drape kn-drape--r" />
              <div className="kn-pelmet" />
            </>
          ) : variant === "cakebox" ? (
            <div className="box-lid"><i className="box-ribbon box-ribbon--v" /><i className="box-ribbon box-ribbon--h" /><i className="box-bow" /></div>
          ) : variant === "neon" ? (
            <div className="nn-room"><i /></div>
          ) : variant === "door" ? (
            <>
              <div className="door-light" />
              <div className="door-leaf door-leaf--l" />
              <div className="door-leaf door-leaf--r" />
            </>
          ) : variant === "lanterns" ? (
            <>
              <div className="intro-dusk" />
              {[0, 1, 2, 3, 4].map((n) => <i key={n} className="intro-lantern" style={{ "--n": n } as React.CSSProperties}><b /></i>)}
            </>
          ) : variant === "popper" ? (
            <>
              <div className="pop-sheet pop-sheet--mint" />
              <div className="pop-sheet pop-sheet--coral" />
              <div className="pop-sheet pop-sheet--ink" />
              <div className="pop-burst">{stage === "opening" && burst.map((piece, index) => <i key={index} style={piece as React.CSSProperties} />)}</div>
            </>
          ) : variant === "pop" ? (
            <>
              <div className="bl-night" />
              <div className="bl-burst">{stage === "opening" && burst.map((piece, index) => <i key={index} style={piece as React.CSSProperties} />)}</div>
            </>
          ) : variant === "vellum" ? (
            <div className="vellum-sheet"><div className="vellum-band" /></div>
          ) : variant === "badge" ? (
            <>
              <div className="badge-wall" />
              <div className="badge-holder" aria-hidden="true">{cover}</div>
              <div className="badge-sleeve" />
            </>
          ) : variant === "scroll" ? (
            <>
              <div className="scroll-wall scroll-wall--t" />
              <div className="scroll-wall scroll-wall--b" />
              <div className="scroll-sheet" />
              <div className="scroll-roll scroll-roll--t" />
              <div className="scroll-roll scroll-roll--b" />
              <div className="scroll-bow"><i /><i /><i /><i /><i /></div>
            </>
          ) : variant === "loom" ? (
            <>
              {[0, 1, 2, 3, 4, 5].map((n) => <i key={n} className="loom-strip" style={{ "--n": n } as React.CSSProperties} />)}
            </>
          ) : variant === "cover" ? (
            <div className="cover-sheet" aria-hidden="true">{cover}<div className="cover-inside" /></div>
          ) : (
            <>
              <div className="envelope-back" />
              <div className="envelope-pocket" />
              <div className="envelope-flap" />
            </>
          )}
          <button type="button" className="envelope-seal" onClick={() => open(true)} aria-label={openLabel} disabled={stage !== "sealed"}>
            <span aria-hidden="true">{initials}</span>
          </button>
          <span className="envelope-hint" aria-hidden="true">{openLabel}</span>
        </div>
      )}
      {stage !== "sealed" && pieces > 0 && (
        <div className="envelope-sparkles" aria-hidden="true">
          {Array.from({ length: pieces }, (_, index) => (
            <i key={index} style={{ "--i": index, "--c": `var(--t-deco-${(index % 4) + 1}, var(--t-deco-1, var(--gold-soft)))`, "--delay": `${pieceDelays[index % pieceDelays.length]}ms` } as React.CSSProperties} />
          ))}
        </div>
      )}
    </div>
  );
}
