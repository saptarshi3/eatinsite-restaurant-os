ALTER TABLE password_token ADD CONSTRAINT uq_password_token_tenant UNIQUE(restaurant_id,id);
CREATE TABLE tenant_onboarding (
 restaurant_id UUID PRIMARY KEY REFERENCES restaurant(id),owner_id UUID NOT NULL,
 request_key CHAR(64) NOT NULL UNIQUE,request_fingerprint CHAR(64) NOT NULL,
 password_token_id UUID NOT NULL UNIQUE,encrypted_invitation VARCHAR(400),
 delivery_status VARCHAR(10) NOT NULL DEFAULT 'PENDING' CHECK(delivery_status IN ('PENDING','SENDING','SENT')),
 attempted_at TIMESTAMPTZ,created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 FOREIGN KEY(restaurant_id,owner_id) REFERENCES app_user(restaurant_id,id),
 FOREIGN KEY(restaurant_id,password_token_id) REFERENCES password_token(restaurant_id,id)
);
GRANT SELECT,INSERT,UPDATE ON tenant_onboarding TO resto_runtime;
