---
id: TASK-ASTRON-MANUALPAY-001
title: Manual card-transfer payment with receipt review
feature: manual-card-payment
status: IN_REVIEW
priority: HIGH
assignee: BACKEND
sprint: SPRINT-PRODUCT-001
depends_on: [TASK-ASTRON-CHECKOUT-001, TASK-ASTRON-ADMIN-001]
labels: [payments, admin, security, backend, frontend]
---

## Objective
GitHub Issue #25: pay an existing order by card transfer, upload the receipt, and have an admin approve it. No credits or wallet.

## Acceptance criteria
- [x] Third provider `manual` next to Click/Payme, configured from server env only; price from the existing server logic.
- [x] Order page shows card, exact amount and order number (uz/ru/en), rendered on the server.
- [x] Upload: JPEG/PNG/WebP by content, 5 MB, rate limited, random names, SHA-256, outside `public/`, readable only through the admin.
- [x] `ReceiptExtractor`: Anthropic Messages API or none; unread fields stay null; errors go to review.
- [x] Flags: amount, currency, recipient last four, transaction id, duplicate id or image.
- [x] Never auto-approved; transitions enforced; approval publishes through `markPaidAndPublish` exactly once; decisions audited.
- [x] Unit and PostgreSQL tests (provider HTTP mocked); test and pilot guide.
- [ ] Internal test on a server, then the controlled pilot (Product Owner).

## Design
- `payments` keeps one row per submitted receipt (`provider='manual'`); a pending one stops the order from being released or repriced by another attempt. New tables: `manual_payments` (state), `payment_receipts`.
- Migration is **007**: 003–006 belong to parked branches. node-pg-migrate checks order, so **any of 003–006 merged after this must be renumbered to 008+**.
- Decisions are in `audit_events` (`manual_payment_approved` / `rejected`, with the admin name).
- Card details are server-rendered on `/[locale]/order/[id]` for whoever has the unguessable order-page URL; status and the rejection reason need the guest token.
- Choosing Click/Payme drops an idle manual attempt; with a receipt under review the guest is sent to the order page instead. If a provider payment still completes, the receipt is cancelled and listed for a double-payment check.
- Unpaid or rejected attempts expire after 72 hours (applied when next accessed).

## Open decisions (Product Owner)
- Send receipt images (they can contain names and card digits) to the Anthropic API? Off until a key is set.
- Receipt retention and deletion (nothing is deleted automatically), and volume backups.
- 72-hour expiry, review response time, refund handling.

## Known limitations
- No notification to the admin about new receipts.
- Rate limits are per process (single container, ADR-002).
- The model call was not run against the real API.
- No browser or phone QA of the new screens.

## Handoff
- Owner: Backend → Product Owner. Issue #25.
- Evidence: `tsc`, `eslint`, `validate`, `test:unit`, `test:integration`, `build`.
- Next step: `docs/operations/MANUAL-PAYMENT-PILOT.md` and section 8 of the launch checklist (Nginx upload limit, migration 007, backups).
