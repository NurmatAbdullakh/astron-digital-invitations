/**
 * TASK-ASTRON-OCCASIONS-001: New Year greetings and gender reveal parties. 003–006 are taken by parked feature branches.
 * Subtype and age live in `event_details`, so only the event type check changes.
 * @param {import("node-pg-migrate").MigrationBuilder} pgm
 */
exports.up = (pgm) => {
  pgm.sql(`
    ALTER TABLE invitations DROP CONSTRAINT invitations_event_type_check;
    ALTER TABLE invitations ADD CONSTRAINT invitations_event_type_check
      CHECK (event_type IN ('wedding', 'birthday', 'family', 'corporate', 'graduation', 'newyear', 'genderparty'));
  `);
};

/**
 * Fails while invitations of the new types exist, on purpose: they must not be deleted silently.
 * @param {import("node-pg-migrate").MigrationBuilder} pgm
 */
exports.down = (pgm) => {
  pgm.sql(`
    ALTER TABLE invitations DROP CONSTRAINT invitations_event_type_check;
    ALTER TABLE invitations ADD CONSTRAINT invitations_event_type_check
      CHECK (event_type IN ('wedding', 'birthday', 'family', 'corporate', 'graduation'));
  `);
};
