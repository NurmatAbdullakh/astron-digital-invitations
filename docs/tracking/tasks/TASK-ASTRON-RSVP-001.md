---
id: TASK-ASTRON-RSVP-001
title: Guest replies (RSVP), programme, countdown and directions
feature: invitation-experience
status: IN_REVIEW
priority: HIGH
assignee: BACKEND_ENGINEER
sprint: SPRINT-PRODUCT-001
depends_on: [TASK-ASTRON-FE-001]
labels: [rsvp, frontend, backend, database]
---

## Objective
Close the P0 gaps against the main competitor (`docs/marketing/COMPETITOR-CHUNGDOI.md`): guests see a countdown, the programme of the day and a "Get directions" button, and answer whether they come. The owner sees the replies and the guest count.

## Acceptance criteria
- [x] Draft details accept `mapUrl` (Google Maps, Yandex Maps or 2GIS only, https), `schedule` (up to 6 rows, time + label) and `rsvp` (boolean). Invitations saved before these fields read with safe defaults (RSVP off).
- [x] Builder: map link on the venue step with validation; new optional step "Programme and guest replies"; RSVP on by default for new invitations.
- [x] Public invitation: live countdown in Tashkent time with correct plural forms, programme timeline, directions (hosts' map link, or a map search for the venue and address), reply form.
- [x] Reply form: name, coming / not coming, party size 1–10, note. The guest can change their own answer later from the same browser (edit token, stored hashed).
- [x] API `POST /api/i/{slug}/rsvp`: only published invitations with RSVP on; 20 requests per hour per IP; at most 1,500 replies per invitation; a foreign edit token is refused.
- [x] API `GET /api/invitations/{id}/rsvp`: owner only (access token), totals and list; the order page shows them after publishing.
- [x] Migration `003_rsvp_responses`; replies are deleted with the invitation (personal data).
- [ ] Product Owner accepts on the stand.

## Evidence
- Unit tests 36/36 (draft fields, map allowlist, directions, Tashkent time, RSVP validation, totals, plurals).
- Integration tests 17/17 on PostgreSQL 17, including: change own answer, foreign token refused, closed for drafts and RSVP-off, DB check on party size.
- Manual QA on the stand at 390 and 1280: reply sent, changed to "not coming" (one row updated), owner summary on the order page, builder step saves programme, map link and RSVP to the server draft, no horizontal overflow.

## Handoff
- Owner: Backend Engineer (API, database) with Frontend Engineer (builder, public page) → Product Owner
- Operator: apply migration `003` before or with this release (`docs/operations/LAUNCH-CHECKLIST.md`).
- Known, not in scope: on a device that already paid for an invitation with the same template and event type, the builder reopens that paid invitation and shows "can no longer be edited" instead of starting a new one.
- Next step: P1 (personal guest links, edits after payment) after PO review.
