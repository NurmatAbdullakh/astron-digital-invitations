# Art-directed invitation template workflow

**Status:** Adopted 2026-12-23 (PO approved the approach after the botanical v2 «Garden letter» flagship)  
**Owner:** Art Director ([profile](../../.github/agents/art-director.agent.md)); skill: [premium-invitation-template](../../.github/skills/design/premium-invitation-template/SKILL.md)  
**Related task:** [TASK-ASTRON-ARTDIR-001](../tracking/tasks/TASK-ASTRON-ARTDIR-001.md)

## Why
The first template pass, a token system with simple CSS/SVG ornaments, looked «слишком простой». Quality came from art direction: one owner for the concept, original layered art, the build and a screenshot self-critique against a rubric. This workflow repeats that at a controlled token cost.

## Flow: one template per run

| Step | Who | Output | Gate |
|---|---|---|---|
| 1. Pick the template and event type | Product Owner | Template id, optional 3–5 references or Figma Community files | — |
| 2. Licence check, only if outside assets are used | Team Lead | A row in `docs/design/ASSET-LICENSES.md` | No row, no use |
| 3. Concept → art → build → self-critique (≤ 3 rounds, every score ≥ 8) | Art Director | Local commit, 2 screenshots, short report | Rubric in the skill |
| 4. Stand | Team Lead | Stand at `:3060` with the new build | — |
| 5. Review | Product Owner | Approve or give feedback | **PO approval** |
| 6. PR | Team Lead | Push and stacked PR, CI green | **PO merges** |

QA and a design-critic pass are added only when the PO asks.

## Token economy
- One template per run. The brief points at the botanical reference files and does not ask for a repo-wide read.
- Screenshots only via `npm run -s shots -- <id>` (1x, viewport, JPEG). Desktop only in the final round.
- At most 3 critique rounds. Reports stay short.
- Expensive reasoning goes to the concept and the final scoring; mechanical fixes may run on a cheaper model.

## Brief template for a run
```
Act as the Art Director (.github/agents/art-director.agent.md) using the skill
.github/skills/design/premium-invitation-template/SKILL.md.
Template: <id> — <event types> — <one-line mood>. References (optional): <links>.
Branch: <branch>. Follow the skill's steps, rubric and token budget. Commit locally; do not push.
```
