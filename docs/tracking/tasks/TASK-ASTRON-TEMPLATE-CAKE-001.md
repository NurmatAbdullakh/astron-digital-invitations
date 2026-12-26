---
id: TASK-ASTRON-TEMPLATE-CAKE-001
title: Birthday template "Celebration Cake"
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
A third design made for birthdays: a tall layered cake with candles, ribbons and sprinkles in peach, cream and raspberry.

## Acceptance criteria
- [x] Template `cake` in the registry (order 16, `birthday`), with uz, ru and en name and description; third in the birthday recommendations.
- [x] Original layered SVG art from `docs/design/templates-v2/generate-cake-art.mjs`.
- [x] Optional age shown as number candles; a long name fits at 390 px; desktop checked at 1280 px.
- [x] Short cake-box intro; motion is off with `prefers-reduced-motion`.
- [ ] Product Owner approves the design.

## Implementation notes
- Concept, palette, fonts and critique log: `docs/design/INVITATION-TEMPLATE-COLLECTION.md` §10.21.
- No data, API or dependency changes.

## Handoff
- Owner: Art Director → Product Owner.
- Evidence: screenshots in `docs/design/screenshots/templates-v2/cake/` (taken on the dev server).
- Checks: `tsc` passes; unit tests fail only on the "3 designs per occasion" cases that wait for sibling templates.
- Not verified: production build, a real phone, the intro animation on a published invitation, `prefers-reduced-motion` in a browser.
- Next step: merge with the sibling templates (registry, count tests, spec numbering).
