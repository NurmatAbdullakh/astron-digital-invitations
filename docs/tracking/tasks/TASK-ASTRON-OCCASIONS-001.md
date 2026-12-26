---
id: TASK-ASTRON-OCCASIONS-001
title: Occasion taxonomy P1 - New Year, birthday split with age, ready answers in the builder
feature: catalogue-journey
status: IN_REVIEW
priority: HIGH
assignee: FRONTEND_ENGINEER
sprint: SPRINT-001
estimate: 3
start_date: 2026-12-26
due_date:
depends_on: [TASK-ASTRON-SALES-PATH-001]
labels: [frontend, backend, product]
---

## Objective
Phase P1 of `docs/product/ROADMAP-OCCASIONS-SERVICE.md`: more occasions, and a fill-in flow that needs no thinking.

## Acceptance criteria
- [x] «Yangi yil» on the first screen, in deep links and in the builder; family / company chosen on the name step.
- [x] Birthdays offered twice (children; jubilee/adult); optional age 1–120, big numeral in Confetti and Editorial.
- [x] Headline with age in uz / ru / en.
- [x] Every builder step has ready answers (at most 4); the input is focused on step change; Enter = next;
      a chip that answers a whole step advances.
- [x] Roadmap and ADR-004 (Proposed).
- [x] PO feedback: illustrated occasion tiles; no Search tab in the phone navigation; date and time are separate
      steps; no help text under titles in the customer flow.

## Implementation notes
- **Migration 009** (`event_type` check) must run on the server before New Year drafts can be saved.
- Subtype and age live in `event_details`; recent venues only in the browser's localStorage.
- A message chip advances at once; to edit the inserted text the guest goes back one step.
- `templates.ts` changes: `"newyear"` in three `recommendedFor` lists and one `recommendedOrder` row.

- Help text kept where it is the only way back or an error: payment failed or slow, an order opened in another
  browser. The catalogue's "How it works" section and search stay; search is reachable from the desktop header only.

## Not verified
- A real phone: whether the keyboard opens by itself. iOS opens it only after a tap, so it cannot open on the very
  first screen load of the builder.
- Telegram Mini App on iOS and Android (BackButton code path is unchanged).
- Uzbek and Russian ready texts need a native-speaker read by the Product Owner.

## Handoff
- Owner: Frontend Engineer → Product Owner.
- Evidence: typecheck, lint, unit and integration tests, build, `npm run validate`; 375 px screenshots in
  `docs/design/screenshots/occasions-p1/`.
- Next step: review; merge order is after #46. PO decides on ADR-004.
