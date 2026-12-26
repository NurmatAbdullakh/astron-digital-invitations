---
id: TASK-ASTRON-TEMPLATE-CARNIVAL-001
title: Birthday template "Carnival"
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
A children's birthday design: a vintage circus poster with a striped big top and a carousel horse.

## Acceptance criteria
- [x] Template `carnival` in the registry (order 18, `birthday`), with uz, ru and en name and description.
- [x] Original SVG art from `docs/design/templates-v2/generate-carnival-art.mjs`.
- [x] Optional age on the rosette; long names fit at 390 px; desktop checked at 1280 px.
- [x] Curtain intro; motion is off with `prefers-reduced-motion`.
- [ ] Product Owner approves the design.

## Implementation notes
- Concept, palette, fonts and critique log: `docs/design/INVITATION-TEMPLATE-COLLECTION.md` §10.22.
- No data, API or dependency changes. Adds the Lobster and Oswald fonts.

## Handoff
- Owner: Art Director → Product Owner.
- Evidence: `docs/design/screenshots/templates-v2/carnival-{390,1280}.jpg` (dev server).
- Order 17 is left for a sibling design built on its own branch.
- Not verified: production build, a real phone, the timed intro on a published invitation (the dev server does not hydrate under CSP), `prefers-reduced-motion` in a browser.
- Found, not fixed (older code): `/invite?data=` without `subtype` or `age` crashes for templates that use `withTurnedCommaFallback`.
