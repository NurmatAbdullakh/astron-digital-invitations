---
id: TASK-ASTRON-TEMPLATE-ATLAS-001
title: Atlas wedding template (Margilan khan-atlas)
feature: invitation-templates
status: IN_REVIEW
priority: MEDIUM
assignee: ART_DIRECTOR
sprint: SPRINT-001
estimate: 2
start_date: 2026-12-26
due_date:
depends_on: []
labels: [frontend, design]
---

## Objective
Product Owner: «To'y uchun mos produktlar qo'shsin» — add designs made for weddings. This task adds one: `atlas`, a modern Uzbek wedding in khan-atlas ikat silk. Concept: `docs/design/INVITATION-TEMPLATE-COLLECTION.md` §10.14.

## Acceptance criteria
- [x] Original layered SVG art from `docs/design/templates-v2/generate-atlas-art.mjs`.
- [x] Registered with uz/ru/en name and description, `recommendedFor: ["wedding"]`.
- [x] All builder fields, long names, empty optional fields, 360–430 px and desktop, reduced motion.
- [x] Intro animation in the style of the other v2 templates.
- [x] Screenshot self-critique, every score ≥ 8.
- [ ] Product Owner approves the design.

## Implementation notes
- Wedding recommendations are now `atlas`, `botanical`, `heritage`; `night` left the top 3 and stays in the full list.
- No new data fields, API, migration or npm dependency. New font: Oranienbaum (`next/font/google`).
- The «new» badge in the catalogue is still on `botanical` (not changed here).

## Handoff
Branch `feat/template-atlas`, stacked on `feat/catalog-sales-path` (PR #46). Screenshots: `docs/design/screenshots/templates-v2/atlas/`. The intro screenshot was taken with a temporary local flag on `/invite`, reverted before commit.
