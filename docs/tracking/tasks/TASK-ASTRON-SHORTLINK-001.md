---
id: TASK-ASTRON-SHORTLINK-001
title: Short shareable invitation links
feature: invitation-publishing
status: IN_REVIEW
priority: MEDIUM
assignee: BACKEND_ENGINEER
sprint: SPRINT-001
estimate: 1
start_date: 2026-12-25
due_date:
depends_on: []
labels: [frontend, backend]
---

## Objective
Guests receive a shorter link: `/i/<8 chars>` instead of `/<locale>/i/<12 chars>`.

## Acceptance criteria
- [x] `/i/<slug>` serves a published invitation directly, in its stored language (fallback uz).
- [x] `/<locale>/i/<slug>` and 12-character slugs keep working.
- [x] New slugs are 8 characters from the same alphabet, with the existing collision retry.
- [x] Order page (copy, share, Telegram, QR), «Мои приглашения», builder and admin use the short form.

## Implementation notes
- Direct render, no redirect: both routes share `components/invitations/PublishedInvitation.tsx`.
- No migration: `invitations.public_slug` is `varchar(32) UNIQUE`.
- Shared URL is `NEXT_PUBLIC_SITE_URL` (build time) + `/i/<slug>`; the browser origin is used only when it is unset.
- Invitation pages stay `noindex` / `no-referrer`; they are not in the sitemap. No canonical tag was added (it would conflict with `noindex`).
- The Telegram back button no longer assumes the first path segment is a locale.

## Risk for the Product Owner
An 8-character slug has 31^8 ≈ 8.5e11 values (about 40 bits, was 59). Invitation page views have no application
rate limit, before or after this change (only the APIs do). With 1000 published invitations a guesser needs about
8.5e8 requests on average to find one. A page-view limit in Nginx or the app would be a follow-up.

## Handoff
- Owner: Backend Engineer → Product Owner.
- Evidence: tsc, eslint, `npm run validate`, unit and integration tests, `npm run build`, smoke check on a local server.
- Blockers: none.
- Next step: review and PR; QA of a published link in a browser and in Telegram was not run.
