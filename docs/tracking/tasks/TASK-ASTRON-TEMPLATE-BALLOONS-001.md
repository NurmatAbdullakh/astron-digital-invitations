---
id: TASK-ASTRON-TEMPLATE-BALLOONS-001
title: Gender reveal template "Balloons" (the big reveal)
feature: invitation-templates
status: IN_REVIEW
priority: HIGH
assignee: ART_DIRECTOR
sprint: SPRINT-001
estimate: 2
start_date: 2026-12-26
due_date:
depends_on: [TASK-ASTRON-OCCASION-TEMPLATES-001]
labels: [frontend, design]
---

## Objective
A design made for gender reveal parties: a giant reveal balloon, pink and blue balloons, confetti and bold modern type.

## Acceptance criteria
- [x] Template `balloons` in the registry (order 12, `genderparty`), with uz, ru and en name and description.
- [x] Original SVG art from `docs/design/templates-v2/generate-balloons-art.mjs`.
- [x] Long names and missing optional fields fit at 390 px; desktop layout checked at 1280 px.
- [x] Short balloon-pop intro; motion is off with `prefers-reduced-motion`.
- [ ] Product Owner approves the design.

## Implementation notes
- Concept, palette, fonts and critique log: `docs/design/INVITATION-TEMPLATE-COLLECTION.md` §10.16.
- No data, API or dependency changes.

## Handoff
- Owner: Art Director → Product Owner.
- Evidence: `docs/design/screenshots/templates-v2/balloons-{390,1280}.jpg`.
- Not verified: a real phone, the intro on a published (paid) invitation, `prefers-reduced-motion` in a browser.
- The "3 designs per occasion" tests fail until the sibling gender reveal templates land.
