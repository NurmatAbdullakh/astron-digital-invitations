---
id: TASK-ASTRON-CATALOGUE-001
title: Cinematic streaming-style template catalogue
feature: invitation-templates
status: IN_REVIEW
priority: MEDIUM
assignee: TEAM_LEAD
sprint: SPRINT-PRODUCT-001
depends_on: [TASK-ASTRON-TEMPLATES-001]
labels: [design, frontend, catalogue]
---

## Objective
PO request: present the catalogue like a film streaming site (hero carousel, category filters, scrolling card rows). Only the layout pattern of the reference is used; no third-party brand or assets.

## Acceptance criteria
- [x] Hero carousel with 2–3 featured templates (botanical first, "Premium"): autoplay 6 s, pause button, paused on hover, focus and touch, off with reduced motion, dots and swipe.
- [x] Sticky category chips; the filter stays in the existing `?category=` parameter. A selected category shows a filtered grid.
- [x] One scroll-snap row per event type, arrows on fine pointers, portrait posters with "Choose" and preview actions.
- [x] Event category pages restyled with the same header and a row of their templates.
- [x] uz, ru, en; SEO metadata unchanged. `/[locale]` only redirects, so it needed no change.

## Handoff
- Owner: Team Lead → Product Owner.
- Evidence: `tsc`, `eslint`, `test:unit`, `validate`, `build`; `docs/design/screenshots/catalogue-{390,1280}.jpg`.
- Not verified: real iOS/Android devices, screen reader.
- Open questions: is "Premium" only a visual label (there is one price today)? Template preview page is still light — restyle it too? Are search and "My invitations" wanted (they need new features)?
