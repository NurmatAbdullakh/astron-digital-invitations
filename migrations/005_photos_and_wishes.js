/**
 * P2 from the competitor review: the hosts' photo gallery and the public guest book.
 * Photos are small re-encoded JPEGs (no metadata) kept in PostgreSQL next to the
 * invitation, so backups and deletion stay in one place.
 * @param {import("node-pg-migrate").MigrationBuilder} pgm
 */
exports.up = (pgm) => {
  pgm.sql(`
    CREATE TABLE invitation_photos (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      invitation_id uuid NOT NULL REFERENCES invitations(id) ON DELETE CASCADE,
      content_type varchar(20) NOT NULL CHECK (content_type = 'image/jpeg'),
      bytes bytea NOT NULL,
      byte_size integer NOT NULL CHECK (byte_size > 0 AND byte_size <= 1048576),
      width integer NOT NULL CHECK (width BETWEEN 1 AND 4000),
      height integer NOT NULL CHECK (height BETWEEN 1 AND 4000),
      created_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE INDEX invitation_photos_invitation_created_idx ON invitation_photos (invitation_id, created_at);

    CREATE TABLE guestbook_entries (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      invitation_id uuid NOT NULL REFERENCES invitations(id) ON DELETE CASCADE,
      guest_id uuid REFERENCES invitation_guests(id) ON DELETE SET NULL,
      author varchar(80) NOT NULL,
      message varchar(400) NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE INDEX guestbook_entries_invitation_created_idx ON guestbook_entries (invitation_id, created_at DESC);
  `);
};

/** @param {import("node-pg-migrate").MigrationBuilder} pgm */
exports.down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS guestbook_entries;
    DROP TABLE IF EXISTS invitation_photos;
  `);
};
