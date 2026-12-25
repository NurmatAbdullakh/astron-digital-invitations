---
id: TASK-ASTRON-SHARECARD-001
title: Invitation-specific Open Graph poster and Telegram-first sharing
feature: invitation-sharing
status: IN_REVIEW
priority: HIGH
assignee: FRONTEND
sprint: SPRINT-PRODUCT-001
depends_on: [TASK-ASTRON-SHORTLINK-001, TASK-ASTRON-TELEGRAM-001]
labels: [telegram, sharing, seo, frontend]
---

## Objective
GitHub Issue #38. When a published invitation link is copied or sent, Telegram should show a polished poster preview generated from that invitation. Make Telegram a first-class sharing action on the order result page.

## Acceptance criteria
- [x] Published short links expose invitation-specific Open Graph title and description.
- [x] A dynamic 1200×630 poster uses the selected template palette and invitation details.
- [x] The canonical short route and localized legacy route expose the poster.
- [x] Draft and unpublished invitations never expose poster content.
- [x] Order result page offers a Telegram share action on web and in the Mini App.
- [x] Mini App opens the Telegram share sheet through its WebApp bridge.
- [ ] Real Telegram crawler/client preview QA on HTTPS production URL.

## Implementation notes
- Poster image is rendered by the Next.js `opengraph-image` route convention; no third-party image service or stored image is required.
- The public invitation loader only returns published records; missing/unpublished slugs return not found.
- Metadata remains `noindex` and `no-referrer`; this task does not enable search indexing.
- Telegram preview caches can delay changes. If a poster is updated after first share, use a new URL/version or Telegram's preview refresh mechanism.

## Verification
- Static review against the existing Next.js App Router, invitation repository and template token contracts.
- Automated checks and real Telegram preview QA are pending in this environment.

## Handoff
- Owner: Frontend → Product Owner / QA.
- Next: run repository checks, deploy to a preview HTTPS origin, then verify preview in Telegram iOS, Android and Desktop.
