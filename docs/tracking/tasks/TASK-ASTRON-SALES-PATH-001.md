---
id: TASK-ASTRON-SALES-PATH-001
title: Shorter path from catalogue to payment, card transfer only
feature: sales-path
status: IN_REVIEW
priority: HIGH
assignee: FRONTEND_ENGINEER
sprint: SPRINT-001
estimate: 3
start_date: 2026-12-26
due_date:
depends_on: []
labels: [frontend, backend]
---

## Objective
Feedback from the Product Owner and the audit (`docs/product/CATALOG-SALES-PATH-AUDIT.md`, P0 1–4): the guest is asked
one question first, sees the price early, fills in less, and pays by card transfer only.

## Acceptance criteria
- [x] One card-transfer button on the review step; no Click/Payme in guest copy.
- [x] The API refuses new Click/Payme checkouts unless `ONLINE_PROVIDERS_ENABLED=true`; callbacks are unchanged.
- [x] Price (server config) and "5 minutes · permanent link + QR" on the first screen and the design page.
- [x] First screen asks the event type, then shows three recommended designs; the full list shows each design once.
- [x] A design opened without a chosen event asks for it before the builder.
- [x] Deep links by event type and language (`docs/marketing/DEEP-LINKS.md`).
- [x] Builder has 5 steps; event type and title can be changed on review.

## Implementation notes
- Recommended order: `recommendedOrder` in `src/lib/invitations/templates.ts` (wedding: botanical, heritage, night).
- The auto-rotating carousel is removed.
- Changing the event on review moves the browser draft to the new event's slot; the server draft is the same one.
- `src` is passed through the URL only (no database column).
- See ADR-003.

## Not in this change
Telegram reminders, analytics events (audit P0-5), "Ko‘p tanlanadi" badge.

## Handoff
- Owner: Frontend Engineer → Product Owner.
- Evidence: typecheck, eslint, unit and integration tests, `npm run validate`, `npm run build`, headless Chrome walk at
  375 px (`docs/design/screenshots/sales-path/`), including a simulated Telegram start parameter.
- Not checked: a real Telegram client, the @BotFather Main Mini App setting, a real phone keyboard.
- Blockers: none.
- Next step: merge PR #45 first, then this one.
