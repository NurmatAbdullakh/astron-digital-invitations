# Manual card transfer: internal test and controlled pilot (Issue #25)

A screenshot never proves that money arrived. Approve only after seeing the transfer in the bank app.

## 1. Internal test (no real money)

Server `.env` (test values only):

```
INVITATION_PRICE_UZS=49000
MANUAL_PAYMENT_ENABLED=true
MANUAL_PAYMENT_CARD_NUMBER=0000000000004242
MANUAL_PAYMENT_CARD_HOLDER=TEST HOLDER
ADMIN_USERNAME=…
ADMIN_PASSWORD=…            # 16+ characters
```

Run `npm run db:migrate`. Fixtures are in `fixtures/` (regenerate with `node scripts/receipt-fixtures.mjs`); they match price 49 000 and card `…4242`.

| Step | Expected |
|---|---|
| Create an invitation, choose "Card transfer" | Order page shows card, exact amount, order number |
| Upload `receipt-correct.png` | "Under review"; invitation stays private |
| `/admin/payments` | Receipt, fields (with an AI key) or "recognition off" flag |
| Reject with a reason | Guest sees the reason and can upload again |
| Upload `receipt-wrong-amount.jpg`, `receipt-wrong-card-blurred.webp` (on separate orders) | With an AI key: amount / card flags; unreadable fields stay empty |
| Reuse one file on a second order | Duplicate flag |
| Approve (tick the bank checkbox) | Invitation published, order page shows link and QR |
| Approve again (back button, resubmit) | "Already approved"; nothing changes |
| Upload a PDF, a file over 5 MB | Refused |

Also try your own cropped, compressed and edited screenshots, and receipts from different bank apps. Delete real ones afterwards.

## 2. Controlled pilot (real money, Product Owner approval required)

1. Set the real card in the server `.env`; do the checklist in `LAUNCH-CHECKLIST.md` section 8.
2. Pay one order yourself first, end to end.
3. Invite a small fixed group (suggested: 5–10 people). Tell them a person checks each receipt and how long it takes.
4. For every receipt: find the transfer in the bank app (amount, time, sender), then approve or reject.
5. Note per order: what the AI read, which fields were wrong or empty, your decision, the time to decide.
6. Weekly: reconcile approved orders (`/admin?status=paid`) with incoming transfers; check cancelled receipts listed on `/admin/payments` for double payments.
7. Stop: set `MANUAL_PAYMENT_ENABLED=false` and redeploy. Orders already under review stay in `/admin/payments` and can still be decided.

Unpaid and rejected manual orders expire after 72 hours; orders under review never expire. A guest who paid after expiry has to contact support (refund, or a new order with the same receipt).
