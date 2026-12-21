-- O.2 Floor Management & Reservation Management additive migration.
-- Preserves V1-V34 and all historical partner reservations, sessions, tables and orders.

-- Allow staff-created direct reservations without a partner API key.
ALTER TABLE reservation ALTER COLUMN partner_key_id DROP NOT NULL;

ALTER TABLE reservation
  ADD COLUMN source VARCHAR(20) NOT NULL DEFAULT 'PARTNER'
    CHECK (source IN ('PARTNER','STAFF','PHONE','WALK_IN','ONLINE')),
  ADD COLUMN guest_email VARCHAR(160),
  ADD COLUMN notes VARCHAR(500),
  ADD COLUMN created_by UUID,
  ADD COLUMN updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

ALTER TABLE reservation
  ADD CONSTRAINT fk_reservation_created_by_tenant
    FOREIGN KEY (restaurant_id, created_by) REFERENCES app_user(restaurant_id, id);

-- Index for restaurant-scoped reservation calendar/availability lookups.
CREATE INDEX ix_reservation_rest_table_status
  ON reservation (restaurant_id, table_id, status);

CREATE INDEX ix_reservation_rest_during
  ON reservation USING gist (restaurant_id, during);

-- Ensure positive party_size when recorded on table_session (NULL remains allowed for historical/QR browsing rows).
ALTER TABLE table_session
  ADD CONSTRAINT ck_session_party_size_positive
    CHECK (party_size IS NULL OR party_size BETWEEN 1 AND 50) NOT VALID;

-- Backfill safety: index for dining_table section grouping per restaurant.
CREATE INDEX ix_dining_table_rest_section
  ON dining_table (restaurant_id, section);
