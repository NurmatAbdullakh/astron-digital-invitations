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

## night («Yulduzli tun», lantern sky) — IN_REVIEW
- Spec: `docs/design/INVITATION-TEMPLATE-COLLECTION.md` §10.9.
- Original art from `generate-night-art.mjs`; hero, constellation initials, `templates-night.css`, lantern intro (`EnvelopeIntro variant="lanterns"`), registry tokens, Forum font.
- No new data fields, API, migrations or dependencies.

### Acceptance criteria
- [x] Original art, ≤ 60 KB gzip (≈ 26 KB).
- [x] Distinct intro, reveal motion, `prefers-reduced-motion` respected.
- [x] uz/ru/en and all event types use the existing fields; long names fit at 390 and 360 px.
- [ ] Product Owner approves the design on the stand.

### Handoff notes
- Same branch `feat/templates-v2-rest`, committed locally, not pushed.
- Verified: tsc, eslint, `npm run validate`, unit tests, build; screenshots at 390, 360 and 1280, intro and reduced motion at 390, catalogue card, preview page.
- Not verified: a real phone, Telegram's in-app browser, the builder preview. No QA run.
- Open PO decisions: the updated catalogue description (uz/ru/en); the 3 s intro length; Forum shows ‘ in place of ʻ.

## minimal («Минимал», letterpress) — IN_REVIEW
- Spec: `docs/design/INVITATION-TEMPLATE-COLLECTION.md` §10.10.
- Original art from `generate-minimal-art.mjs`; hero, monogram, `templates-minimal.css`, vellum intro (`EnvelopeIntro variant="vellum"`), registry tokens and description, Spectral font.
- No new data fields, API, migrations or dependencies. The template id and its event types are unchanged.

### Acceptance criteria
- [x] Original art, ≤ 60 KB gzip (≈ 50 KB).
- [x] Distinct intro, reveal motion, `prefers-reduced-motion` respected.
- [x] uz/ru/en and all event types use the existing fields; long names fit at 390 and 360 px.
- [ ] Product Owner approves the design on the stand.

### Handoff notes
- Same branch `feat/templates-v2-rest`, committed locally, not pushed.
- Verified: tsc, eslint, `npm run validate`, unit tests, build; screenshots at 390, 360 and 1280, intro, opening and reduced motion at 390, catalogue card, preview page.
- Not verified: a real phone, Telegram's in-app browser (`backdrop-filter` of the vellum), the builder preview. No QA run.
- Open PO decisions: the new catalogue description (uz/ru/en); the cinnabar accent instead of the old plum; the monogram of a family line takes its first and last word (e.g. «Karimovlar oilasi» → K, O).

## confetti («Конфетти», paper party) — IN_REVIEW
- Spec: `docs/design/INVITATION-TEMPLATE-COLLECTION.md` §10.11.
- Original art from `generate-confetti-art.mjs`; hero, `templates-confetti.css`, party-popper intro (`EnvelopeIntro variant="popper"`), registry tokens and description, Nunito and Caveat fonts.
- No new data fields, API, migrations or dependencies. The template id and its event types are unchanged.

### Acceptance criteria
- [x] Original art, ≤ 60 KB gzip (≈ 16 KB).
- [x] Distinct intro, reveal motion, `prefers-reduced-motion` respected.
- [x] uz/ru/en and the template's event types use the existing fields; long names fit at 390 and 360 px.
- [ ] Product Owner approves the design on the stand.

### Handoff notes
- Same branch `feat/templates-v2-rest`, committed locally, not pushed.
- Verified: tsc, eslint, `npm run validate`, unit tests, build; screenshots at 390, 360 and 1280, intro, opening and reduced motion at 390, catalogue card, preview page.
- Not verified: a real phone, Telegram's in-app browser and older Safari (the hole animation needs CSS `@property`), the builder preview. No QA run.
- Open PO decisions: the new catalogue description (uz/ru/en); confetti stays for birthday and graduation only; Caveat shows ‘ in place of ʻ.

## summit («Саммит», the atrium) — IN_REVIEW
- Spec: `docs/design/INVITATION-TEMPLATE-COLLECTION.md` §10.12.
- Original art from `generate-summit-art.mjs`; hero, `templates-summit.css`, access-badge intro (`EnvelopeIntro variant="badge"`, `SummitBadge`), registry tokens and description, Noto Serif Display and a `cyrillic-ext` Manrope.
- No new data fields, API, migrations or dependencies. The template id and its event types are unchanged.

### Acceptance criteria
- [x] Original art, ≤ 60 KB gzip (≈ 15 KB).
- [x] Distinct intro, reveal motion, `prefers-reduced-motion` respected.
- [x] uz/ru/en and all event types use the existing fields; long names and company names fit at 390 and 360 px.
- [ ] Product Owner approves the design on the stand.

### Handoff notes
- Same branch `feat/templates-v2-rest`, committed locally, not pushed.
- Verified: tsc, eslint, `npm run validate`, unit tests, build; screenshots at 390, 360 and 1280, intro and opening, catalogue card, preview page.
- Not verified: a real phone, Telegram's in-app browser, the builder preview. No QA run.
- Open PO decisions: the new catalogue description (uz/ru/en); summit stays recommended for corporate only; the countdown title says «До праздника» for company events too (shared copy).

