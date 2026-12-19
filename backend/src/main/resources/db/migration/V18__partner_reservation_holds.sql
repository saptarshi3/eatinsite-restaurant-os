-- Additive phase 3.1 schema. Existing extension and tenant keys are prerequisites from V2.
CREATE TABLE partner_key (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 restaurant_id UUID NOT NULL REFERENCES restaurant(id),
 label VARCHAR(100) NOT NULL,
 secret_hash CHAR(64) NOT NULL,
 prefix VARCHAR(40) NOT NULL UNIQUE,
 scopes VARCHAR(80)[] NOT NULL,
 status VARCHAR(10) NOT NULL DEFAULT 'ACTIVE' CHECK(status IN ('ACTIVE','REVOKED')),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 last_used_at TIMESTAMPTZ,
 revoked_at TIMESTAMPTZ,
 CHECK ((status='ACTIVE' AND revoked_at IS NULL) OR (status='REVOKED' AND revoked_at IS NOT NULL)),
 UNIQUE(restaurant_id,id)
);
CREATE INDEX ix_partner_key_restaurant ON partner_key(restaurant_id,status);
CREATE TABLE reservation (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 restaurant_id UUID NOT NULL REFERENCES restaurant(id),
 partner_key_id UUID NOT NULL,
 table_id UUID NOT NULL,
 guest_name VARCHAR(120) NOT NULL,
 guest_phone VARCHAR(20) NOT NULL,
 party_size INT NOT NULL CHECK(party_size>0),
 during TSTZRANGE NOT NULL CHECK(NOT isempty(during) AND NOT lower_inf(during) AND NOT upper_inf(during) AND isfinite(lower(during)) AND isfinite(upper(during)) AND lower_inc(during) AND NOT upper_inc(during) AND lower(during)<upper(during)),
 status VARCHAR(12) NOT NULL DEFAULT 'HELD' CHECK(status IN ('HELD','CONFIRMED','ARRIVED','COMPLETED','CANCELLED','NO_SHOW','EXPIRED')),
 deposit_paise BIGINT NOT NULL DEFAULT 0 CHECK(deposit_paise>=0),
 hold_expires_at TIMESTAMPTZ NOT NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 UNIQUE(restaurant_id,id),
 FOREIGN KEY(restaurant_id,table_id) REFERENCES dining_table(restaurant_id,id),
 FOREIGN KEY(restaurant_id,partner_key_id) REFERENCES partner_key(restaurant_id,id),
 CONSTRAINT reservation_active_overlap EXCLUDE USING gist (restaurant_id WITH =,table_id WITH =,during WITH &&) WHERE(status IN ('HELD','CONFIRMED','ARRIVED'))
);
CREATE INDEX ix_reservation_rest_status_expiry ON reservation(restaurant_id,status,hold_expires_at);
CREATE INDEX ix_reservation_rest_created ON reservation(restaurant_id,created_at);
ALTER TABLE table_session ADD COLUMN reservation_id UUID;
ALTER TABLE table_session ADD CONSTRAINT fk_session_reservation_tenant FOREIGN KEY(restaurant_id,reservation_id) REFERENCES reservation(restaurant_id,id);
GRANT SELECT,INSERT,UPDATE ON partner_key,reservation TO resto_runtime;
