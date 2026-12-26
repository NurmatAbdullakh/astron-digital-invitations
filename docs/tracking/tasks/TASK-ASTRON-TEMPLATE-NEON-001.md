---
id: TASK-ASTRON-TEMPLATE-NEON-001
title: Birthday template "Neon Night"
feature: invitation-templates
status: IN_REVIEW
priority: HIGH
assignee: ART_DIRECTOR
sprint: SPRINT-001
estimate: 2
start_date: 2026-12-26
due_date:
depends_on: [TASK-ASTRON-SALES-PATH-001]
labels: [frontend, design]
---

## Objective
A birthday design for grown-up night parties: neon signs, a mirror ball and coloured light on a dark brick wall.

## Acceptance criteria
- [x] Template `neon` in the registry (order 17, `birthday`), with uz, ru and en name and description.
- [x] Original layered SVG art from `docs/design/templates-v2/generate-neon-art.mjs`.
- [x] Optional age in a neon ring; long Uzbek names fit at 390 px; desktop checked at 1280 px.
- [x] Sign intro; motion is off with `prefers-reduced-motion`.
- [ ] Product Owner approves the design.

## Implementation notes
- Concept, palette, fonts and critique log: `docs/design/INVITATION-TEMPLATE-COLLECTION.md` §10.22.
- New `next/font/google` fonts: Pacifico and Monoton. No data, API or dependency changes.
- `recommendedOrder` is unchanged.

## Handoff
- Owner: Art Director → Product Owner.
- Evidence: screenshots in `docs/design/screenshots/templates-v2/neon/` (taken on the dev server).
- Checks: `eslint . --quiet`, `tsc --noEmit` and 100 unit tests pass.
- Not verified: production build, a real phone, the live countdown and the intro opening (the dev server did not hydrate in headless Chrome), `prefers-reduced-motion` in a browser.
- Question for the PO: the shared birthday sample says "Malika turns 7"; should `neon` show an adult sample?
