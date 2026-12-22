---
id: TASK-ASTRON-AIWS-001
title: Adopt the AI Engineering Workspace operating model
feature: workspace
status: IN_REVIEW
priority: HIGH
assignee: TEAM_LEAD
sprint: SPRINT-PRODUCT-001
depends_on: []
labels: [process]
---

## Objective
Run this product repository with the AI Engineering Workspace roles, skills, task tracking and handoff rules (https://github.com/NurmatAbdullakh/ai-engineering-project-template).

## Acceptance criteria
- [x] Role profiles in `.github/agents/` and skills in `.github/skills/` copied unchanged from the workspace.
- [x] `docs/team/` with workflow, roles, skill matrix, persistent-chat model and a project context written for this product.
- [x] Existing task files moved from `docs/tasks/` to `docs/tracking/tasks/` with frontmatter; references updated.
- [x] `npm run validate` and `npm run dashboard:build`; CI runs task validation.
- [x] PR and issue templates, CONTRIBUTING, Figma→frontend workflow, marketing operating system, CI/CD approval and MCP tool policies.
- [ ] Product Owner review.

## Implementation notes
- The workspace's GitHub Pages dashboard publish job is not copied: publishing a public page needs owner approval. The dashboard builds in CI and can be served locally (`npm run dashboard:serve`).
- Statuses of tasks already merged to `main` (DB-001, DESIGN-001, PRODUCT-002) set to DONE; open PR tasks stay IN_REVIEW.

## Handoff
- Owner: Team Lead
- Evidence: `npm run validate`, `npm run dashboard:build`, CI on this PR.
- Blockers: none.
- Next step: Product Owner review; UI/UX Designer picks up TASK-ASTRON-UX-001.
