# Launch checklist — paid invitations (Issue #6)

Merging to `main` deploys the app to the Contabo VPS (`deploy.yml`). Checkout stays **off** until the price and merchant credentials are in the server-side `.env`, so the code can ship before payments are switched on. Follow the steps in order; each needs the named owner.

## 1. Before merging (Product Owner)

- [ ] Review and merge, in order: #11 (guest drafts) → #12 (checkout and publishing) → this PR (admin and hardening).
- [ ] Decide: price, refund policy (performed Payme payments are not cancellable through the API), edits after payment, support contact, indexing of published invitations, draft retention period.

## 2. Database (operator on the VPS)

- [ ] Take a backup and read it back (`CONTABO-POSTGRESQL-RUNBOOK.md`, "Backup and restore policy").
- [ ] Apply migrations `001` and `002`: `docker compose -f compose.production.yml --profile release run --rm migrate`.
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

## 7. Telegram bot and Mini App (Product Owner, optional)

Off until both secrets are set. Requires an HTTPS `NEXT_PUBLIC_SITE_URL`.

| Variable | Notes |
|---|---|
| `TELEGRAM_BOT_TOKEN` | From @BotFather. Never in Git or chat. |
| `TELEGRAM_WEBHOOK_SECRET` | `openssl rand -hex 32`. |
| `TELEGRAM_BOT_USERNAME` | Optional, public, without `@`. Adds the "Open Telegram" button on the order page after a payment opened in the browser. |

- [ ] Create the bot in @BotFather (`/newbot`).
- [ ] Put the token in the VPS `.env`.
- [ ] Generate the secret with `openssl rand -hex 32` and put it in the same `.env`.
- [ ] Redeploy.
- [ ] Register the bot: `docker compose -f compose.production.yml exec web node scripts/telegram-setup.mjs` (outside Docker: `node scripts/telegram-setup.mjs` with the variables exported). Every line must say `ok`.
- [ ] Optionally set the Main Mini App in BotFather (`/newapp`) for the `t.me/<bot>?startapp` link.
- [ ] Check on real clients (Android, iOS, Desktop, Telegram Web): `/start` buttons, menu button, back button, a payment opening in the browser, «Отправить в Telegram».

The CSP allows the script from `telegram.org` and framing by `https://web.telegram.org` (not for `/admin`).

## 8. Manual card transfer (Product Owner, Issue #25)

Off until enabled. Guest steps and pilot procedure: `MANUAL-PAYMENT-PILOT.md`.

| Variable | Notes |
|---|---|
| `MANUAL_PAYMENT_ENABLED` | `true` to offer the transfer. |
| `MANUAL_PAYMENT_CARD_NUMBER`, `MANUAL_PAYMENT_CARD_HOLDER` | Receiving card (16–19 digits) and holder. Only in the server `.env`. |
| `MANUAL_PAYMENT_BANK` | Optional. |
| `RECEIPT_AI_API_KEY`, `RECEIPT_AI_MODEL` | Optional. Sends receipt images to the Anthropic API; decide this before adding the key. |

`ADMIN_USERNAME`/`ADMIN_PASSWORD` and `INVITATION_PRICE_UZS` are required too.

- [ ] Back up, then apply migration `007`.
- [ ] Add `client_max_body_size 6m;` to the live Nginx site (see `ops/nginx-invitation.conf.example`) and reload, or uploads over 1 MB fail.
- [ ] Add the `astron_invitations_receipts` volume to backups and agree how long receipts are kept.
- [ ] Name who checks `/admin/payments` and how often; guests wait until then.
