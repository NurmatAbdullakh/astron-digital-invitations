---
id: TASK-ASTRON-FE-001
title: Implement product visual design and motion
feature: product-design
status: IN_REVIEW
priority: HIGH
assignee: FRONTEND_ENGINEER
sprint: SPRINT-PRODUCT-001
depends_on: [TASK-ASTRON-UX-001]
labels: [design, motion, frontend]
---

## Objective
Build the effects E1–E12 from `docs/design/PRODUCT-VISUAL-DESIGN-AND-MOTION.md` on the customer screens, and fix the visual defects found on the way, without changing the flow, data or payment code.

## Acceptance criteria
- [x] Fonts: Playfair Display + Manrope via `next/font` (Latin + Cyrillic), served from our origin, so CSP `font-src 'self'` holds.
- [x] Catalogue: aurora hero, staggered entrance, card fan (≥1024px), tilt + glare on cards (fine pointer only), scroll reveal, "How it works" strip, localized header nav.
- [x] Template page: floating artwork with tilt, button sheen.
- [x] Builder: step transitions, button sheen; page title localized per locale.
- [x] Public invitation: envelope intro with the hosts' initials on the seal, auto-opens, button to open early, focus moves to the card, works without JS.
- [x] Order result: confetti and drawn checkmark after publishing.
- [x] `prefers-reduced-motion`: all motion off, envelope opens at once, no confetti.
- [x] Defects fixed: filter CSS with literal `\n`; names broken mid-word ("Мали/ка"); editorial seal hardcoded "A&M" (now the customer's initials, `src/lib/invitations/initials.ts` with unit tests); message clipped under the frame on the full-size card; horizontal scroll on the mobile catalogue (filter pills).
- [ ] Product Owner accepts the look on the stand.

## QA evidence (local stand, production build)
| Screen | 1280 | 390 | Notes |
|---|---|---|---|
| `/ru/templates` | ✅ | ✅ | no horizontal overflow; fan hidden on mobile |
| `/ru/templates/editorial` | ✅ | ✅ | 200 |
| `/ru/create?template=editorial` | ✅ | ✅ | step copy animates; title "Создать приглашение" |
| `/ru/i/<slug>` | ✅ | ✅ | envelope → card; name on two whole lines; seal "А&М"; content inside frame |
| `/uz/templates`, `/en/templates` | ✅ | — | 200 |
| `/ru/order/<id>` | — | ✅ | foreign browser sees "order not found" (cookie-bound, by design); confetti checked in code and build only |

No console errors, no CSP violations.

Skills consulted: `react-nextjs-development`, `frontend-performance`, `ui-ux-accessibility`.

## Handoff
- Owner: Frontend Engineer → QA / Product Owner
- Checks: `npm run validate`, `npm run typecheck`, `npm run lint`, `npm run test:unit`, `npm run build`.
- Not done: reduced motion was checked by reading the CSS, not with browser emulation; the confetti on a real paid order was not checked in the browser.
- Next step: Product Owner review on the stand; decisions in the design spec §8 (envelope on by default, gold accent).
