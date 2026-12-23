---
id: TASK-ASTRON-TELEGRAM-001
title: Telegram bot that opens the site as a Mini App
feature: telegram-mini-app
status: IN_REVIEW
priority: MEDIUM
assignee: FRONTEND
sprint: SPRINT-PRODUCT-001
depends_on: [TASK-ASTRON-CATALOGUE-001]
labels: [telegram, mini-app, frontend, backend]
---

## Objective
A Telegram bot that opens the site as a Mini App, without accounts or extra logic.

## Acceptance criteria
- [x] `POST /api/telegram/webhook`: 404 unless configured, secret header checked in constant time, welcome in uz/ru/en with "templates" and "my invitations" buttons, rate limit per chat.
- [x] `scripts/telegram-setup.mjs`: webhook, menu button, `/start` command, descriptions.
- [x] In Telegram only: ready/expand, back button, dark header, external links and payment via `openLink`, "send in Telegram" on the order page, safe areas.
- [x] Environment variables, compose and launch checklist updated.
- [ ] Verified on real Telegram clients with a real bot over HTTPS.

## Decisions
- **No `initData` validation and no Telegram login.** The PO asked for no complex logic. Nothing is authorised by Telegram identity: drafts and orders stay protected by the same per-browser access token as on the web. `initData` is used only as the client-side signal "running inside Telegram". Any future feature that trusts a Telegram user must first validate `initData` on the server (signature and `auth_date`).
- **CSP:** `script-src` allows `https://telegram.org`; `frame-ancestors` allows `https://web.telegram.org` outside `/admin`, because Telegram Web shows Mini Apps in an iframe.
- The bridge script is loaded only when Telegram launch parameters are present (remembered for the session).

## Known limitations
- The payment return page opens in the system browser, which has no access token: it shows "payment is processing, return to Telegram" (with a bot link when `TELEGRAM_BOT_USERNAME` is set) and no order details; the Mini App's order page shows the result. The same state appears for website orders opened in another browser, hence its second hint.
- Drafts in the Mini App and in the phone's browser are separate (separate storage).
- The QR PNG download may not work in some Telegram clients.

## Handoff
- Owner: Frontend → Product Owner.
- Evidence: `tsc`, `eslint`, `test:unit`, `validate`, `build`; local webhook smoke test against a mock Bot API.
- Next step: PO follows section 7 of `docs/operations/LAUNCH-CHECKLIST.md`.
