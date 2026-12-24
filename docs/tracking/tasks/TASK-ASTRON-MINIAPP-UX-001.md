---
id: TASK-ASTRON-MINIAPP-UX-001
title: Mini App mobile UX (keyboard, swipes, tab bar, language picker)
feature: telegram-mini-app
status: IN_PROGRESS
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
- Owner: UI/UX Designer → Frontend.
- Evidence: design spec; `npm run validate`. No production code changed; nothing tested on devices.
- Blockers: none.
- Next step: implement in the order 2, 1, 3, 4.
