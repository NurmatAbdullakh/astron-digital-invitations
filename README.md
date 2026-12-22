# Astron Digital Invitations

SEO-first digital invitation platform built with Next.js App Router and TypeScript.

## Product direction

A multilingual digital invitation platform for weddings, birthdays, family events, corporate events, graduations, and other occasions. The primary experience is a template marketplace followed by a guided invitation builder.

## Stack

- Next.js App Router
- React 19 and TypeScript
- Server Components and statically generated public pages
- CSS with responsive layouts
- PostgreSQL (`pg`) and versioned migrations (`node-pg-migrate`) for server-side persistence foundation

## Local development

```bash
npm install
cp .env.example .env.local
# Set NEXT_PUBLIC_SITE_URL to your canonical site origin
npm run dev
```

Useful scripts:

- `npm run typecheck`
- `npm run lint`
- `npm run build`
- `npm run start`

## Routes

- `/` — redirects to the default Uzbek catalogue
- `/[locale]` — redirects to the localized catalogue
- `/[locale]/templates` — primary template catalogue
- `/[locale]/templates/[template]` — dedicated template preview and selection
- `/[locale]/create?type=[event]&template=[id]` — guided invitation wizard
- `/[locale]/invite?data=[payload]` — shareable public invitation preview (query payload, temporary until paid publishing)
- `/[locale]/i/[slug]` — permanent public invitation served from PostgreSQL; resolves only `published` invitations
- `/[locale]/wedding`, `/birthday`, `/family`, `/corporate`, `/graduation` — event landing pages

Supported locales: Uzbek (`uz`), Russian (`ru`), English (`en`).

## MVP features

- Catalogue-first discovery with event context and original invitation artwork cards
- Dedicated template preview before selection; no account required
- Seven-step guided wizard that asks one question or one related group at a time
- Live preview powered by the same `InvitationArtwork` component as the public invitation
- Three original invitation styles: Botanical, Editorial, and Minimal
- Localized Uzbek, Russian, and English catalogue, preview, and builder UI
- Automatic draft save: a local copy in the browser plus a private server draft (guest, no account)
- Shareable invitation URL with payload size guard and clipboard fallback
- Public invitation payload validation and safe malformed-data handling
- The share link still encodes the payload in the URL query string; permanent links come with paid publishing (Issue #6, Phase 4)
- A server draft is tied to the browser that created it (guest access token in localStorage); there is no cross-device recovery yet
- Payments, accounts, publishing, QR, admin, RSVP storage/notifications are not included yet

## SEO baseline

- Localized title and description metadata
- Canonical URLs and language alternates
- Open Graph metadata
- XML sitemap at `/sitemap.xml`
- Robots directives at `/robots.txt`
- JSON-LD structured data on public landing pages
- OAI-SearchBot allowed for ChatGPT Search discovery
- GPTBot configured separately from search crawling

Read [SEO and AI Search Readiness](docs/SEO-AND-AI-SEARCH.md) for production requirements.

## Production configuration

Set `NEXT_PUBLIC_SITE_URL` to the final canonical HTTPS domain before deployment. The development fallback is localhost. Set the final HTTPS origin in the hosting environment before launch.

## Database foundation

The repository includes a PostgreSQL schema foundation, server-only connection pool, migration tooling, and separate liveness/readiness endpoints.

- `GET /api/health` — application liveness; does not depend on PostgreSQL.
- `GET /api/ready` — readiness; returns HTTP 503 when PostgreSQL is unavailable.
- `npm run test:unit` — unit tests (database configuration, draft validation, tokens and slugs).
- `npm run test:integration` — repository tests against a real PostgreSQL; needs `DATABASE_URL_TEST` pointing at a migrated, disposable database.
- `npm run db:migrate` — apply reviewed migrations (requires a configured `DATABASE_URL`).

For local development, create a dedicated PostgreSQL database and role, copy `.env.example` to `.env.local`, and set `DATABASE_URL`. The migration command is an explicit release step; it is not run automatically at app startup.

Production hosting decision and network/security requirements are documented in [ADR-002](docs/architecture/ADR-002-contabo-postgresql-foundation.md) and the [Contabo PostgreSQL runbook](docs/operations/CONTABO-POSTGRESQL-RUNBOOK.md). Never expose PostgreSQL port 5432 publicly or commit real credentials.

The initial migration creates the invitation, order, payment, payment-event, guest-access-token-hash, and audit-event tables.

## Guest drafts (Issue #6, Phase 2)

The builder autosaves about 1.5 s after the guest stops typing: first to `localStorage`, then to a private server draft. If the server or database is unavailable the guest is told and the local copy is kept.

- `POST /api/invitations` — create a draft. Returns `id` and a one-time `accessToken` (256-bit, base64url). Only its SHA-256 hash is stored; tokens expire after 180 days.
- `GET /api/invitations/{id}` and `PUT /api/invitations/{id}` — read or replace the draft with `Authorization: Bearer <accessToken>`. Tokens are never accepted in URLs.
- Unknown id, wrong, expired or revoked token all answer `404`, so ids cannot be probed. Only `draft` invitations are editable (`409` otherwise).
- Bodies are limited to 8 KB and validated against the shared contract in `src/lib/invitations/draft.ts`. Responses are `Cache-Control: no-store`.
- Rate limits per client IP (last `X-Forwarded-For` hop set by Nginx): 20 drafts/hour, 240 reads or saves/hour. The limiter is in-process, which fits the single app container in ADR-002.
- Public slugs are 12 characters from a 31-letter alphabet without look-alikes (~59 bits) and are allocated once per invitation. Publishing them is payment-gated and arrives in Phase 4.
