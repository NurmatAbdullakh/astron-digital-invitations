---
id: TASK-ASTRON-OCCASION-TEMPLATES-001
title: Own designs for each occasion - no design shared between events
feature: catalogue-journey
status: IN_REVIEW
priority: HIGH
assignee: FRONTEND_ENGINEER
sprint: SPRINT-001
estimate: 5
start_date: 2026-12-26
due_date:
depends_on: [TASK-ASTRON-OCCASIONS-001]
labels: [frontend, design]
---

## Objective
PO request 2026-12-26: «har bir yo'nalishga o'zining templatelarini tayyorla va bir biriga qo'shib yuborma mvp versiyadagiday».
In the MVP one design was offered for several events. Now every design is made for exactly one event type.

## Acceptance criteria
- [x] A template has one `occasion` instead of a `recommendedFor` list; `templatesFor(type)` returns only its own designs.
- [x] The catalogue never mixes events: «Barcha dizaynlar» lists one section per event; a filtered list holds only that event's designs.
- [x] A design page and `/create` accept only the design's own event; another event goes back to that event's designs.
- [x] Existing ids stay valid for drafts and published invitations; hidden types (family, corporate, graduation) keep their old designs.
- [x] Wedding (5): atlas, nikoh, botanical, heritage, minimal. Birthday: confetti, editorial. New Year: night.
- [x] New art-directed designs so each offered event has at least 3 of its own: cake (birthday); frost, archa (New Year); cloudlet, balloons, lullaby (gender party).
- [x] `npm run validate`, unit tests (100) and build pass.

## Handoff notes
- Wedding sides use only wedding designs (night replaced by minimal for groom and groomsmen).
- Six art-director runs in parallel worktrees, merged here. Lullaby's intro variant renamed `clouds` → `moon` (cloudlet uses `clouds`); archa and cake share one Yeseva One font loader.
- Not checked: a real phone, intros on a published invitation, reduced motion.
- PO 2026-12-27 (phone screenshot, then «barcha pagelar uchun»): every catalogue screen (event question, ceremony, recommended, all designs, design page) and «Taklifnomalarim» show only the title and the designs; header, back links, «Tavsiya etamiz», price line, design count, collection index, chips on the design page and the device note removed.
- Follow-up (PO 2026-12-26 «barcha bo'limlarga kamida 5 ta qo'sh»): neon, carnival (birthday); fireworks, snowglobe (New Year); teddy, bowtie (gender party). Every offered event now has ≥ 5 designs (test enforced). Also fixed: `withTurnedCommaFallback` crashed on `/invite` data without optional fields.
- PO 2026-12-27: neon (grown-up design) shows an adult sample, «Azizga 30 yosh»; other birthday designs keep «Malikaga 7 yosh».
