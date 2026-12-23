---
id: TASK-ASTRON-GUESTS-001
title: Personal guest links and edits after payment
feature: invitation-experience
status: IN_REVIEW
priority: HIGH
assignee: BACKEND_ENGINEER
sprint: SPRINT-PRODUCT-001
depends_on: [TASK-ASTRON-RSVP-001]
labels: [guests, rsvp, frontend, backend, database]
---

## Objective
P1 from `docs/marketing/COMPETITOR-CHUNGDOI.md`: hosts send each guest a personal link that greets them by name and shows who has replied, and they can fix a published invitation without paying again or changing its link.

## Acceptance criteria
- [x] Order page (after publishing): guest list. Paste names one per line (up to 200 at a time, 1,000 per invitation, repeats skipped, typed order kept). Each guest has Telegram, WhatsApp, share and copy actions with a personal message, a reply status, and remove.
- [x] Personal link `/{locale}/i/{slug}?g={code}`: "To: {name}" above the envelope (which waits 3.2 s instead of 1.4 s so the name can be read), "{name}, will you join us?" and the name prefilled. An unknown or malformed code shows the general invitation.
- [x] A reply from a personal link is tied to the guest; answering again (any device) replaces it. Removing a guest keeps the reply, unlinked. A code from another invitation is ignored.
- [x] Edits after payment: the access-token holder edits a paid or published invitation in place; same link, guests see changes at once. Limits: same template, language and event type; names and date stay filled; closed 30 days after the event date. Each change writes an audit event with field names only.
- [x] Builder: reopening a paid invitation switches to edit mode (server copy, never an older local draft), shows "live" status, links to the invitation and order, and offers "Create a new invitation" (also fixes the old "can no longer be edited" dead end). The order page links to "Edit invitation".
- [x] Migration `004_invitation_guests`.
- [ ] Product Owner decision: the 30-day edit window, and whether hosts and date should be editable after payment (resale risk: one paid invitation reused for another event).

## Evidence
- Unit tests 40/40; integration tests 22/22 on PostgreSQL 17 (live-edit rules and audit, guest list cap and duplicates, reply linking and replacement, foreign codes).
- Manual QA on the stand at 390 px: 3 guests added; personal link shows the name, reply "coming · 2" appears in the owner list; message edited from the builder and visible on the public page, audit lists only `message`.
- Bug found and fixed during QA: the builder first restored an older local draft of a paid invitation and saved it over the published one. Now the server copy is loaded in edit mode.

## Handoff
- Owner: Backend Engineer (API, database) with Frontend Engineer (order page, builder, public page) → Product Owner
- Operator: apply migration `004` with this release.
- Next step: PO review on the stand; P2 (gallery, music, guest book, gift QR, free trial) needs a pricing decision.
