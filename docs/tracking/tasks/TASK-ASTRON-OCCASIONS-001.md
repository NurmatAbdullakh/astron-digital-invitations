---
id: TASK-ASTRON-OCCASIONS-001
title: Occasion taxonomy P1 - four occasions, wedding sides, New Year greeting, gender reveal, ready answers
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
- [x] First screen offers exactly four occasions: To‘y, Tug‘ilgan kun, Yangi yil tabrigi, Gender party (PO decision 2026-12-26).
- [x] A wedding then asks one of five sides; the side drives the headline, name question, ready messages and designs.
- [x] New Year is a greeting: from whom and the text only; no day or place asked or shown; family / company sender.
- [x] Gender reveal party is a new event type.
- [x] Family, corporate and graduation are hidden but still valid for existing drafts and published invitations.
- [x] Sales-path audit 2 (`docs/product/CATALOG-SALES-PATH-AUDIT-2.md`): ceremony names; the invitation itself on the
      review step with fields behind «O‘zgartirish»; ready texts never replace typed text; no date shortcuts for
      weddings; venue required for wedding and gender reveal; trust lines on the card transfer; New Year tile ends
      after 7 January. Not in this task: Telegram status messages, analytics events and `src` storage.
- [x] Optional birthday age 1–120, big numeral in Confetti and Editorial.
- [x] Headline with age in uz / ru / en.
- [x] Every builder step has ready answers (at most 4); the input is focused on step change; Enter = next;
      a chip that answers a whole step advances.
- [x] Roadmap and ADR-004 (Proposed).
- [x] PO feedback: illustrated occasion tiles; no Search tab in the phone navigation; date and time are separate
      steps; no help text under titles in the customer flow.

## Implementation notes
- **Migration 009** (`event_type` check) must run on the server before New Year or gender reveal drafts can be saved.
- Subtype and age live in `event_details`; recent venues only in the browser's localStorage.
- A message chip advances at once; to edit the inserted text the guest goes back one step.
- `templates.ts` changes: `"newyear"` and `"genderparty"` in three `recommendedFor` lists each, two `recommendedOrder` rows.
- A greeting stores 31 December as its date; templates never show it. Its price is the invitation price.
- Each wedding side has its own browser draft, so one side's text does not overwrite another's.

- Help text kept where it is the only way back or an error: payment failed or slow, an order opened in another
  browser. The catalogue's "How it works" section and search stay; search is reachable from the desktop header only.

- **The refund promise** («24 soat ichida») and the review hours are now shown to buyers: operations must keep them.
- `TELEGRAM_BOT_USERNAME` must be set for the support link to appear.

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
- Follow-up 2026-12-26: builder inputs use a black text cursor (`caret-color:#000`).
