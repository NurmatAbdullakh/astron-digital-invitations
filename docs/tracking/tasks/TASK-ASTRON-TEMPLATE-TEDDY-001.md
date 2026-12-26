---
id: TASK-ASTRON-TEMPLATE-TEDDY-001
title: Gender reveal template "Teddy Bear"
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
A plush, hand-crafted gender reveal design: a teddy bear with a pink and a blue gift box.

## Acceptance criteria
- [x] Template `teddy` in the registry (order 21, `genderparty`), with uz, ru and en name and description; `recommendedOrder` unchanged.
- [x] Original SVG art from `docs/design/templates-v2/generate-teddy-art.mjs`.
- [x] Long names fit at 390 px; desktop checked at 1280 px; catalogue card checked.
- [x] `teddy` intro; motion is off with `prefers-reduced-motion`.
- [ ] Product Owner approves the design.

## Implementation notes
- Concept, palette, fonts and critique log: `docs/design/INVITATION-TEMPLATE-COLLECTION.md` §10.22.
- No data, API or dependency changes. Fonts: Comfortaa added to `template-fonts.ts`; Caveat and Manrope reused.

## Handoff
- Owner: Art Director → Product Owner.
- Evidence: `docs/design/screenshots/templates-v2/teddy-{390,1280}.jpg`.
- Not verified: a real phone, a published invitation, `prefers-reduced-motion` in a browser.
