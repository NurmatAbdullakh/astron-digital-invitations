# Project context

## Product
- Name: Astron Digital Invitations
- Problem: People planning weddings, birthdays, family events, graduations and corporate events want a polished invitation without design tools, printing or delivery.
- Target users: event hosts in Uzbekistan (Uzbek, Russian, English speakers), mostly on phones; secondary — small event organisers.
- Primary value: choose a curated design, answer a few guided questions, pay with Click or Payme, and get a permanent invitation link and QR code to send to guests.
- Product source of truth: `docs/product/PRD.md`; Issue #6 plan: `docs/production/ISSUE-6-CODE-AUDIT-AND-IMPLEMENTATION-PLAN.md`.

## Scope and boundaries
- Customer-facing web product: catalogue → template preview → guided builder → checkout → permanent public invitation.
- Guest checkout only, no customer accounts. Internal read-only admin at `/admin`.
- Not in scope yet: RSVP storage, notifications, refunds tooling, multiple packages, customer accounts.

## Technology
- Next.js 16 App Router, React 19, TypeScript, plain CSS (`src/app/*.css`), no UI kit.
- PostgreSQL 17 via `pg` + `node-pg-migrate` (`migrations/`); ADR-002 (Contabo VPS, Docker Compose, Nginx).
- Payments: Click SHOP API and Payme Merchant API (`src/server/commerce/`).
- Tests: `node:test` via `tsx` — unit (`*.test.ts`) and PostgreSQL integration (`*.itest.ts`).
- CI: `.github/workflows/ci.yml`. Deploy: `.github/workflows/deploy.yml` on push to `main`.
- Workspace tooling: tasks in `docs/tracking/tasks/`, `npm run validate`, `npm run dashboard:build`.

## Team and roles
Product/engineering and marketing roles from `docs/team/AGENT_ROLES.md`; skills per `docs/team/AGENT_SKILL_MATRIX.md`. The Product Owner (repository owner) decides product direction, prices, merchant accounts, production deployment and external claims.

## Constraints
- Never commit secrets, merchant keys, access tokens or customer personal data.
- Payment state changes only through verified provider callbacks; checkout fails closed without configuration.
- Mobile-first, accessible (WCAG 2.2 AA intent), three locales; respect `prefers-reduced-motion`.
- Published invitations are `noindex` until the Product Owner decides otherwise.
- No fabricated marketing claims, reviews, customer counts or prices on the site.
- Merging to `main` deploys to production; only the Product Owner merges.

## Current state (2026-12-22)
- `main`: catalogue-first journey, guided builder, PostgreSQL foundation, Contabo deploy.
- Open stacked PRs: #11 guest drafts → #12 Click/Payme checkout and publishing → #13 admin, security headers, launch checklist.
- Waiting on the Product Owner: price, merchant credentials, sandbox run, migrations on the VPS, acceptance.
