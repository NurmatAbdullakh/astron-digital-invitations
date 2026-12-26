---
id: TASK-ASTRON-TEMPLATE-FIREWORKS-001
title: New Year greeting template "Fireworks"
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
A New Year greeting design (sender and text only): gold fireworks, a deco dial at 00:00 and a city at night.

## Acceptance criteria
- [x] Template `fireworks` in the registry (order 19, `newyear` only), with uz, ru and en name and description; recommendations unchanged.
- [x] Original SVG art from `docs/design/templates-v2/generate-fireworks-art.mjs`.
- [x] Checked at 390 px and 1280 px.
- [x] Short midnight intro (`fireworks` variant); motion is off with `prefers-reduced-motion`.
- [ ] Product Owner approves the design.

## Implementation notes
- Concept, palette and fonts: `docs/design/INVITATION-TEMPLATE-COLLECTION.md` §10.22.
- No data, API or dependency changes.

## Handoff
- Owner: Art Director → Product Owner.
- Evidence: screenshots in `docs/design/screenshots/templates-v2/fireworks/` (production build, `next start`). The intro was shot with a temporary `envelope` flag on the shared preview page, not committed.
- Not verified: a real phone, `prefers-reduced-motion` in a browser, a published invitation.
- Next step: Product Owner review.
