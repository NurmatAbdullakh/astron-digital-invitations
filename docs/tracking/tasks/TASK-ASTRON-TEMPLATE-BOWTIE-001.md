---
id: TASK-ASTRON-TEMPLATE-BOWTIE-001
title: Gender reveal template "Bow or bow tie?"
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
A fashion-card design for gender reveal parties in the «Bantikmi yoki kapalak galstukmi?» theme.

## Acceptance criteria
- [x] Template `bowtie` in the registry (order 22, `genderparty`), with uz, ru and en name and description.
- [x] Original SVG art from `docs/design/templates-v2/generate-bowtie-art.mjs`.
- [x] Long names fit at 360 px; layout checked at 390 and 1280 px.
- [x] Split-wrap intro; motion is off with `prefers-reduced-motion`.
- [ ] Product Owner approves the design.

## Implementation notes
- Concept, palette, fonts and critique log: `docs/design/INVITATION-TEMPLATE-COLLECTION.md` §10.22.
- No data, API or dependency changes; `recommendedOrder` is unchanged.

## Handoff
- Owner: Art Director → Product Owner.
- Evidence: `docs/design/screenshots/templates-v2/bowtie-{390,1280}.jpg`.
- Not verified: a real phone, the intro on a published (paid) invitation and its opening animation, `prefers-reduced-motion` in a browser.
