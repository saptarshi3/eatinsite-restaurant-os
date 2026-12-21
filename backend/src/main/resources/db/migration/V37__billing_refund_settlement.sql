-- O.5: Additive refund settlement timestamp and audited discount reason.
-- Historical V1-V36 migrations are untouched. Existing rows remain NULL (never fabricated).

ALTER TABLE payment_refund
  ADD COLUMN IF NOT EXISTS settled_at TIMESTAMPTZ;

ALTER TABLE bill
  ADD COLUMN IF NOT EXISTS discount_reason VARCHAR(300);

CREATE INDEX IF NOT EXISTS ix_payment_refund_rest_settled
  ON payment_refund (restaurant_id, settled_at)
  WHERE status = 'SUCCEEDED' AND settled_at IS NOT NULL;
