# ADR-003: Card transfer is the only way to start a payment

- Status: Accepted (Product Owner request, 2026-12-26); confirmed by merging the PR.

## Decision
Guests pay by manual card transfer. Click and Payme are not offered, and the checkout API refuses them for new
orders unless `ONLINE_PROVIDERS_ENABLED=true` (default off).

## Consequences
- Provider modules and callback routes stay, so orders already opened with Click or Payme can still settle.
- Checkout is available only when manual payment is configured (`MANUAL_PAYMENT_*`) and a price is set.
- With the flag on the API accepts the providers again, but the builder still shows only card transfer;
  bringing online payment back to the screen needs a UI change.
