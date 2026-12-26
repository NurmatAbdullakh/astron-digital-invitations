---
id: TASK-ASTRON-TEMPLATE-CLOUDLET-001
title: Gender reveal template "Cloudlet" (two skies)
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
A design made for gender reveal parties: paper clouds in pink and blue, a two-colour balloon with a "?" and a cloud-curtain intro.

## Acceptance criteria
- [x] Template `cloudlet` in the registry (order 11, `genderparty`), with uz, ru and en name and description.
- [x] Original SVG art from `docs/design/templates-v2/generate-cloudlet-art.mjs`.
- [x] Long names fit at 360 and 390 px; desktop layout checked at 1280 px.
- [x] Cloud intro; motion is off with `prefers-reduced-motion` (CSS).
- [ ] Product Owner approves the design.

## Implementation notes
- Concept, palette, fonts and critique log: `docs/design/INVITATION-TEMPLATE-COLLECTION.md` §10.16.
- No data, API or dependency changes.

## Handoff
- Owner: Art Director → Product Owner.
- Evidence: `docs/design/screenshots/templates-v2/cloudlet-{390,1280}.jpg`.
- The "3 designs per occasion" unit test stays red until the sibling templates land.
- Not verified: a real phone, the intro on a published (paid) invitation, `prefers-reduced-motion` in a browser, a full mobile walk of the builder.
- Next step: merge with the sibling genderparty templates (registry, count tests and docs section will conflict), then PO review.
