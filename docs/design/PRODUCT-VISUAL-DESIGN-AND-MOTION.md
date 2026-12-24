# Product visual design and motion — specification

- **Task:** TASK-ASTRON-UX-001 (design), implemented in TASK-ASTRON-FE-001
- **Owner:** UI/UX Designer · **Skills consulted:** `frontend/ui-ux-accessibility`, `frontend/frontend-performance`, `frontend/react-nextjs-development`
- **Figma:** N/A — no Figma file exists for this product. This document is the design source; the running app and the QA screenshots in TASK-ASTRON-FE-001 are the visual reference (Figma→frontend workflow §4, fields marked N/A with reason).
- **Accepted decisions kept:** ADR-001 catalogue-first journey (the catalogue stays the first screen; no separate marketing landing), three locales, existing templates and artwork.

## 1. Intent

The product sells a feeling: a beautiful invitation that guests open. The UI should feel like a stationery boutique — warm paper, deep ink, a single gold accent — and move like paper: soft, slow, physical. Motion explains (what is clickable, what changed, what was achieved) and never blocks a task.

## 2. Tokens

| Token | Value | Use |
|---|---|---|
| `--ink` | `#1f251e` | Text, primary buttons |
| `--paper` | `#f8f6f0` | Page background |
| `--paper-deep` | `#efece3` | Card wells, panels |
| `--sage` / `--sage-dark` | `#dfe7d8` / `#4f664f` | Secondary accent, links |
| `--gold` | `#b8925a` | Single celebratory accent (seal, sparkles, sheen) |
| `--line` | `#e4e2d8` | Hairlines |
| `--serif` | Playfair Display (latin + cyrillic) | Display headings, invitation names |
| `--sans` | Manrope (latin + cyrillic) | UI text |
| Radius | 2–4 px cards, 999 px chips | Stationery, not app-like |
| Shadow `--lift` | `0 24px 60px -18px rgba(31,37,30,.35)` | Hovered / floating cards |
| Motion `--ease-paper` | `cubic-bezier(.22,1,.36,1)` | All entrances and hovers |
| Durations | 180 ms (hover), 600–900 ms (entrance), 1.6 s (envelope) | |

Fonts are self-hosted at build time with `next/font` (no runtime request to Google, CSP stays `font-src 'self'`). DM Sans had no Cyrillic, so Russian UI text fell back to Arial; Manrope fixes this.

## 3. Effects by screen

| ID | Screen | Effect | Behaviour |
|---|---|---|---|
| E1 | Catalogue hero | Ambient aurora | Two blurred sage/gold glows drift slowly behind the hero (transform only, 18–24 s loop). Decorative, `aria-hidden`. |
| E2 | Catalogue hero | Staggered entrance | Eyebrow → heading → intro → steps fade up 12 px, 80 ms apart, once on load. |
| E3 | Catalogue hero (≥ 1024 px) | Floating card fan | The three templates as a fanned stack beside the copy, each floating on its own phase (±6 px). Hidden on smaller screens so the catalogue stays first. |
| E4 | Catalogue cards, template preview | 3D tilt + glare | On fine pointers only: the card tilts up to 6° toward the cursor, a soft light follows it, the card lifts (`--lift`). Resets on leave. Keyboard focus lifts without tilt. |
| E5 | Catalogue cards, "How it works" | Scroll reveal | Cards fade up as they enter the viewport (CSS scroll-driven animation where supported; elsewhere they are simply visible — no JS, no flash). |
| E6 | Filters | Active pill | Active chip ink-filled; hover lightens; transitions 180 ms. Fix the broken filter CSS. |
| E7 | Primary buttons | Sheen | A diagonal light sweeps across on hover/focus (pseudo-element transform). |
| E8 | Template preview | Paper float + light sweep | Artwork rises in on load and floats gently; one light sweep across the card after entrance. |
| E9 | Builder | Step transition | Each new step fades/slides in 16 px; the preview card floats; progress bar eases. |
| E10 | Public invitation | Envelope opening | Guest sees a sealed envelope with a gold wax seal; on tap/Enter (or automatically after 1.4 s) the flap opens in 3D, the card rises out and settles, gold sparkles drift for a few seconds. The invitation text is in the DOM from the start (screen readers and no-JS read it immediately); the envelope is a decorative overlay with a real "Open invitation" button. |
| E11 | Order page (published) | Celebration | Success mark draws in; a short confetti burst (canvas, ≤ 140 pieces, 2.5 s, then removed). |
| E12 | Catalogue | "How it works" strip | Three steps (choose → personalise → pay and share) under the grid with reveal; no prices or invented claims. |

## 4. States

- Hover/focus: every interactive element has a visible `:focus-visible` ring (2 px sage, 2 px offset). Hover effects never carry information that focus does not.
- Loading: the order page keeps its spinner; envelope never waits for network.
- Errors/empty: unchanged from current behaviour.
- Disabled: pay buttons at 55 % opacity with `cursor: wait` (existing).

## 5. Responsive behaviour

| Width | Hero | Grid | Envelope |
|---|---|---|---|
| ≥ 1024 px | Copy left, card fan right | 3 columns, tilt on | Envelope 440 px wide |
| 681–1023 px | Centered copy, no fan | 2 columns | Envelope 400 px |
| ≤ 680 px | Centered copy, shorter | 1 column, no tilt (coarse pointer) | Envelope fits width minus 28 px |

No horizontal overflow at 320–1440 px.

## 6. Accessibility and reduced motion

- `prefers-reduced-motion: reduce`: no aurora drift, no float, no tilt, no reveal, no confetti, no sparkles; the envelope is skipped and the invitation shows directly. Transitions limited to opacity.
- Decorative layers are `aria-hidden` and `pointer-events: none`.
- The envelope button has an accessible name ("Открыть приглашение" / "Taklifnomani ochish" / "Open invitation"), receives focus, opens on Enter/Space; after opening, focus moves to the invitation heading.
- Contrast: ink on paper ≥ 12:1; gold is decorative only, never used for text below 18 px.
- Header nav label fix: the catalogue link read "Неважно" ("any") — becomes "Шаблоны" / "Shablonlar" / "Templates".

## 7. Performance budget

- Animate only `transform`, `opacity`, `filter: blur` on fixed-size layers; no layout-affecting animation.
- Tilt uses one pointer listener per card, writes CSS variables inside `requestAnimationFrame`, and does nothing on coarse pointers.
- Confetti and sparkles stop and free their canvas after the burst.
- No new runtime dependency.

## 8. Open questions (Product Owner)

1. Should the envelope intro be optional per invitation (host toggle)? Default here: on for every published invitation.
2. Brand accent: gold `#b8925a` proposed; confirm or supply brand colours.
