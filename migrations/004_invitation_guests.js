/**
 * Guest list with personal links. Each guest gets a short random code; the link
 * /{locale}/i/{slug}?g={code} greets them by name and ties their reply to them.
 * Guest names are personal data and go with the invitation when it is deleted.
 * @param {import("node-pg-migrate").MigrationBuilder} pgm
 */
exports.up = (pgm) => {
  pgm.sql(`
    CREATE TABLE invitation_guests (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      invitation_id uuid NOT NULL REFERENCES invitations(id) ON DELETE CASCADE,
      code varchar(16) NOT NULL,
      name varchar(80) NOT NULL CHECK (length(btrim(name)) > 0),
      created_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (invitation_id, code)
    );
    CREATE INDEX invitation_guests_invitation_id_created_at_idx ON invitation_guests (invitation_id, created_at);

    ALTER TABLE rsvp_responses
      ADD COLUMN guest_id uuid REFERENCES invitation_guests(id) ON DELETE SET NULL;
    -- One reply per listed guest: answering again from their link replaces it.
    CREATE UNIQUE INDEX rsvp_responses_one_per_guest_uidx ON rsvp_responses (guest_id) WHERE guest_id IS NOT NULL;
  `);
};

/** @param {import("node-pg-migrate").MigrationBuilder} pgm */
exports.down = (pgm) => {
  pgm.sql(`
    DROP INDEX IF EXISTS rsvp_responses_one_per_guest_uidx;
    ALTER TABLE rsvp_responses DROP COLUMN IF EXISTS guest_id;
    DROP TABLE IF EXISTS invitation_guests;
  `);
};
