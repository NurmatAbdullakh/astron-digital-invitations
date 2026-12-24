---
id: TASK-ASTRON-DEPLOY-001
title: First production deploy on Contabo
feature: deploy
status: IN_REVIEW
priority: HIGH
assignee: DEVOPS
sprint: SPRINT-PRODUCT-001
depends_on: [TASK-ASTRON-TELEGRAM-001]
labels: [deploy, ops]
---

## Objective
Make the first production deploy work end to end.

## Acceptance criteria
- [x] `web` builds the `runner` stage. Without a target, Compose built the last Dockerfile stage (`migration`), so the web container ran migrations and exited.
- [x] The deploy workflow starts Postgres, runs the `migrate` release profile, then starts `web`.
- [x] The runtime image includes `public/` (template art, fonts, icons). Next standalone output does not copy it, so every `/templates/<id>/*.svg` was 404 in production.
- [x] `migrate` runs with `-T </dev/null`: the remote script is fed to `bash -s` on stdin, and `docker compose run` read the rest of it, so the deploy ended green right after migrations without rebuilding `web`.
- [x] Deploy run green with GitHub secrets set; site served over HTTPS behind Nginx (https://invite.169.58.113.208.nip.io).

## Handoff
Server: `/opt/astron/digital-invitations`, user `astron-devops`, web on `127.0.0.1:3100`, protected `.env` on the server only.
