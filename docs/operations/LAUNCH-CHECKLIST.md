# Launch checklist — paid invitations (Issue #6)

Merging to `main` deploys the app to the Contabo VPS (`deploy.yml`). Checkout stays **off** until the price and merchant credentials are in the server-side `.env`, so the code can ship before payments are switched on. Follow the steps in order; each needs the named owner.

## 1. Before merging (Product Owner)

- [ ] Review and merge, in order: #11 (guest drafts) → #12 (checkout and publishing) → this PR (admin and hardening).
- [ ] Decide: price, refund policy (performed Payme payments are not cancellable through the API), edits after payment, support contact, indexing of published invitations, draft retention period.

## 2. Database (operator on the VPS)

- [ ] Take a backup and read it back (`CONTABO-POSTGRESQL-RUNBOOK.md`, "Backup and restore policy").
- [ ] Apply migrations `001`–`006` (guest replies, guest list, photos and guest book, free trial): `docker compose -f compose.production.yml --profile release run --rm migrate`.
- [ ] Nginx site has `client_max_body_size 2m;` (photo uploads, see `ops/nginx-invitation.conf.example`), then `nginx -t` and reload.
- [ ] `GET /api/ready` → 200.

## 3. Secrets in the server `.env` (never in Git, never in chat)

| Variable | Notes |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Final **HTTPS** origin. With `http://` in production, checkout stays off. |
| `ASTRON_DB_PASSWORD` | Already required. |
| `ADMIN_USERNAME`, `ADMIN_PASSWORD` | Password ≥ 16 random characters (`openssl rand -base64 24`). Admin is 404 without them. |
| `INVITATION_PRICE_UZS` | Whole sum, 1 000 – 10 000 000. Leave empty to keep checkout off. |
| `PAYME_MERCHANT_ID`, `PAYME_KEY` | From the Payme business cabinet. Use the **test** key with `PAYME_CHECKOUT_URL=https://checkout.test.paycom.uz` first. |
| `CLICK_SERVICE_ID`, `CLICK_MERCHANT_ID`, `CLICK_SECRET_KEY` | From the Click merchant cabinet. |
| `TRIAL_DAYS`, `TRIAL_GUEST_LIMIT` | Free trial. Leave `TRIAL_DAYS` empty (trial off) until the Product Owner approves it; 1–14 days, guest cap defaults to 20. |

Then redeploy (workflow dispatch) so the container picks up the new environment.

## 4. Provider cabinets (Product Owner with the provider)

- [ ] Payme: endpoint `https://<domain>/api/payments/payme`, account field `order_id`, amounts in tiyin.
- [ ] Click: Prepare `https://<domain>/api/payments/click/prepare`, Complete `https://<domain>/api/payments/click/complete`.
- [ ] Re-check method names, error codes and signature formulas against the cabinet's current documentation; the adapters cite them in `src/server/commerce/{payme,click}.ts`.
- [ ] Run the provider's sandbox test suite (Payme sandbox runs every method, including timeouts and cancels) until it passes.

## 5. Acceptance on the live domain (Product Owner)

- [ ] Create an invitation on a phone, pay the real price with each provider, get the permanent link and QR.
- [ ] Open the link on another device; scan the QR.
- [ ] Find the order in `/admin` by order number and by phone; see the payment and callback history.
- [ ] A cancelled payment returns the invitation to a draft and allows paying again.
- [ ] Response headers on the live domain include CSP, HSTS, `X-Frame-Options: DENY`.

## 6. After launch (operator)

- [ ] Daily backup job runs and a restore is tested once.
- [ ] Watch `docker compose logs web` for `payme callback failed`, `click … failed`, `checkout start failed`.
- [ ] Orders stuck in `pending_payment` with a `succeeded` payment should not exist; check `/admin?status=pending_payment` weekly.
- [ ] Rollback: redeploy the previous commit (`CONTABO-AUTOMATED-DEPLOYMENT.md`, "Rollback"). Never roll back migrations together with the app, and never delete the PostgreSQL volume.
