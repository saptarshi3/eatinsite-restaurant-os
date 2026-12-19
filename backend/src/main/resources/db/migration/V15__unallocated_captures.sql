-- Verified captures that cannot safely be applied are retained for administrator reconciliation.
ALTER TABLE payment ADD COLUMN captured_unallocated BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE payment ADD COLUMN provider_received_paise BIGINT;
ALTER TABLE payment ADD COLUMN provider_received_currency VARCHAR(3);
