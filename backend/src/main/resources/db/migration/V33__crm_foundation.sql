-- CRM.1 Foundation: tenant-scoped customer profile, marketing consents, and immutable consent audit log.
-- Extends loyalty_account (UNIQUE(restaurant_id, normalized_phone)) 1:1 without altering V1-V32 tables.

CREATE TABLE customer_profile (
  restaurant_id UUID NOT NULL,
  loyalty_account_id UUID NOT NULL,
  full_name VARCHAR(120),
  email VARCHAR(255),
  date_of_birth DATE,
  anniversary_date DATE,
  tags TEXT[] NOT NULL DEFAULT '{}',
  notes VARCHAR(2000),
  version BIGINT NOT NULL DEFAULT 0 CHECK (version >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (restaurant_id, loyalty_account_id),
  FOREIGN KEY (restaurant_id, loyalty_account_id) REFERENCES loyalty_account(restaurant_id, id),
  CHECK (full_name IS NULL OR length(btrim(full_name)) > 0),
  CHECK (email IS NULL OR length(btrim(email)) > 0)
);

CREATE INDEX ix_customer_profile_name ON customer_profile (restaurant_id, lower(full_name));
CREATE INDEX ix_customer_profile_tags ON customer_profile USING GIN (tags);

CREATE TABLE customer_marketing_consent (
  restaurant_id UUID NOT NULL,
  loyalty_account_id UUID NOT NULL,
  channel VARCHAR(16) NOT NULL CHECK (channel IN ('SMS', 'EMAIL', 'WHATSAPP', 'PUSH')),
  status VARCHAR(16) NOT NULL CHECK (status IN ('OPTED_IN', 'OPTED_OUT', 'UNSET')),
  source VARCHAR(40),
  consented_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (restaurant_id, loyalty_account_id, channel),
  FOREIGN KEY (restaurant_id, loyalty_account_id) REFERENCES loyalty_account(restaurant_id, id)
);

CREATE INDEX ix_customer_consent_filter ON customer_marketing_consent (restaurant_id, channel, status);

CREATE TABLE customer_consent_event (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL,
  loyalty_account_id UUID NOT NULL,
  channel VARCHAR(16) NOT NULL CHECK (channel IN ('SMS', 'EMAIL', 'WHATSAPP', 'PUSH')),
  previous_status VARCHAR(16) NOT NULL CHECK (previous_status IN ('OPTED_IN', 'OPTED_OUT', 'UNSET')),
  new_status VARCHAR(16) NOT NULL CHECK (new_status IN ('OPTED_IN', 'OPTED_OUT', 'UNSET')),
  source VARCHAR(40) NOT NULL CHECK (length(btrim(source)) > 0),
  actor_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (restaurant_id, loyalty_account_id) REFERENCES loyalty_account(restaurant_id, id),
  FOREIGN KEY (restaurant_id, actor_id) REFERENCES app_user(restaurant_id, id)
);

CREATE INDEX ix_consent_event_account ON customer_consent_event (restaurant_id, loyalty_account_id, created_at DESC, id DESC);

CREATE TRIGGER consent_event_no_mutation
  BEFORE UPDATE OR DELETE ON customer_consent_event
  FOR EACH STATEMENT EXECUTE FUNCTION loyalty_ledger_immutable();

CREATE TRIGGER consent_event_no_truncate
  BEFORE TRUNCATE ON customer_consent_event
  FOR EACH STATEMENT EXECUTE FUNCTION loyalty_ledger_immutable();

-- Least-privilege runtime grants (no DELETE granted; matches V32 hardening).
GRANT SELECT, INSERT, UPDATE ON customer_profile TO resto_runtime;
GRANT SELECT, INSERT, UPDATE ON customer_marketing_consent TO resto_runtime;
GRANT SELECT, INSERT ON customer_consent_event TO resto_runtime;
