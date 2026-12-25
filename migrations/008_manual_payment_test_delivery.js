/** Temporary manual-payment test delivery state. */
exports.up = (pgm) => pgm.sql(`
  ALTER TABLE manual_payments ADD COLUMN card_number_copied_at timestamptz;
  ALTER TABLE manual_payments DROP CONSTRAINT manual_payments_status_check;
  ALTER TABLE manual_payments ADD CONSTRAINT manual_payments_status_check CHECK (status IN (
    'pending_payment', 'receipt_submitted', 'processing', 'pending_review',
    'approved', 'rejected', 'test_delivered', 'expired', 'cancelled'
  ));
  ALTER TABLE payments DROP CONSTRAINT payments_status_check;
  ALTER TABLE payments ADD CONSTRAINT payments_status_check CHECK (status IN (
    'initiated', 'pending', 'unverified', 'succeeded', 'failed', 'cancelled', 'refunded'
  ));
`);
exports.down = (pgm) => pgm.sql(`
  UPDATE manual_payments SET status = 'pending_review' WHERE status = 'test_delivered';
  UPDATE payments SET status = 'cancelled' WHERE status = 'unverified';
  ALTER TABLE payments DROP CONSTRAINT payments_status_check;
  ALTER TABLE payments ADD CONSTRAINT payments_status_check CHECK (status IN (
    'initiated', 'pending', 'succeeded', 'failed', 'cancelled', 'refunded'
  ));
  ALTER TABLE manual_payments DROP CONSTRAINT manual_payments_status_check;
  ALTER TABLE manual_payments ADD CONSTRAINT manual_payments_status_check CHECK (status IN (
    'pending_payment', 'receipt_submitted', 'processing', 'pending_review',
    'approved', 'rejected', 'expired', 'cancelled'
  ));
  ALTER TABLE manual_payments DROP COLUMN card_number_copied_at;
`);
