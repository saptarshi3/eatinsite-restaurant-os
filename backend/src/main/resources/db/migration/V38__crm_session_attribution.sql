-- CRM.2 independent, single-use ownership evidence and primary visit attribution.
-- No historical records are attributed by this migration.
CREATE TABLE crm_identity_proof (
  id UUID PRIMARY KEY,
  restaurant_id UUID NOT NULL,
  customer_id UUID NOT NULL,
  session_id UUID NOT NULL,
  verified_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
  expires_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ,
  CHECK (expires_at > verified_at),
  UNIQUE (restaurant_id, id, customer_id, session_id),
  FOREIGN KEY (restaurant_id, customer_id) REFERENCES customer_profile(restaurant_id, id),
  FOREIGN KEY (restaurant_id, session_id) REFERENCES table_session(restaurant_id, id)
);

CREATE TABLE crm_session_attribution (
  restaurant_id UUID NOT NULL,
  session_id UUID NOT NULL,
  customer_id UUID NOT NULL,
  proof_id UUID NOT NULL,
  attributed_by UUID NOT NULL,
  attributed_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
  version BIGINT NOT NULL DEFAULT 0 CHECK (version >= 0),
  PRIMARY KEY (restaurant_id, session_id),
  FOREIGN KEY (restaurant_id, session_id) REFERENCES table_session(restaurant_id, id),
  FOREIGN KEY (restaurant_id, customer_id) REFERENCES customer_profile(restaurant_id, id),
  FOREIGN KEY (restaurant_id, attributed_by) REFERENCES app_user(restaurant_id, id),
  FOREIGN KEY (restaurant_id, proof_id, customer_id, session_id)
    REFERENCES crm_identity_proof(restaurant_id, id, customer_id, session_id)
);
CREATE INDEX ix_crm_attribution_customer ON crm_session_attribution(restaurant_id, customer_id, session_id);

CREATE TABLE crm_attribution_event (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL,
  session_id UUID NOT NULL,
  previous_customer_id UUID,
  customer_id UUID NOT NULL,
  proof_id UUID NOT NULL,
  actor_id UUID NOT NULL,
  reason VARCHAR(500),
  version BIGINT NOT NULL CHECK (version >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
  UNIQUE (restaurant_id, session_id, version),
  FOREIGN KEY (restaurant_id, session_id) REFERENCES table_session(restaurant_id, id),
  FOREIGN KEY (restaurant_id, previous_customer_id) REFERENCES customer_profile(restaurant_id, id),
  FOREIGN KEY (restaurant_id, customer_id) REFERENCES customer_profile(restaurant_id, id),
  FOREIGN KEY (restaurant_id, actor_id) REFERENCES app_user(restaurant_id, id),
  FOREIGN KEY (restaurant_id, proof_id, customer_id, session_id)
    REFERENCES crm_identity_proof(restaurant_id, id, customer_id, session_id)
);
CREATE INDEX ix_crm_attribution_events ON crm_attribution_event(restaurant_id, session_id, created_at, id);
CREATE TRIGGER crm_attribution_no_mutation BEFORE UPDATE OR DELETE ON crm_attribution_event
  FOR EACH STATEMENT EXECUTE FUNCTION loyalty_ledger_immutable();
CREATE TRIGGER crm_attribution_no_truncate BEFORE TRUNCATE ON crm_attribution_event
  FOR EACH STATEMENT EXECUTE FUNCTION loyalty_ledger_immutable();
GRANT SELECT, INSERT, UPDATE ON crm_identity_proof, crm_session_attribution TO resto_runtime;
GRANT SELECT, INSERT ON crm_attribution_event TO resto_runtime;
