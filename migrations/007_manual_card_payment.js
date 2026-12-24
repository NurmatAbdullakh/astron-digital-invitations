/**
 * Issue #25: manual card transfer with receipt review.
 * 003–006 are taken by parked feature branches, so this one is 007.
 * @param {import("node-pg-migrate").MigrationBuilder} pgm
 */
exports.up = (pgm) => {
  pgm.sql(`
    ALTER TABLE payments DROP CONSTRAINT payments_provider_check;
    ALTER TABLE payments ADD CONSTRAINT payments_provider_check CHECK (provider IN ('click', 'payme', 'manual'));

    CREATE TABLE manual_payments (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      order_id uuid NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
      status varchar(20) NOT NULL DEFAULT 'pending_payment' CHECK (status IN (
        'pending_payment', 'receipt_submitted', 'processing', 'pending_review', 'approved', 'rejected', 'expired', 'cancelled'
      )),
      reject_reason varchar(300),
      approved_transaction_id varchar(120),
      expires_at timestamptz NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE UNIQUE INDEX manual_payments_open_order_uidx
      ON manual_payments (order_id) WHERE status NOT IN ('expired', 'cancelled');
    -- One bank transaction can pay for one order only.
    CREATE UNIQUE INDEX manual_payments_approved_txn_uidx
      ON manual_payments (approved_transaction_id) WHERE approved_transaction_id IS NOT NULL;
    CREATE INDEX manual_payments_status_idx ON manual_payments (status, updated_at);

    CREATE TABLE payment_receipts (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      manual_payment_id uuid NOT NULL REFERENCES manual_payments(id) ON DELETE RESTRICT,
      payment_id uuid NOT NULL REFERENCES payments(id) ON DELETE RESTRICT,
      file_name varchar(80) NOT NULL UNIQUE,
      mime varchar(20) NOT NULL,
      size_bytes integer NOT NULL CHECK (size_bytes > 0),
      sha256 char(64) NOT NULL,
      transaction_id varchar(120),
      extracted jsonb,
      flags jsonb NOT NULL DEFAULT '[]'::jsonb,
      created_at timestamptz NOT NULL DEFAULT clock_timestamp()
    );
    CREATE INDEX payment_receipts_payment_idx ON payment_receipts (manual_payment_id, created_at DESC);
    CREATE INDEX payment_receipts_sha256_idx ON payment_receipts (sha256);
    CREATE INDEX payment_receipts_txn_idx ON payment_receipts (transaction_id) WHERE transaction_id IS NOT NULL;
  `);
};

/** @param {import("node-pg-migrate").MigrationBuilder} pgm */
exports.down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS payment_receipts;
    DROP TABLE IF EXISTS manual_payments;
    DELETE FROM payments WHERE provider = 'manual';
    ALTER TABLE payments DROP CONSTRAINT payments_provider_check;
    ALTER TABLE payments ADD CONSTRAINT payments_provider_check CHECK (provider IN ('click', 'payme'));
  `);
};
