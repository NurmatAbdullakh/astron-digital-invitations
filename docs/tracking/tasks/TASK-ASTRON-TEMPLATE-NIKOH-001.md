---
id: TASK-ASTRON-TEMPLATE-NIKOH-001
title: Wedding template "Nikoh" (ivory lace)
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
A design made for weddings: classic ivory with bridal lace, pearls, champagne-gold rings and white peonies and jasmine.

## Acceptance criteria
- [x] Template `nikoh` in the registry (order 9, `wedding`), with uz, ru and en name and description.
- [x] Original layered SVG art from `docs/design/templates-v2/generate-nikoh-art.mjs`.
- [x] All builder fields, long names and empty optional fields fit at 390 px; desktop layout checked at 1280 px.
- [x] Short veil intro; motion is off with `prefers-reduced-motion`.
- [ ] Product Owner approves the design.

## Implementation notes
- Concept, palette, fonts and critique log: `docs/design/INVITATION-TEMPLATE-COLLECTION.md` §10.14.
- No data, API or dependency changes.
- `recommendedOrder` is not touched (it is changed by the parallel `atlas` work).

## Handoff
- Owner: Art Director → Product Owner.
- Evidence: screenshots in `docs/design/screenshots/templates-v2/nikoh/`; checks listed in the PR.
- Not verified: a real phone, the intro on a published (paid) invitation, `prefers-reduced-motion` in a browser.
- Questions: should `nikoh` be one of the three recommended wedding designs? Is the Comforter script for the names right?
- Next step: review the PR; rebase after `atlas` if both change the template count.
