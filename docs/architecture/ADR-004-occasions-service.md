# ADR-004: An invitation service organised by occasion

- Status: **Proposed** — Product Owner approval pending, direction given by chat on 2026-12-26.
- Date: 2026-12-26
- Related: `docs/product/ROADMAP-OCCASIONS-SERVICE.md`, ADR-001 (catalogue-guided journey), TASK-ASTRON-OCCASIONS-001.

## Context
The Product Owner wants a service in the direction of Greetings Island (invitations for every occasion, sub-categories,
birthday milestones, online RSVP, several ways of sending) with a much simpler and faster interface.

## Decision
1. The catalogue offers four **occasions**: wedding, birthday, New Year greeting, gender reveal party
   (PO decision, 2026-12-26). A wedding then asks which ceremony it is, named as people name them: Nikoh to‘yi
   (`guests`), Qiz uzatish (`bride`), Kelin tushirish (`groom`), Qiz bazmi (`bridesmaids`), Jo‘ralar oshi
   (`groomsmen`). The ids did not change with the names.
2. `newyear` and `genderparty` become event types (migration 009 widens the database check).
3. `family`, `corporate` and `graduation` stop being offered but stay valid in the database, validation and
   rendering. No data is migrated.
4. Subtype (a wedding side, or `family`/`corporate` as the sender of a New Year greeting) and age are optional keys
   of `invitations.event_details`, not columns. The server validates them against the event type and drops the ones
   that belong to another event.
5. A New Year invitation is a **greeting**: the builder asks only who it is from and the text, and no template shows
   a day or place. A date (31 December) is stored so the existing completeness rule stays unchanged.
6. The builder offers ready answers for every question; only the name has to be typed. The texts are static, in code
   (`src/lib/invitations/suggestions.ts`), not generated.
7. Templates stay one registry; an occasion picks three of them. New templates come one at a time.
8. RSVP, sending and analytics follow as separate phases; RSVP needs its own ADR (guest data).

9. The venue is required before payment for a wedding and a gender reveal (client and checkout). The New Year
   greeting is offered up to `NEWYEAR_UNTIL` (default 2027-01-07, Asia/Tashkent); existing drafts keep working.

## Consequences
- A new subtype or suggestion is a code change only; a new event type needs a migration.
- Rolling back migration 009 is refused while New Year or gender reveal invitations exist.
- The family, corporate and graduation landing pages redirect to the catalogue.
- The `PRD.md` scope is unchanged until the Product Owner accepts this ADR.
