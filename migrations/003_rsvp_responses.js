/**
 * Guest answers (RSVP) to published invitations. A guest edits their own answer
 * with a random edit token kept in their browser; only its SHA-256 hash is stored.
 * Answers hold guest names (personal data) and go with the invitation when it is deleted.
 * @param {import("node-pg-migrate").MigrationBuilder} pgm
 */
exports.up = (pgm) => {
  pgm.sql(`
    CREATE TABLE rsvp_responses (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      invitation_id uuid NOT NULL REFERENCES invitations(id) ON DELETE CASCADE,
      edit_token_sha256 char(64) NOT NULL UNIQUE,
      guest_name varchar(80) NOT NULL CHECK (length(btrim(guest_name)) > 0),
      attending boolean NOT NULL,
      party_size smallint NOT NULL CHECK (
        (attending AND party_size BETWEEN 1 AND 10) OR (NOT attending AND party_size = 0)
      ),
      note varchar(300) NOT NULL DEFAULT '',
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );

    CREATE INDEX rsvp_responses_invitation_id_created_at_idx
      ON rsvp_responses (invitation_id, created_at);
  `);
};

/** @param {import("node-pg-migrate").MigrationBuilder} pgm */
exports.down = (pgm) => {
  pgm.sql(`DROP TABLE IF EXISTS rsvp_responses;`);
};
