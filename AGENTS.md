# Agent operating rules

This repository follows the AI Engineering Workspace (https://github.com/NurmatAbdullakh/ai-engineering-project-template). Role profiles live in `.github/agents/`, reusable skills in `.github/skills/`.

- Read `docs/team/PROJECT_CONTEXT.md` and `docs/team/WORKFLOW.md` before work.
- Treat Markdown in `docs/` as the project source of truth; `docs/product/PRD.md` owns product scope.
- Every meaningful unit of work must have a stable task file in `docs/tracking/tasks/` (frontmatter per `docs/tracking/README.md`).
- Update task status and handoff notes in the same PR as the implementation.
- Do not edit generated `dashboard/data/dashboard.json` by hand; run `npm run dashboard:build`.
- Do not silently change accepted product or architecture decisions; propose an ADR in `docs/architecture/`.
- Use feature branches and pull requests. The project owner approves and merges changes. **Merging to `main` deploys to production.**
- Keep changes scoped, tested, and documented. Before a PR run `npm run validate`, `npm run test:unit`, `npm run typecheck`, `npm run lint`, `npm run build` (and `npm run test:integration` with `DATABASE_URL_TEST` for server changes).
