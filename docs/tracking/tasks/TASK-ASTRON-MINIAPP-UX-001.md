---
id: TASK-ASTRON-MINIAPP-UX-001
title: Mini App mobile UX (keyboard, swipes, tab bar, language picker)
feature: telegram-mini-app
status: IN_REVIEW
priority: HIGH
assignee: FRONTEND
sprint: SPRINT-PRODUCT-001
depends_on: [TASK-ASTRON-TELEGRAM-001]
labels: [telegram, mini-app, mobile, ux, frontend]
---

## Objective
Fix the four problems the PO found on iPhone inside Telegram, per `docs/design/MINI-APP-MOBILE-UX.md`.

## Acceptance criteria
- [ ] Builder: focused field and primary button stay visible above the keyboard; the preview control never covers inputs.
- [ ] Vertical swipes do not close the Mini App (Bot API 7.7+), with the documented fallback.
- [ ] Phones get the bottom tab bar; desktop navigation is unchanged.
- [ ] Undetermined language shows the picker once and the choice is remembered.
- [ ] The spec's test checklist is run on real clients.

## Implementation notes
Issue 4 also needs a change to the bot reply URLs and a re-run of `scripts/telegram-setup.mjs` (production, needs PO approval).

## Handoff
- Owner: Frontend → PO review and real-device test.
- Done: all four fixes; menu button URL in `scripts/telegram-setup.mjs` is now `/`; bot buttons for unsupported languages open `/` or `/?next=my`.
- Evidence: tsc, eslint, `npm run validate`, unit tests (67), `npm run build`, `scripts/smoke-check.sh` on `next start`. Headless Chrome with touch emulation: field and Next visible on steps 1–6 at 375×337 (keyboard-sized viewport); preview hides the footer; language sheet saves and switches; `/?next=my` uses the saved choice; desktop has no tab bar. Screenshots in `docs/design/screenshots/mini-app-ux/`.
- Not verified: no real iPhone/Android/Telegram client (swipes, BackButton, real keyboard, safe areas, `start_param`/`language_code` redirect, closing confirmation). The spec's test checklist and QA are open.
- Note: as the spec says, a focused text field on a touch device counts as keyboard open, so the builder may start in the compact layout (and the search tab may hide the bar) if a client focuses without showing the keyboard. Check on iPhone.
- Blockers: none.
- Next step: review and merge, deploy, then (with PO approval) re-run `scripts/telegram-setup.mjs` on production.

## Follow-up (PO, 2026-12-24)
- Home screen heading removed visually (kept as a visually hidden `h1` for screen readers and SEO).
- Search page: visible "back to catalogue" link and Telegram BackButton returning to the catalogue (PO, 2026-12-25).
