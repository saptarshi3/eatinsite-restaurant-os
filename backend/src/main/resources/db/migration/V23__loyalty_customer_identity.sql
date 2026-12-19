CREATE TABLE loyalty_device_identity (
 id UUID PRIMARY KEY,
 restaurant_id UUID NOT NULL,session_id UUID NOT NULL,account_id UUID,
 generation BIGINT NOT NULL DEFAULT 0 CHECK(generation>=0),
 consented_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
 linked_at TIMESTAMPTZ,revoked_at TIMESTAMPTZ,
 expires_at TIMESTAMPTZ NOT NULL DEFAULT (clock_timestamp()+interval '12 hours'),
 FOREIGN KEY(restaurant_id,session_id) REFERENCES table_session(restaurant_id,id),
 FOREIGN KEY(restaurant_id,account_id) REFERENCES loyalty_account(restaurant_id,id),
 UNIQUE(restaurant_id,session_id,id),UNIQUE(restaurant_id,session_id,id,account_id)
);
CREATE INDEX ix_loyalty_device_session ON loyalty_device_identity(restaurant_id,session_id);
-- This is explicit nomination metadata only, not an earning/redemption implementation.
CREATE TABLE session_loyalty_nomination (
 restaurant_id UUID NOT NULL,session_id UUID NOT NULL,device_id UUID NOT NULL,account_id UUID NOT NULL,
 nominated_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),PRIMARY KEY(restaurant_id,session_id),
 FOREIGN KEY(restaurant_id,session_id) REFERENCES table_session(restaurant_id,id),
 FOREIGN KEY(restaurant_id,account_id) REFERENCES loyalty_account(restaurant_id,id),
 FOREIGN KEY(restaurant_id,session_id,device_id,account_id) REFERENCES loyalty_device_identity(restaurant_id,session_id,id,account_id)
);
GRANT SELECT,INSERT,UPDATE ON loyalty_device_identity TO resto_runtime;
GRANT SELECT,INSERT,DELETE ON session_loyalty_nomination TO resto_runtime;
