---
id: TASK-ASTRON-PAYMENT-STEPPER-001
title: Step-by-step manual card payment on the order page
feature: manual-payment
status: IN_REVIEW
priority: HIGH
assignee: FRONTEND_ENGINEER
sprint: SPRINT-001
estimate: 1
start_date: 2026-12-25
due_date:
depends_on: [TASK-ASTRON-MANUALPAY-TEST-001]
labels: [frontend, checkout, manual-payment]
---

## Objective
Product Owner: the payment must have the same steps as filling in the invitation. The manual card
transfer on the order page uses the builder's step frame.

## Acceptance criteria
- [x] Steps: amount and card → transfer ("I have paid") → receipt upload → result, with "STEP n OF 4" progress.
- [x] Test mode: step 1 cannot be left until the backend recorded the card copy.
- [x] Back button and Telegram BackButton on steps 2–4 until the receipt is accepted.
- [x] A reload lands on the step matching server state (card copied, receipt submitted, rejected, published).
- [x] The published link and QR code are step 4 at 100%; review and rejected → re-upload states are step 4.
- [x] Click/Payme order pages are unchanged. Backend payment semantics are unchanged.

## Implementation notes
- `ManualPayment.tsx` holds the four steps (`ManualInstructions.tsx` was merged into it) and reuses the `guided-*` classes;
  `.is-payment` in `catalog-first.css` drops the preview column.
- `manualInstructions()` now answers `{ card: null }` for a delivered manual order, so a reload keeps the step frame.
  It no longer passes the server upload directory or other configuration to the client.
- A reload between "I have paid" and the upload lands on step 2: the server does not record that button.

## Handoff
- Owner: Frontend Engineer → Product Owner.
- Screenshots (375px): `docs/design/screenshots/payment-stepper/`.
- Next step: review and PR; merging deploys. A check inside a real Telegram client was not run.
