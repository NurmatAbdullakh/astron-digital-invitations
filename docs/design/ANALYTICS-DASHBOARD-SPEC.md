# Astron: marketing analytics in /admin (spec)

## Decisions (2026-12-25, assumptions until the Product Owner answers §5)
Phase 1 is implemented (TASK-ASTRON-ANALYTICS-001). Phase 2 (events table, `/api/events`, tracking) is not.

- **Test orders**: phones in `ANALYTICS_EXCLUDE_PHONES` (comma-separated) are excluded. An invitation with any such phone is left out entirely, so drafts, funnel and sales agree.
- **Login**: the same admin login for now; a separate analytics-only login can come later.
- **Manual test delivery (Issue #40)**: production runs `MANUAL_PAYMENT_TEST_MODE=true`. Those orders stay `pending_payment` with a `test_delivered` manual payment and a published invitation. They are **not revenue**; they are shown as «Выдано в тестовом режиме (без оплаты)» next to paid orders, per template, and as a funnel stage.
- **Revenue**: only `orders.status='paid'` in UZS.
- **Periods**: today, 7/30/90 days, custom (≤366 days), Asia/Tashkent. The comparison is the same span shifted back by the period's length.
- **Provider filter**: applies to orders and payments; draft counts do not change (in the funnel, only invitations with such a payment are kept).
- **CSV**: `;` separator and decimal comma for Russian-locale Excel.
- **No migration**: no index is needed at current volume.

Basis: read-only look at branch `feat/short-invitation-links` of astron-digital-invitations. No baselines are assumed; no traffic data exists yet.

## 0. Facts that shape the design
- `invitations`: template_id, locale, event_type, event_details (jsonb), status, created_at, published_at.
- `orders`: invitation_id, amount_minor, currency, status (pending_payment/paid/failed/cancelled/expired/refunded), created_at, paid_at.
- `payments`: provider (click/payme/manual), status. `manual_payments`: status, reject_reason, timestamps. `payment_receipts`: created_at, flags. `audit_events`: draft_created, checkout_started, receipt_submitted, order_paid, invitation_published, order_<cancelled|failed|expired>, order_replaced_price_changed.
- Server draft is created by autosave, about 1.5 s after the first edit. So "draft exists" = the visitor typed something, not "opened the builder".
- Builder: 7 steps `hosts,title,date,time,venue,message,review`; hosts and date required; time, venue, message skippable. Current step is not persisted.
- Channel (web / Telegram), catalogue and template views, preview, share, search, guest opens: **not recorded anywhere**.
- Admin: Basic auth in `src/proxy.ts` (matcher `/admin/:path*`), read-only.
- PRD: no personal invitation data to third-party analytics; provider not chosen. This spec chooses first-party only (PO to accept; record as ADR).

## 1. Definitions

Common rules
- Time zone Asia/Tashkent. Ranges are half-open `[from, to)`. `today`, `7d`, `30d` (including today), `custom` (max 366 days).
- Comparison: the immediately preceding range of equal length (for today: yesterday up to the same time). Delta = (cur - prev) / prev; prev = 0 shows "n/a". Rates compare in percentage points.
- UZS = amount_minor / 100, `currency='UZS'` only.
- Every rate shows numerator/denominator. Denominator < 30 gets a "low data" mark.

Sales
| Metric | Formula |
|---|---|
| Paid orders | count(orders) where status='paid', by paid_at |
| Revenue | sum(amount_minor)/100 over the same set |
| AOV | revenue / paid orders |
| Refunded | count and sum where status='refunded' (by updated_at), shown separately, not in revenue |
| By template / event type / locale | join invitations on invitation_id, group |
| By payment method | provider of the order's `succeeded` payment |
| By channel | invitations.channel (Phase 2); older rows "unknown" |
| Checkout conversion | orders created in range that are paid (at any time) / orders created in range (cohort) |
| Draft→paid | drafts created in range with a paid order / drafts created in range |
| View→paid (Phase 2) | unique visitors who viewed template T in range and have a paid invitation of T within 7 days of the view / unique visitors who viewed T. The last 7 days are marked "still maturing" |

Manual payment health: receipts submitted; approved; rejected; expired; approval rate = approved / (approved + rejected); median receipt_submitted → order_paid time; pending_review queue now.

Feature usage
- Field fill rate (Phase 1): share of drafts, and separately paid invitations, where `btrim(event_details->>k) <> ''` for k in title,time,venue,address,message. Show "all drafts" and "paid" side by side. Note title may be blank and use the default.
- Template / locale / event type choice: share of drafts.
- Phase 2: preview open rate = visitors with preview_open / visitors with builder_start. Share rate = published invitations with a share action / published. Free-link rate = visitors with share_link_created / builder_start. Language switches = count by from→to. Search usage = visitors with search / visitors with catalogue_view; zero-result rate = zero-result searches / searches.

Funnel (Phase 2)
`catalog_view → template_view → builder_start → step 1..7 → checkout_started → receipt_submitted (manual only) → paid → published → guest_open`
- Unit: unique visitor (anon_id). Cohort: entered the first stage in the range; later stages counted within 7 days.
- A visitor reaches stage N if they have stage N **or any later builder stage** (restored drafts skip steps).
- Per stage: visitors, % of previous, % of first, drop = previous - current.
- Entry can be direct (ads, shared template link), so also offer "start at template_view" and "start at builder_start".
- Receipt stage is shown as a branch for manual, never multiplied into Click/Payme.
- guest_open is per invitation, not the buyer: show "published invitations with ≥1 guest open / published" and median opens.
- "Where users are now" = furthest stage of visitors whose last event is < 30 min old, plus furthest stage of all non-converted visitors in the range.

## 2. Data

### Available now (Phase 1) vs needs tracking
| Now, from existing tables | Needs events |
|---|---|
| Orders, revenue, AOV; by template, event type, locale, method | Catalogue/template views, view→paid |
| Draft → checkout → receipt → paid → published funnel | Builder start, step-level drop-off |
| Field fill rates, choice shares | Preview, share, search, language switch |
| Manual payment health | Channel, guest opens |

Phase 1 caveat: if drafts are ever purged, historical draft metrics shrink (no purge job seen in the files read; confirm).

### Migration (next free number; 003-006 are taken by parked branches, so ≥008)
```sql
CREATE TABLE analytics_events (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  occurred_at timestamptz NOT NULL DEFAULT now(),   -- server time only
  name        varchar(40) NOT NULL,
  anon_id     uuid,                                 -- random per browser; NULL for guest_open
  invitation_id uuid REFERENCES invitations(id) ON DELETE SET NULL, -- guest_open, invite_share only
  channel     varchar(8) NOT NULL CHECK (channel IN ('web','telegram')),
  locale      varchar(2) NOT NULL CHECK (locale IN ('uz','ru','en')),
  template_id varchar(40),
  event_type  varchar(30),
  props       jsonb NOT NULL DEFAULT '{}'
);
CREATE INDEX ON analytics_events (occurred_at);
CREATE INDEX ON analytics_events (name, occurred_at);
CREATE INDEX ON analytics_events (anon_id, occurred_at) WHERE anon_id IS NOT NULL;
CREATE INDEX ON analytics_events (invitation_id) WHERE invitation_id IS NOT NULL;
ALTER TABLE invitations ADD COLUMN anon_id uuid, ADD COLUMN channel varchar(8)
  CHECK (channel IN ('web','telegram'));
```
`invitations.anon_id/channel` are set once at draft creation and join visitor events to paid/published. Checkout, receipt, paid and published stages come from existing tables, **not** client events, so money numbers cannot be spoofed. If DNT leaves anon_id NULL, the order still counts in sales, not in the visitor funnel (show the coverage %).

### Events
| name | trigger | props (allowlist) |
|---|---|---|
| catalog_view | home/category catalogue mounted | surface: home\|category\|templates |
| template_view | template detail page | (template_id, event_type) |
| builder_start | builder mounted and draft state resolved | restored: bool |
| builder_step | step shown (once per step per page load) | step: hosts…review, index: 1-7 |
| builder_step_skip | Skip pressed | step: time\|venue\|message |
| builder_error | validation blocks Next/pay | step, code: required\|phone |
| preview_open | preview opened | step |
| share_link_created | free link made | none |
| invite_share | copy/native share on builder or order page | method: copy\|native\|telegram, kind: free\|paid |
| pay_click | provider button | provider |
| language_switch | locale link | from, to |
| search | debounced 1 s, query ≥2 chars | len_bucket, results (int) |
| filter_select | category chip | value (enum) |
| guest_open | published invitation page mounted | (invitation_id, resolved server-side from slug) |

Never stored: names, phone, email, field values, search text, URLs, slugs, referrers, user agent, IP, Telegram user id or initData. This matters because `/invite?data=` carries personal data in the URL.

### Endpoint `POST /api/events`
- Body `{name, anonId?, channel, locale, templateId?, eventType?, slug?, props}`; one event, ≤2 KB. Always answers 204 (also when dropped).
- Validate name, enums and per-event prop allowlist; unknown keys dropped. slug is used only to look up a published invitation_id.
- Same-origin only (`isSameOrigin`). Rate limit with existing `createRateLimiter` + `clientKey`: 120/min per IP, held in memory only. Add a global daily insert cap to protect the disk (anon_id is client-controlled).
- Bots: drop UA matching `bot|crawler|spider|preview|headless|facebookexternalhit|TelegramBot|WhatsApp` (checked, not stored). JS-only sending removes most link previewers.
- DB errors are swallowed; tracking must never affect the page.
- Check Nginx access-log retention separately: it does hold IPs.

### Client `track(name, props)` (`src/lib/analytics/track.ts`)
- No-op if `navigator.doNotTrack === "1"` or `navigator.globalPrivacyControl`, or on `/admin`.
- anon_id = `crypto.randomUUID()` in localStorage `astron:aid`, renewed after 13 months. Storage blocked: in-memory id.
- channel = `getWebApp()` ? telegram : web.
- `navigator.sendBeacon` (fallback `fetch keepalive`), wrapped in try/catch, no retries, no queue.
- guest_open: once per tab session; skip when this browser holds the invitation's owner ref.
- Draft creation sends the same anonId and channel (omit anonId under DNT/GPC).

### Privacy decisions
- **First-party only**: no third-party script, cookie or data transfer; matches PRD and the no-accounts model.
- **Honor DNT and GPC**: costs a little coverage, is cheap, and is consistent with a privacy-first product. Order statistics from business records are unaffected.
- **Retention**: raw events 13 months (allows year-on-year), then delete; null `invitations.anon_id` on the same schedule. Daily cleanup job. No rollup tables until queries are slow.
- **Notice**: add a short uz/ru/en privacy note describing anonymous usage statistics.
- **Uzbek law** (Law ZRU-547 "On Personal Data", 2019, amended 2021; summary from general knowledge, not checked today, needs a lawyer): processing needs a lawful basis/consent and purpose limitation; Art. 27-1 requires citizens' personal data to be processed on databases located in Uzbekistan and registered in the state register. anon_id is pseudonymous once linked to an order, so treat it as personal data. The existing Contabo hosting already stores names and phones, so localisation is a product-wide question, not specific to analytics.

## 3. Admin UI
Server components, `force-dynamic`, under `/admin/analytics`, existing auth; Russian labels like the current admin. Filters are GET params (`range, from, to, compare, template, locale, channel, provider`). Inline SVG, no chart library; every chart has a data table for accessibility.

| Page | Widgets |
|---|---|
| Overview | KPI cards with delta: revenue, paid orders, AOV, drafts, checkout conversion, pending receipts, (P2) visitors, view→paid. Daily trend (revenue bars, orders line as a separate small chart). Sales split by method, event type, locale, channel |
| Templates | table: template, views*, drafts, checkouts, paid, revenue, draft→paid, view→paid* (*P2) |
| Funnel | horizontal funnel with % and drop per stage; breakdown by template/locale/channel; manual branch; "where users are now" (P2) |
| Features | table: feature/field, used, base, rate, delta |
| Payments health | receipts by status, approval rate, median review time, failed/expired/cancelled orders |

- Sorting via `?sort=&dir=` with a column allowlist (no SQL interpolation).
- CSV: route `GET /admin/analytics/export?view=…` with the same filters; re-check `adminName()`; UTF-8 BOM; `Cache-Control: no-store`; prefix cells starting with `= + - @` with `'`. Aggregates only, no personal data.
- Empty and DB-unavailable states; "data since <date>" on event-based widgets.
- Queries in `src/server/admin/analytics.ts`; set `statement_timeout`.
- Optional: an "exclude test orders" rule (see Q3).

## 4. Phases

### Phase 1: existing data only
Overview, Templates, Features (field fill, choices), Payments health, server funnel (draft → checkout → receipt → paid → published), CSV. No migration (add indexes on orders(paid_at), invitations(created_at) only if slow).

Acceptance
1. Without credentials pages and CSV are 404; wrong password 401.
2. Seeded data gives exact counts and revenue per template and method; totals reconcile with `/admin` paid sum for all time.
3. Refunded/cancelled/expired orders are excluded from revenue; an invitation with replaced orders counts once when paid.
4. All four periods and comparison work; an order paid at 00:30 Tashkent falls on the right day.
5. No zero-division, no personal data in HTML or CSV, usable at 360 px.

Tests: unit (range/comparison math, rates, CSV escaping, sort allowlist, SVG scaling with zero/one point); `*.itest.ts` for each query on PostgreSQL; export route auth test.

### Phase 2: events and funnel
Migration, `/api/events`, `track()`, instrumentation, funnel page, views, feature events, channel, cleanup job, privacy note.

Acceptance
1. A scripted journey yields exactly one row per expected stage and the funnel shows 1 at each.
2. Unknown name or extra prop is rejected/stripped; a test asserts no name, phone, slug or query text reaches the table.
3. DNT/GPC: zero requests; checkout still works.
4. Endpoint failure or DB down has no visible effect on the site.
5. Rate limit and bot UA drop events; cross-origin POST ignored.
6. Cleanup removes rows older than 13 months.
7. Funnel counts never increase down the builder stages.
8. Telegram Mini App events carry channel=telegram.

Tests: unit (validator, bot filter, track no-op cases, funnel stage logic); itest (insert, cohort window, anon_id join to paid, retention); one end-to-end walk in web and Telegram-mock modes.

## 5. Open PO questions
1. Accept first-party analytics with DNT/GPC honored and 13-month retention (recommended)?
2. Personal-data localisation: is hosting outside Uzbekistan cleared legally? (Affects the whole product.)
3. Which orders are tests/your own, to exclude from reports? (Recommended: an env list of phones, applied in queries.)
4. Should marketing source (UTM / Telegram start_param) be captured? Without it sales cannot be tied to ads. Recommended for Phase 2: allowlisted `source` code only.
5. Will marketers use the same admin login, which also opens orders with phones and receipts? If so, a separate analytics-only login is advisable.
