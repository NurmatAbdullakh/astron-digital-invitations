---
id: TASK-ASTRON-TEMPLATES-002
title: Heritage v2 art-directed template and long-name fit
feature: invitation-templates
status: IN_REVIEW
priority: HIGH
assignee: UI_UX_DESIGNER
sprint: SPRINT-PRODUCT-001
depends_on: [TASK-ASTRON-TEMPLATES-001]
labels: [templates, design, frontend, accessibility]
---

## Objective
Redo `heritage` («Узоры» / «Naqsh») at the botanical v2 level, following `docs/workflows/ART-DIRECTED-TEMPLATE.md`, and fix the clipped long name in botanical at 390 px.

## Scope
- Concept and spec: `docs/design/INVITATION-TEMPLATE-COLLECTION.md` §10.6–10.7.
- Original art from `generate-heritage-art.mjs`; hero, `templates-heritage.css`, gate intro (`EnvelopeIntro variant="door"`), registry tokens, El Messiri font.
- No new data fields, API, migrations or dependencies.

## Acceptance criteria
- [x] Original art, ≤ 60 KB gzip (≈ 11 KB).
- [x] Distinct intro, reveal motion, `prefers-reduced-motion` respected.
- [x] uz/ru/en and all event types use the existing fields.
- [x] Long names fit in botanical and heritage at 390 px.
- [ ] Product Owner approves the design on the stand.

## Handoff notes
- Branch `feat/template-heritage-v2` (from `feat/manual-card-payment`), committed locally, not pushed.
- Verified: tsc, eslint, `npm run validate`, unit tests, build; screenshots at 390 and 1280. No QA run.
- Not verified: a real phone and Telegram's in-app browser; the builder preview was not screenshotted.
- Open PO decisions: recommend heritage for wedding first (today `family`, `wedding`); keep the new description copy; keep the turning medallion.
