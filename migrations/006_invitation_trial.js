/**
 * Free trial (P2, behind TRIAL_DAYS): an unpaid invitation can be opened by guests
 * until trial_ends_at. One trial per invitation; paying keeps the same link.
 * @param {import("node-pg-migrate").MigrationBuilder} pgm
 */
exports.up = (pgm) => {
  pgm.sql(`
    ALTER TABLE invitations ADD COLUMN trial_ends_at timestamptz;
    CREATE INDEX invitations_trial_ends_at_idx ON invitations (trial_ends_at) WHERE trial_ends_at IS NOT NULL;
  `);
};

/** @param {import("node-pg-migrate").MigrationBuilder} pgm */
exports.down = (pgm) => {
  pgm.sql(`
    DROP INDEX IF EXISTS invitations_trial_ends_at_idx;
    ALTER TABLE invitations DROP COLUMN IF EXISTS trial_ends_at;
  `);
};
