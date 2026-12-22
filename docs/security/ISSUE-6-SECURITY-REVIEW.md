# Security review — paid invitations (Issue #6, Phases 2–6)

Date: 2026-12-22. Scope: guest drafts, checkout, Click/Payme callbacks, publishing, order page, admin.

| Threat | Control | Test |
|---|---|---|
| IDOR on drafts/orders | 256-bit guest token, stored as SHA-256, Bearer header only; uniform 404 for unknown id / wrong / expired / revoked token | `repository.itest.ts`, checkout with foreign token → `not_found` |
| Token leakage | Never in URLs; `no-store`, `Referrer-Policy: no-referrer` on API and order/public pages; raw token not in DB | manual API checks (TASK-ASTRON-DRAFT-001) |
| Forged payment callbacks | Payme: Basic `Paycom:<key>`, constant-time compare. Click: md5 signature over the shared secret, constant-time compare, `service_id` must match | `-32504`, `-1` tests |
| Replay / duplicates | Payme transaction id and Click `click_trans_id` unique per provider; repeated calls return the stored result; `payment_events` unique per event key | idempotency tests |
| Amount tampering | Amount compared with the order's server-side snapshot (tiyin); client never sends a price | `-31001`, `-2` tests |
| Double charge | One pending / one paid order per invitation (unique indexes); perform/complete refused once the order is paid by another payment | cross-provider test |
| Publishing without payment | `markPaidAndPublish` is the only path to a slug; it runs in the provider transaction; public page resolves `published` only | integration tests, stand |
| Fake success | Fail closed: no price / HTTPS site URL / credentials → checkout off; no mock provider in production code | `commerce.test.ts` |
| Open redirect | Provider return URL is built from `NEXT_PUBLIC_SITE_URL` + locale + UUID; no user-supplied redirect target | code review |
| XSS | React escaping; no `dangerouslySetInnerHTML`; QR is a generated data URL; CSP `default-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'` | header check, browser run without CSP violations |
| Clickjacking | `X-Frame-Options: DENY`, `frame-ancestors 'none'` | header check |
| Admin access | HTTP Basic over HTTPS, off (404) unless configured, password ≥ 16 chars, constant-time compare, 20 failed attempts per IP → 15 min lock (checked before the password), `no-store`, `noindex` | `auth.test.ts`, stand |
| SQL injection | Parameterised queries only; admin search parameterised | `repository.itest.ts` (admin) |
| Abuse of public endpoints | Per-IP limits: drafts 20/h, reads/saves 240/h, checkout 30/h; body limits 8 KB (JSON), 16 KB (Payme), 4 KB (Click) | manual 429 checks |
| Secrets | Server-side env only; callbacks log error names, not payloads; `payment_events` stores a payload hash | code review |

## Known limits

- Rate limits and admin lockout are per process (one app container, ADR-002). More replicas need a shared store.
- CSP allows inline scripts and styles (Next.js without a nonce setup). A nonce-based CSP is a follow-up.
- The guest token lives in localStorage; anyone with the browser profile can edit an unpaid draft and see the order status.
- Admin is a single shared account. Per-person accounts and an admin audit trail are a follow-up if more than one operator needs access.
