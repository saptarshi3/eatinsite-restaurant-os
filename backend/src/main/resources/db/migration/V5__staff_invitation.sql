ALTER TABLE restaurant ADD COLUMN waiter_invite_hash CHAR(64) UNIQUE;
CREATE TABLE registration_proof (
 id UUID PRIMARY KEY,
 restaurant_id UUID NOT NULL REFERENCES restaurant(id),
 token_hash CHAR(64) NOT NULL UNIQUE,
 phone VARCHAR(20) NOT NULL,
 invitation_hash CHAR(64) NOT NULL,
 expires_at TIMESTAMPTZ NOT NULL,
 used_at TIMESTAMPTZ
);
GRANT SELECT,INSERT,UPDATE,DELETE ON registration_proof TO resto_runtime;
