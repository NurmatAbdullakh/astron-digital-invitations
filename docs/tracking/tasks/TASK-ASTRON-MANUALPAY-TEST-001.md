---
id: TASK-ASTRON-MANUALPAY-TEST-001
title: Backend-enforced test delivery after card copy and receipt upload
feature: manual-payment
status: IN_REVIEW
priority: HIGH
assignee: BACKEND_ENGINEER
sprint: SPRINT-001
estimate: 1
start_date: 2026-12-25
due_date:
depends_on: []
labels: [checkout, manual-payment, test-mode]
---

## Objective
Issue #40. Reuse the existing manual card-payment/order flow with the temporary MVP test behavior accepted by the Product Owner.

## Backend requirements
- Record `card_number_copied_at` through an authenticated backend endpoint after clipboard copy succeeds in the browser.
- Store a valid receipt image against the authenticated invitation/order.
- Publish only after both conditions are true; either action may happen first.
- Enforce conditions in a database transaction with row locks; frontend state must never authorize delivery.
- Make delivery idempotent.

## Test-mode semantics
- Feature flag: `MANUAL_PAYMENT_TEST_MODE=true`.
- Use distinct `test_delivered` status.
- Never mark order paid or payment succeeded/verified.
- Skip OCR/AI and admin approval only in test mode.
- Preserve the existing verified manual-payment workflow when test mode is false.
- Card details remain server-configured; image uploads remain content-sniffed, size-limited and stored outside public assets.

## Acceptance criteria
- [ ] Authenticated card-copy action is recorded server-side.
- [ ] Receipt upload is authenticated and persisted.
- [ ] Copy-first then upload publishes exactly once.
- [ ] Upload-first then copy publishes exactly once.
- [ ] Missing either condition keeps invitation private.
- [ ] Existing order result page exposes the link after delivery.
- [ ] Order stays `pending_payment`; no false `PAID` state is written.
- [ ] Real manual review workflow remains unchanged with test mode off.
- [ ] Migration, tests and operational documentation included.

## Verification
Typecheck, lint, unit/integration tests, migration test and browser-level end-to-end checks are required before merge.

Related: #25 (verified manual payment), #6 (MVP checkout).
- Follow-up: `compose.production.yml` now passes `MANUAL_PAYMENT_TEST_MODE` to the web container; without it test mode could not be enabled in production.
