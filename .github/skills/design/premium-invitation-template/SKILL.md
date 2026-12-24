---
name: premium-invitation-template
description: Build one premium, art-directed invitation template (original layered SVG art, motion, screenshot self-critique) on the Astron template system, at a controlled token cost. Use for any new or redesigned invitation template.
---
# Premium invitation template

## Mission
One template per run, at the level of the botanical v2 «Garden letter» flagship (PO-approved 2026-12-23), and as cheaply as possible.

## Reference implementation: read these and copy the patterns
| What | File |
|---|---|
| Template registry (meta, event types, tokens, fonts, envelope) | `src/lib/invitations/templates.ts` |
| Page assembly and shared blocks | `src/components/invitations/TemplatePage.tsx`, `InvitationBlocks.tsx` |
| Hero | `src/components/invitations/heroes/BotanicalHero.tsx` |
| Motion (reveal, parallax, ambient effect) | `src/components/invitations/TemplateMotion.tsx` |
| Envelope intro | `src/components/invitations/EnvelopeIntro.tsx` |
| Template CSS | `src/app/templates-botanical.css` (per template), `src/app/templates.css` (shared) |
| Fonts | `src/app/template-fonts.ts` |
| Art generator, so art can be regenerated | `docs/design/templates-v2/generate-botanical-art.mjs` → `public/templates/botanical/*.svg` |
| Concept write-up format | `docs/design/INVITATION-TEMPLATE-COLLECTION.md` §10 |

Do not re-read the whole repository. Open other files only when the change touches them.

## Steps
1. **Concept, written into the spec as a new §10.x.** Cover mood, references in words, palette roles with hex values and contrast ratios, fonts, the hero at 390 and 1280 px, the signature moment, the envelope and the ambient motion.
2. **Art.** Write `docs/design/templates-v2/generate-<id>-art.mjs` and output `public/templates/<id>/*.svg`:
   - layers: back, mid and front;
   - hundreds of paths for the main pieces;
   - gradients and opacity for depth;
   - paper grain through `feTurbulence` or a small tile.

   Budget: ≤ 160 KB raw for the template, loaded only on its pages. Round coordinates to 1 decimal.
3. **Build.**
   - Registry entry, hero, `templates-<id>.css` and fonts.
   - Every section is styled: message, date, countdown, place, closing and footer.
   - The catalogue thumb and the builder preview look rich too.
4. **Self-critique, at most 3 rounds.**
   - Run `npm run -s build`, then `npx next start -p 3072`. Never use port 3060; that is the PO's stand.
   - Then run `npm run -s shots -- <id>`.
   - Score each item 1–10. Fix the lowest score first.
   - Stop when every score is ≥ 8 or after round 3, and report any that are still below 8.
5. **Checks.** `npx tsc --noEmit`, `npx eslint .`, `npm run -s test:unit` (extend the contrast test), `npm run -s validate`, `npm run -s build`.
6. **Commit locally.** Stage only `src`, `public` and `docs`. Save 2 final screenshots, 390 and 1280, to `docs/design/screenshots/templates-v2/<id>-{390,1280}.jpg`.

## Rubric: every item must score ≥ 8
| Item | 8 means |
|---|---|
| Richness | Layered illustration and material; nothing looks like a plain card or a flat colour block |
| Originality | Its own concept; not another template recoloured, and not an imitation of a known product |
| Emotion | The hero and the signature moment create a feeling that fits the event |
| Typography | A pairing with character; names, date and numerals are composed, not just set |
| Composition | Clear hierarchy, rhythm and spacing; art never covers text |
| Craft | No overflow, seams, clipping or glitches; long names fit at 360 px |
| Mobile | 390 px is the primary design, not a squeezed desktop |

## Test data
- **Must look complete** with only hosts, title and date filled.
- **Long names:** «Abdulazizbek va Mohinabonu» and «Александр и Екатерина».
- **Languages:** uz, ru and en.

## Token budget
- **Screenshots.** Only through `npm run -s shots`: 1x, viewport-sized, JPEG. Never full-page retina PNGs.
  - Look at the 390 shot every round.
  - Look at 1280 only in the final round, or when the desktop layout changed.
- **Rounds.** At most 3 critique rounds; record changes in a short list.
- **Models.** Spend reasoning on the concept and the critique; layout fixes and checks are mechanical. A lead may run the build and fix steps on a cheaper model and keep the expensive one for concept and final scoring.
- **Report.** Short; no long logs.
- **Scope.** No QA pass unless the PO asks.

## Rules
- Only the existing data fields; no migrations, API or new npm dependencies.
- Fonts: `next/font/google`, Latin and Cyrillic, with ʻ ‘ ’ verified; `preload: false` for template fonts.
- AA contrast, visible focus, 44 px targets, decorative art `aria-hidden`, `prefers-reduced-motion` turns all motion off.
- Draw everything from scratch: no traced or copied artwork, brands or competitor designs. Licensed outside assets need an entry in `docs/design/ASSET-LICENSES.md` before use.
