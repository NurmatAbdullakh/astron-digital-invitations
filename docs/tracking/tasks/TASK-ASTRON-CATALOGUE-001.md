---
id: TASK-ASTRON-CATALOGUE-001
title: Cinematic streaming-style template catalogue
feature: invitation-templates
status: IN_REVIEW
priority: MEDIUM
assignee: TEAM_LEAD
sprint: SPRINT-PRODUCT-001
depends_on: [TASK-ASTRON-TEMPLATES-001]
labels: [design, frontend, catalogue]
---

## Objective
PO request: present the catalogue like a film streaming site (hero carousel, category filters, scrolling card rows). Only the layout pattern of the reference is used; no third-party brand or assets.

## Acceptance criteria
- [x] Hero carousel with 2–3 featured templates (botanical first, "Новинка"): autoplay 6 s, pause button, paused on hover, focus and touch, off with reduced motion, dots and swipe.
- [x] Sticky category chips; the filter stays in the existing `?category=` parameter. A selected category shows a filtered grid.
- [x] One scroll-snap row per event type, arrows on fine pointers, portrait posters with "Choose" and preview actions.
- [x] Event category pages restyled with the same header and a row of their templates.
- [x] uz, ru, en; SEO metadata unchanged. `/[locale]` only redirects, so it needed no change.

## PO decisions (round 2)
1. The botanical badge is «Новинка» (uz «Yangi», en «New»). All templates cost the same, so nothing suggests a higher price.
2. The template preview page is dark like the catalogue; the invitation keeps its own colours.
3. Add search to the header.
4. Add «Мои приглашения», device-only (accounts stay out of scope).
5. Review screenshots must be true 390 px.

## Acceptance criteria (round 2)
- [x] Badge renamed in uz, ru and en.
- [x] Dark preview page with the existing CTAs; the main CTA stays in reach on mobile.
- [x] `/[locale]/templates?q=` filters in the browser by name, description and event type in all three languages; empty state with reset.
- [x] `/[locale]/my` lists this browser's invitations with thumb, names, date, status and Continue/Open; empty state links to the catalogue; `noindex`; tokens go only in the Authorization header.
- [x] `npm run -s shots` emulates a real 390 px viewport; `--path` and `--storage` capture other pages.

## Handoff
- Owner: Team Lead → Product Owner.
- Evidence: `tsc`, `eslint`, `test:unit` (includes search tests), `validate`, `build`; `docs/design/screenshots/catalogue-{390,1280}.jpg`, `catalogue-search-390.jpg`, `preview-dark-390.jpg`, `my-390.jpg`. The published card in `my-390.jpg` is a test-database row marked published by hand, not a real payment.
- Not verified: real iOS/Android devices, screen reader, the pending-payment card, clicking through Continue/Open and typing in the search field in a browser.

## Fix: a second invitation after payment (approved by the PO)
- Bug: the builder keeps one draft per language, event type and template, so after payment the same combination reopened the paid invitation, which cannot be edited.
- Fix: on open the builder checks the server status. `paid`, `published` and `cancelled` start an empty draft (with a link to the paid one); `pending_payment` asks «Продолжить оплату» / «Создать новое»; drafts are unchanged. The old invitation keeps its access token, so it stays in «Мои приглашения».
- Evidence: `tsc`, `eslint`, `test:unit` (46, includes `draft-sync.test.ts`), `validate`, `build`; headless Chrome against the test database (published and pending rows set by hand, then deleted): published → empty draft, notice, both listed in `/ru/my`; pending → both choices work; draft restored as before.
- Not verified: a real payment, uz/en in a browser, visual check of the new notice.
- Known limit: if an old pending payment is later cancelled after «Создать новое», that old entry's «Продолжить» in `/my` opens the builder's current draft, not the old one.
