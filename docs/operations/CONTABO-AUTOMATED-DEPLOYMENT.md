# Contabo automated deployment — Astron Digital Invitations

**Status: implementation prepared; deployment is not enabled until the server preflight, Nginx setup, and GitHub Environment secrets are completed.**

## Isolation

- Project directory: `/opt/astron/digital-invitations`
- Compose project: `astron-invitations`
- PostgreSQL: dedicated PostgreSQL 17 container and named volume `astron_invitations_pgdata`
- App host binding: `127.0.0.1:3100` only; Nginx remains the public entry point
- Database: private Docker bridge only; no host port and no public 5432
- Existing POS / POS SaaS containers, volumes, networks and Nginx sites are out of scope

Do not run `docker compose down -v`, `docker volume prune`, or broad Docker cleanup commands.

## One-time VPS preparation

Run as the existing `astron-devops` account after confirming the path is unused:

```bash
mkdir -p /opt/astron/digital-invitations
```

The GitHub workflow clones the public repository into this directory on its first deployment. Do not pre-create a different Git checkout there.

Create `/opt/astron/digital-invitations/.env` with mode 600. Use a URL-safe hex password (no punctuation needing URL encoding):

```dotenv
NEXT_PUBLIC_SITE_URL=https://invitation.169.58.113.208.nip.io
ASTRON_DB_NAME=astron_invitations
ASTRON_DB_USER=astron_app
ASTRON_DB_PASSWORD=REPLACE_WITH_64_HEX_CHARACTERS
DATABASE_POOL_MAX=10
```

Generate a password on the VPS with `openssl rand -hex 32`; do not paste it into chat or commit it. Keep this file owned by `astron-devops` and readable only by that account.

## GitHub Actions deployment access

Create a GitHub Environment named `production` in repository Settings → Environments.

Recommended controls:
- Require a reviewer / manual approval before production jobs start.
- Limit deployment branches to `main`.
- Store the following as **environment secrets**, not repository-wide secrets:
  - `DEPLOY_HOST`: VPS IP or hostname
  - `DEPLOY_USER`: `astron-devops`
  - `DEPLOY_SSH_PRIVATE_KEY`: dedicated private key whose public key is installed for that user
  - `DEPLOY_KNOWN_HOSTS`: pinned SSH host-key line(s) obtained and verified out of band

Never paste private keys into issues, commits, workflow files, or chat. Do not disable SSH host-key checking. Docker group membership is effectively root-equivalent; treat this deploy identity as privileged and restrict repository write access and production approvals.

## Deployment behavior

On a push to `main` (or a manual workflow dispatch from `main`), GitHub Actions:
1. Connects using the pinned host key and dedicated SSH identity.
2. Clones the public repository if the project checkout is absent.
3. Fetches and checks out the exact latest `origin/main`.
4. Requires the protected server-side `.env` file.
5. Validates the Compose configuration.
6. Builds and starts only this Compose project.

It does **not** edit Nginx, issue certificates, change firewall rules, run database migrations, or remove volumes. A failed deploy stops; it does not attempt a destructive rollback.

## First release / database migration

Migrations are intentionally separate from app startup and automatic deployment. Before applying a migration to a non-empty production database:
1. Take a database backup and verify that the backup file is readable.
2. Confirm the target is the dedicated `astron_invitations` database.
3. Run the migration manually from the project directory:

```bash
docker compose -f compose.production.yml --profile release run --rm migrate
```

4. Verify `/api/ready` and `/api/health`.

Do not run this migration command until the DB credentials and backup procedure are confirmed.

## Nginx and TLS

Review `ops/nginx-invitation.conf.example` and install it as a **new** Nginx site only after confirming:
- `invitation.169.58.113.208.nip.io` resolves to this VPS
- TCP 80/443 already reach the existing Nginx
- host port 3100 is free and the app responds locally

Then run `nginx -t` before reloading Nginx. Obtain a Let's Encrypt certificate for the new hostname only after the HTTP vhost is serving the challenge. Do not modify existing POS site files or certificates.

## Rollback

Keep the previous Git commit SHA before each deployment. To roll back the app, check out the reviewed previous commit and redeploy the same Compose project. Database schema rollback is a separate operation and must not be coupled to an app rollback. Never delete the named PostgreSQL volume during rollback.
