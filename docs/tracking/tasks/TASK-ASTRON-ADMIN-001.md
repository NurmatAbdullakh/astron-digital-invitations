---
id: TASK-ASTRON-ADMIN-001
title: Admin, security headers, launch readiness
feature: operations
status: IN_REVIEW
priority: CRITICAL
assignee: BACKEND_ENGINEER
sprint: SPRINT-ISSUE-6
depends_on: [TASK-ASTRON-CHECKOUT-001]
labels: [issue-6]
---

# TASK-ASTRON-ADMIN-001 — Admin, security headers, launch readiness

- **Owner:** Development Department
- **Issue:** #6, Phases 5–6
- **Branch:** `feat/phase-5-6-admin-hardening` (stacked on `feat/phase-3-4-checkout-publishing`)
- **Depends on:** TASK-ASTRON-CHECKOUT-001

## Scope

- [x] `/admin`: latest 50 orders, status counts and paid total, search by order number / slug / phone digits / email, filter by status.
- [x] `/admin/orders/{id}`: order, customer, invitation, payments (with Payme state and cancel reason), provider callbacks, invitation audit history.
- [x] Access: `src/proxy.ts` HTTP Basic; off (404) unless `ADMIN_USERNAME` and `ADMIN_PASSWORD` (≥ 16 chars) are set; constant-time compare; 20 failed attempts per IP → 15-minute lock, checked before the password; `no-store`, `noindex`. The layout checks the configuration a second time.
- [x] Security headers for every route: CSP, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, HSTS.
- [x] CI runs on stacked PRs (any base branch).
- [x] Docs: `docs/operations/LAUNCH-CHECKLIST.md`, `docs/security/ISSUE-6-SECURITY-REVIEW.md`, README, `.env.example`, `compose.production.yml`, plan checkboxes.
- [ ] Backup/restore, migration and rollback verified on the VPS (operator; checklist §2, §6).
- [ ] Product Owner acceptance and production credentials.

## Verification (2026-12-22, local production build)

- `test:unit` 23/23, `test:integration` 13/13, typecheck, lint (0 errors), build.
- `/admin`: no credentials 401 with `WWW-Authenticate`; wrong 401; correct 200; search by order number finds the order; detail 200; malformed id 404; `Cache-Control: no-store`, `X-Robots-Tag: noindex`.
- Lockout: after 20 wrong passwords from one IP the 21st answers 429 **and so does the correct password** from that IP; another IP still gets 200; requests without credentials do not count.
- Headers present on public pages. Browser: builder hydrates, autosaves and updates the preview; the order page renders the QR; no CSP violations reported.
- Found and fixed during QA: the first lockout version checked the password before the lock, so guessing could continue after lockout.

## Not done (by decision)

- Manual "mark as paid" / refund buttons: payment state changes only through provider callbacks. Add operator tools once a support process and real incidents define them.
- Per-person admin accounts.
