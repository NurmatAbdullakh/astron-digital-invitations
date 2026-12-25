# Manual card payment test mode

This temporary mode is for internal product testing only. It does not verify whether money was transferred.

## Server environment

```
INVITATION_PRICE_UZS=49000
MANUAL_PAYMENT_ENABLED=true
MANUAL_PAYMENT_TEST_MODE=true
MANUAL_PAYMENT_CARD_NUMBER=0000000000004242
MANUAL_PAYMENT_CARD_HOLDER=TEST HOLDER
MANUAL_PAYMENT_UPLOAD_DIR=/var/lib/astron/receipts
```

Run `npm run db:migrate` after deploy.

## Customer flow

1. Customer copies the configured card number.
2. Browser sends an authenticated event to the backend after clipboard copy succeeds.
3. Customer uploads a JPEG, PNG or WebP receipt image (max 5 MB).
4. Backend stores the image against the authenticated invitation/order.
5. Backend publishes the invitation only after both `card_number_copied_at` and a stored receipt exist. Either action may happen first.
6. Existing order page displays the public invitation link.

## Semantics and limitations

- `test_delivered` means the two UX conditions were completed and the invitation was delivered.
- The order remains `pending_payment`; no payment is marked `succeeded`, `verified` or `paid`.
- No OCR, AI, bank lookup or admin approval runs in test mode.
- Backend records that the copy-action endpoint was called; it cannot prove the clipboard was actually used or that money was transferred.
- Enable only for internal/staging tests or limited pilot explicitly accepted by the Product Owner.

## Return to real manual payment

Set `MANUAL_PAYMENT_TEST_MODE=false`. The existing receipt-review workflow remains active: AI/OCR is advisory and an administrator must independently confirm the incoming transfer before approval and publication.
