---
id: TASK-ASTRON-TEMPLATE-SNOWGLOBE-001
title: New Year template "Snow Globe"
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
A New Year greeting design: a snow globe with a winter town and the sender on a brass plate.

## Acceptance criteria
- [x] Template `snowglobe` in the registry (order 20, `newyear` only), with uz, ru and en name and description.
- [x] Original SVG art from `docs/design/templates-v2/generate-snowglobe-art.mjs`.
- [x] Greeting only (sender and text); checked at 390 px and 1280 px.
- [x] Shake-the-globe intro; motion is off with `prefers-reduced-motion`.
- [ ] Product Owner approves the design.

## Implementation notes
- Concept, palette and fonts: `docs/design/INVITATION-TEMPLATE-COLLECTION.md` §10.22.
- No data, API or dependency changes. `recommendedOrder` is unchanged.

## Handoff
- Owner: Art Director → Product Owner.
- Evidence: screenshots in `docs/design/screenshots/templates-v2/snowglobe/` (production build).
- Not verified: a real phone, `prefers-reduced-motion` in a browser, a paid published invitation (the intro was checked with a temporary local `envelope` prop).
- Found, not fixed: `/invite` data without `subtype`/`age` strings throws in `withTurnedCommaFallback` for templates that use it.
- Next step: Product Owner review.
