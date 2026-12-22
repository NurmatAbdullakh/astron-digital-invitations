---
id: TASK-ASTRON-DRAFT-001
title: Guest drafts and durable invitation records
feature: persistence
status: IN_REVIEW
priority: CRITICAL
assignee: BACKEND_ENGINEER
sprint: SPRINT-ISSUE-6
depends_on: [TASK-ASTRON-DB-001]
labels: [issue-6]
---

# TASK-ASTRON-DRAFT-001 — Guest drafts and durable invitation records

- **Owner:** Development Department
- **Issue:** #6, Phase 2 of `docs/production/ISSUE-6-CODE-AUDIT-AND-IMPLEMENTATION-PLAN.md`
- **Branch:** `feat/phase-2-guest-drafts`
- **Depends on:** TASK-ASTRON-DB-001 (schema, pool, migrations)

## Goal

Keep a guest's invitation on the server, privately and without an account, so it survives a closed browser tab and becomes the record that checkout (Phase 3) and publishing (Phase 4) build on.

## Scope

- [x] Shared draft contract `src/lib/invitations/draft.ts`, used by the builder and as the authoritative server validation (enums, lengths, dates, times, unknown keys, control characters).
- [x] Guest access token: 256-bit random, returned once, stored only as SHA-256, expires after 180 days, revocable; sent only in `Authorization: Bearer`.
- [x] `POST /api/invitations`, `GET` and `PUT /api/invitations/{id}`: 8 KB body limit, `no-store`, uniform 404 for unknown id / wrong / expired / revoked token, 409 once the invitation left `draft`, 503 when storage is unavailable, per-IP rate limits.
- [x] Repository with `draft_created` audit event, `FOR UPDATE` on edits, published-only slug lookup, slug allocation with collision retry.
- [x] Builder autosave (~1.5 s after typing) to localStorage and the server; restores from the server when only the server reference is left; tells the guest when the server is unreachable and keeps the local copy. Warning is visible on mobile.
- [x] `/[locale]/i/[slug]` public page, served from PostgreSQL, published invitations only, `noindex` + `no-referrer`.
- [x] Unit tests (draft contract, tokens, slugs, bearer parsing) and integration tests on PostgreSQL 17 (token hashing, IDOR, expiry/revocation, edit lock, slug allocation, published-only lookup).
- [x] CI: PostgreSQL 17 service, migrations up → down → up, integration tests.
- [ ] Product Owner review.

## Verification (2026-12-22, local, postgres:17-alpine, production build)

- `test:unit` 16/16, `test:integration` 5/5 (also on a re-run), typecheck, lint (0 errors), build.
- API: create 201; read with own token 200; no token / foreign token / token in query string 404; invalid draft 422; 9 KB body 400; `Cache-Control: no-store`, `Referrer-Policy: no-referrer`; edit after publish 409; 21st create in an hour 429; raw token absent from the database.
- Public page: draft slug 404; published slug 200 in `uz` and `ru` with `noindex`; unknown locale 404.
- Browser (Chrome, 390 px): typing creates exactly one server draft and later edits update it; the token never appears in the URL; deleting the local draft restores it from the server; with PostgreSQL stopped the guest sees “Server bilan aloqa yo‘q — qoralama shu qurilmada saqlandi” and the local copy holds the edit; saving after PostgreSQL returns succeeds.

## Non-goals

- Orders, pricing, payments (Phase 3); publishing, QR, share of the permanent link (Phase 4); admin (Phase 5).
- Cross-device draft recovery (needs a contact channel or a recovery link; Product Owner decision).
- Replacing the existing query-string share link; it stays until paid publishing exists.

## Open decisions for the Product Owner

1. Should published invitations ever be indexable? They hold names, dates and venues; the page is `noindex` for now.
2. Draft retention: tokens expire after 180 days, but draft rows are not yet purged. A retention/deletion job needs an approved period.
3. Cross-device recovery: by phone/email (collected at checkout) or a private recovery link.

## Risks

- The rate limiter is per process and relies on Nginx appending the client IP to `X-Forwarded-For`. Several app replicas, or a proxy that does not set the header, need a shared limiter.
- The guest token sits in the browser's localStorage. Anyone with access to that browser profile can edit the draft. This is the accepted guest-checkout trade-off from the audit plan.
