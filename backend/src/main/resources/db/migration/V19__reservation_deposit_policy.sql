-- Fixed per-reservation deposit policy. Existing reservation snapshots are intentionally untouched.
ALTER TABLE restaurant ADD COLUMN reservation_deposit_paise BIGINT NOT NULL DEFAULT 0
    CHECK (reservation_deposit_paise >= 0);
