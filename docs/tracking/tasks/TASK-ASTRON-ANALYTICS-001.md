---
id: TASK-ASTRON-ANALYTICS-001
title: Marketing analytics in admin, phase 1
feature: analytics
status: IN_REVIEW
priority: MEDIUM
assignee: BACKEND_ENGINEER
sprint: SPRINT-001
estimate: 3
start_date: 2026-12-25
due_date:
depends_on: []
labels: [frontend, backend]
---

## Objective
The Product Owner sees which templates sell most, which features are used most and at which step users are,
at `/admin/analytics`, from existing data. Spec and assumptions: `docs/design/ANALYTICS-DASHBOARD-SPEC.md`.

## Acceptance criteria
- [x] Pages and CSV sit behind the admin login (proxy 401; export re-checks and answers 404).
- [x] Seeded data gives exact counts and revenue; all-time paid totals match the `/admin` summary.
- [x] Refunded, cancelled and expired orders are not revenue; a replaced order counts once.
- [x] Manual test deliveries are a separate metric and funnel stage, never revenue.
- [x] Periods and comparison work; 00:30 Tashkent falls on the right day.
- [x] No division by zero, no personal data in CSV, no page overflow at 360 px.

## Implementation notes
- Pages: overview, templates, funnel, features, payments; CSV at `/admin/analytics/export?view=…`.
- Queries: `src/server/admin/analytics.ts`, read-only snapshot with a 5 s statement timeout. No migration.
- New optional env `ANALYTICS_EXCLUDE_PHONES` (`.env.example`, `compose.production.yml`).

## Limits
- Builder steps, views, share, search and channel are not recorded: that is phase 2.
- Drafts exist only after the visitor types something.
- Wide tables scroll sideways on phones.

## Handoff
- Owner: Backend Engineer → Product Owner.
- Evidence: typecheck, eslint, unit and PostgreSQL integration tests, `npm run validate`, `npm run build`;
  screenshots with made-up data in `docs/design/screenshots/admin-analytics/`.
- Next step: review the PR; set `ANALYTICS_EXCLUDE_PHONES` in the VPS `.env`; answer spec §5.
