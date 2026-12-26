---
id: TASK-ASTRON-CHECKOUT-UX-001
title: Checkout without phone, clearer payment buttons, whose celebration
feature: checkout
status: IN_REVIEW
priority: HIGH
assignee: FRONTEND_ENGINEER
sprint: SPRINT-001
estimate: 1
start_date: 2026-12-26
due_date:
depends_on: []
labels: [frontend, backend]
---

## Objective
Product Owner feedback: no phone input during payment; bigger, clearer payment buttons; the first builder question must ask whose celebration it is.

## Acceptance criteria
- [x] The review step has no phone field; checkout works without `contact`.
- [x] A phone or email that is sent is still validated; a checkout without contact does not erase a stored one.
- [x] Click, Payme and manual card checkout work without a phone; admin pages render with a NULL phone.
- [x] Payment buttons: primary 56px / 17px / 600, Back at least 48px; large amount and card number; copy button with icon and copied state (checked at 360 and 375px).
- [x] Builder step 1 asks whose celebration it is (uz/ru/en), with a placeholder per event type.

## Implementation notes
- No migration: `customer_phone` is already nullable on `invitations` and `orders`.
- The 422 for invalid contact now reports `field: "contact"`.
- All templates already show the event title next to the hosts, so no extra caption was added.
- Builder footer buttons (Continue on steps 1–6) are unchanged.
- Screenshots: `docs/design/screenshots/checkout-ux/`.

## Handoff
- Admin phone search only finds older orders. PR #44 (admin analytics) excludes test orders by `customer_phone`, which now works only for older orders.
