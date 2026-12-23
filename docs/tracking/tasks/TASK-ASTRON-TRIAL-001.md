---
id: TASK-ASTRON-TRIAL-001
title: Free trial before payment
feature: invitation-checkout
status: IN_REVIEW
priority: MEDIUM
assignee: BACKEND_ENGINEER
sprint: SPRINT-PRODUCT-001
depends_on: [TASK-ASTRON-EXTRAS-001]
labels: [trial, checkout, backend, frontend, database]
---

## Objective
P2 from `docs/marketing/COMPETITOR-CHUNGDOI.md`: hosts can send the real invitation to guests for a few days before paying. If they pay, the link they already sent keeps working.

## Product decision (PO to confirm)
- The trial is **off** unless `TRIAL_DAYS` is set (1–14). With it unset, nothing changes for customers.
- Proposed values: 3 days, at most 20 guests in the guest list (`TRIAL_GUEST_LIMIT`). After payment the cap rises to 1000.
- One trial per invitation, and the event date must be after the trial ends. A trial cannot cover the whole event for free.

## Acceptance criteria
- [x] Migration `006_invitation_trial`: `invitations.trial_ends_at`.
- [x] `POST /api/invitations/{id}/trial` with the owner's token:
  - assigns the public link and sets `trial_ends_at = now() + TRIAL_DAYS`;
  - writes audit `trial_started`;
  - rate limit 5 a day per IP.
- [x] `POST /api/invitations/{id}/trial` refuses:
  - 503 when off;
  - 404 for a wrong token;
  - 409 when already paid or the trial was used;
  - 422 when the invitation is incomplete or the event falls inside the trial.
- [x] Every public read (page, photos, RSVP, personal links, guest book) uses one visibility rule: published, or draft/unpaid with a running trial.
- [x] While the trial runs the owner cannot move the event date into it (`locked`, reason `trial_date`).
- [x] Paying publishes the same link; nothing the guests got changes.
- [x] Builder review step:
  - offers «Попробовать бесплатно — N дня, до 20 гостей»;
  - then shows the end time with open/copy links;
  - then «Пробный период закончился — оплатите, и ссылка снова заработает».
- [x] The public page shows a «Пробная версия приглашения · Astron» ribbon until payment. After the trial ends the link shows «Приглашение пока не активно» instead of a 404, so guests are not told the link is wrong.
- [x] Order page:
  - shows the trial end, the link, «Оплатить и сохранить навсегда», guest replies, the guest list and wishes;
  - the guest list stops at the trial cap.
- [x] `TRIAL_DAYS` and `TRIAL_GUEST_LIMIT` in `.env.example`, `compose.production.yml` and the launch checklist.

## Evidence
- Integration tests `trial.itest.ts` 5/5 on PostgreSQL 17:
  - lifecycle: start, visible, expiry, payment keeps the slug;
  - refusals;
  - a draft without a trial stays private;
  - guest cap;
  - date guard.
- Unit tests for `getTrialConfig`.
- Manual QA on the stand with `TRIAL_DAYS=3` at 390 px:
  - started a trial from the builder and saw the ribbon on the public page;
  - the order page showed the trial block;
  - 21 guests at once → «Список заполнен: максимум 20 гостей»;
  - expired the trial in the database → the link shows the «не активно» page and the builder shows the ended state.

## Risks
- A trial link is public for its duration. Abuse (free short events) is limited by the date rule and one trial per invitation, not by identity.
- Guests who open the link after the trial and before payment see the «не активно» page.

## Handoff
- Owner: Backend Engineer with Frontend Engineer → Product Owner.
- Operator: apply migration `006` with this release; leave `TRIAL_DAYS` empty until the PO decides.
- Next step: PO decides on/off, length and guest cap.
