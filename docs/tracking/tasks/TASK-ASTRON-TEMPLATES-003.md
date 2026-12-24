---
id: TASK-ASTRON-TEMPLATES-003
title: Remaining templates redone as v2 art direction
feature: invitation-templates
status: IN_REVIEW
priority: HIGH
assignee: UI_UX_DESIGNER
sprint: SPRINT-PRODUCT-001
depends_on: [TASK-ASTRON-TEMPLATES-002]
labels: [templates, design, frontend, accessibility]
---

## Objective
Redo the remaining templates at the v2 level, one section and one commit per template, following `docs/workflows/ART-DIRECTED-TEMPLATE.md`.

## editorial («Журнал») — IN_REVIEW
- Spec: `docs/design/INVITATION-TEMPLATE-COLLECTION.md` §10.8.
- Original art from `generate-editorial-art.mjs`; hero, `templates-editorial.css`, cover-flip intro (`EnvelopeIntro variant="cover"`), registry tokens, Playfair font.
- No new data fields, API, migrations or dependencies.

### Acceptance criteria
- [x] Original art, ≤ 60 KB gzip (≈ 33 KB).
- [x] Distinct intro, reveal motion, `prefers-reduced-motion` respected.
- [x] uz/ru/en and all event types use the existing fields; long names fit at 390 and 360 px.
- [ ] Product Owner approves the design on the stand.

### Handoff notes
- Branch `feat/templates-v2-rest` (from `feat/template-heritage-v2`), committed locally, not pushed.
- Verified: tsc, eslint, `npm run validate`, unit tests, build; screenshots at 390 and 1280, intro and reduced motion at 390, catalogue card.
- Not verified: a real phone, Telegram's in-app browser, the builder preview. No QA run.
- Open PO decisions: the masthead words and sticker copy (especially the Uzbek); the vermilion intro cover.
