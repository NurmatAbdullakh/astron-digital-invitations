---
id: TASK-ASTRON-TEMPLATE-FROST-001
title: Frost New Year greeting template
feature: invitation-templates
status: IN_REVIEW
priority: MEDIUM
assignee: ART_DIRECTOR
sprint: SPRINT-001
estimate: 2
start_date: 2026-12-26
due_date:
depends_on: []
labels: [frontend, design]
---

# TASK-ASTRON-TEMPLATE-FROST-001 — `frost` New Year greeting template

**Status:** In review (awaiting PO design approval)
**Branch:** `feat/template-frost`
**Spec:** `docs/design/INVITATION-TEMPLATE-COLLECTION.md` §10.16

## Scope
Art-directed template `frost` (order 14) for the `newyear` occasion: registry, hero, CSS, font, original art, intro.

## Handoff
- Unit tests that need three designs per occasion (and the gender-party search test) stay red until the sibling template branches land.
- Not run: production build (Turbopack rejects the worktree's symlinked `node_modules`; screenshots used `next dev --webpack`).
- The intro was checked sealed only, through a temporary preview-page switch that was removed.
