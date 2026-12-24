---
id: TASK-ASTRON-CHECKOUT-001
title: Paid checkout (Click, Payme) and publishing
feature: checkout
status: IN_REVIEW
priority: CRITICAL
assignee: BACKEND_ENGINEER
sprint: SPRINT-ISSUE-6
depends_on: [TASK-ASTRON-DRAFT-001]
labels: [issue-6]
---

# TASK-ASTRON-CHECKOUT-001 — Paid checkout (Click, Payme) and publishing

- **Owner:** Development Department
- **Issue:** #6, Phases 3–4 of `docs/production/ISSUE-6-CODE-AUDIT-AND-IMPLEMENTATION-PLAN.md`
- **Branch:** `feat/phase-3-4-checkout-publishing` (stacked on `feat/phase-2-guest-drafts`)
- **Depends on:** TASK-ASTRON-DRAFT-001

## Goal

A guest pays for an invitation with Click or Payme and gets a permanent link and QR code. Nothing is published unless the provider has confirmed the payment server-to-server.

## Scope

- [x] Migration `002`: provider transaction state on `payments` (state, provider time, perform/cancel time, reason, numeric merchant sequence); one pending / one paid order per invitation; one active Payme transaction per order.
- [x] Server-side price (`INVITATION_PRICE_UZS`) snapshotted into the order; order number of 10 unambiguous characters; phone required at checkout.
- [x] Payme Merchant API adapter: Basic auth (timing-safe), all six methods, amount check in tiyin, 12-hour timeout, idempotent create/perform/cancel, `GetStatement`, localized errors.
- [x] Click SHOP API adapter: md5 signature check (timing-safe), Prepare/Complete, amount check, idempotent Complete, Click-side failures cancel the payment.
- [x] Fail closed: no price, no HTTPS site URL in production, or no credentials → provider/checkout off; builder falls back to the free preview link.
- [x] Single publishing path `markPaidAndPublish` in the payment transaction; a second provider cannot charge an already paid order.
- [x] Builder review step: price, phone, Click/Payme buttons; redirect to the provider.
- [x] Result page `/[locale]/order/[id]`: polls status, shows permanent link, copy/share/open, QR (PNG download), retry on failure; `noindex`.
- [x] Unit tests (config, signatures, amounts, links, contacts) and integration tests (Payme full flow, errors, cancel, timeout; Click flow, signature, amount, failure; cross-provider double charge).
- [x] `.env.example`, `compose.production.yml`, README, plan checkboxes.
- [ ] Merchant test-cabinet run with real sandbox credentials (needs Click and Payme onboarding).
- [ ] Product Owner review.

## Verification (2026-12-22, local, postgres:17-alpine, production build with test credentials)

- `test:unit` 21/21, `test:integration` 12/12, typecheck, lint (0 errors), build.
- HTTP: checkout bad phone 422, no token 404; Payme link decodes to `m=…;ac.order_id=…;a=4900000;c=<site>/ru/order/<id>;l=ru`; wrong Payme auth `-32504`; Check → Create → (invitation still `pending_payment`, no slug) → Perform → `published`, order `paid`, public page 200; edit after payment 409; second checkout 409 `already_paid`.
- Click: pay link carries `service_id`, `merchant_id`, `amount=49000`, `transaction_param=<order>`, `return_url`; signed Prepare → Complete publishes; bad signature `-1`.
- Browser (390 px): review step shows 49 000 сум, phone validation, Click/Payme buttons on one row; Payme button redirects to `checkout.test.paycom.uz`; order page shows "Ждём подтверждения оплаты", then after the simulated Payme perform switches to the permanent link and QR without reload; no horizontal overflow.
- Found and fixed during QA: with an `http://` site URL in production, return links silently fell back to `localhost:3000`; checkout now turns off instead.

## Open decisions for the Product Owner

1. Price (`INVITATION_PRICE_UZS`) and whether there is more than one package.
2. Click and Payme merchant accounts; sandbox credentials for the acceptance run.
3. Refund policy: a performed Payme transaction is not cancellable through the API (`-31007`); refunds go through support. Confirm or change.
4. Edits after payment: currently locked from `paid`. Allow typo fixes after publishing?
5. Contact for order support shown to customers (phone/Telegram).

## Risks

- Provider protocols were implemented from their published merchant API conventions; field names and codes must be re-checked against the current docs in the merchant cabinets before going live.
- A Click payment that is prepared but never completed keeps its order pending; the guest can still retry (the order is reused). Reconciliation tooling is Phase 5.
- The order page works only in the browser that holds the guest token.
