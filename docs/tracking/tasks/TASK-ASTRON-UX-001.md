---
id: TASK-ASTRON-UX-001
title: Product visual design and motion specification
feature: product-design
status: IN_REVIEW
priority: HIGH
assignee: UI_UX_DESIGNER
sprint: SPRINT-PRODUCT-001
depends_on: [TASK-ASTRON-AIWS-001]
labels: [design, motion]
---

## Objective
Define a more premium visual language and purposeful motion for the customer journey (catalogue, template preview, builder, public invitation, order result) without changing the accepted catalogue-first flow.

## Acceptance criteria
- [x] Tokens, typography with Cyrillic support, effect catalogue per screen, states, responsive behaviour, reduced-motion and accessibility rules, performance budget: `docs/design/PRODUCT-VISUAL-DESIGN-AND-MOTION.md`.
- [x] Existing defects recorded: header nav label "Неважно"; broken filter CSS (literal `\n` in `catalog-first.css`); DM Sans without Cyrillic.
- [ ] Product Owner approves direction (gold accent, envelope intro default).

## Handoff
- Owner: UI/UX Designer → Frontend Engineer (TASK-ASTRON-FE-001)
- Design handoff: Figma N/A (no file); spec document above is the source; target routes `/[locale]/templates`, `/[locale]/templates/[template]`, `/[locale]/create`, `/[locale]/i/[slug]`, `/[locale]/order/[id]`; viewports 390, 768, 1280, 1440.
- Blockers: none for implementation; open questions §8 do not block.
- Next step: implement E1–E12, then QA evidence.
