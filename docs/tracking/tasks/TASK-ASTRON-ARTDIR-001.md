---
id: TASK-ASTRON-ARTDIR-001
title: Art Director agent, premium-template skill and workflow
feature: invitation-templates
status: IN_REVIEW
priority: MEDIUM
assignee: TEAM_LEAD
sprint: SPRINT-PRODUCT-001
depends_on: [TASK-ASTRON-TEMPLATES-001]
labels: [workflow, agents, skills, design]
---

## Objective
Capture the PO-approved way of making premium invitation templates (botanical v2) as a reusable agent role, skill and short workflow, with lower token spend.

## Acceptance criteria
- [x] `.github/agents/art-director.agent.md`: the role, its boundaries and its handback.
- [x] `.github/skills/design/premium-invitation-template/SKILL.md`: reference files, steps, rubric, test data, token budget and rules.
- [x] `docs/workflows/ART-DIRECTED-TEMPLATE.md`: flow, PO gates, token economy and the brief template.
- [x] `npm run shots -- <id>`: 1x JPEG viewport screenshots without new dependencies.
- [x] `docs/design/ASSET-LICENSES.md`: register for outside assets.
- [x] Roles, skill matrix and agent index updated.

## Handoff
- Owner: Team Lead → Product Owner.
- Evidence: `npm run -s validate`; `npm run -s shots -- botanical` run against a local build.
- Next step: PO review; the next template runs through this workflow.
