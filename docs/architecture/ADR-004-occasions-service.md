# ADR-004: An invitation service organised by occasion

- Status: **Proposed** — Product Owner approval pending, direction given by chat on 2026-12-26.
- Date: 2026-12-26
- Related: `docs/product/ROADMAP-OCCASIONS-SERVICE.md`, ADR-001 (catalogue-guided journey), TASK-ASTRON-OCCASIONS-001.

## Context
The Product Owner wants a service in the direction of Greetings Island (invitations for every occasion, sub-categories,
birthday milestones, online RSVP, several ways of sending) with a much simpler and faster interface.

## Decision
1. The catalogue is organised by **occasion**: an event type, sometimes with a subtype.
2. `newyear` becomes an event type (migration 009 widens the database check).
3. Subtype (`kids`/`adult`, `family`/`corporate`) and age are optional keys of `invitations.event_details`, not columns.
   The server validates them against the event type and drops the ones that belong to another event.
4. The builder offers ready answers for every question; only the name has to be typed. The texts are static, in code
   (`src/lib/invitations/suggestions.ts`), not generated.
5. Templates stay one registry; an occasion picks three of them. New templates come one at a time.
6. RSVP, sending and analytics follow as separate phases; RSVP needs its own ADR (guest data).

## Consequences
- A new subtype or suggestion is a code change only; a new event type needs a migration.
- Rolling back migration 009 is refused while New Year invitations exist.
- The `PRD.md` scope is unchanged until the Product Owner accepts this ADR.
