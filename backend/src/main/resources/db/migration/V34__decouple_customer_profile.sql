-- CRM.1 Decision 1 & 2: Decouple customer_profile from loyalty_account and add
-- evidence-backed marketing consent columns without modifying V1-V33 tables or ledger history.

-- 1. Decouple customer_profile from loyalty_account.
ALTER TABLE customer_profile
  ADD COLUMN id UUID,
  ADD COLUMN normalized_phone VARCHAR(16),
  ADD COLUMN phone_verified BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN phone_verified_at TIMESTAMPTZ,
  ADD COLUMN phone_verification_method VARCHAR(32);

-- Preserve existing UUIDs (id = loyalty_account_id) and copy normalized_phone from loyalty_account.
UPDATE customer_profile cp
SET id = COALESCE(cp.loyalty_account_id, gen_random_uuid()),
    normalized_phone = la.normalized_phone
FROM loyalty_account la
WHERE la.restaurant_id = cp.restaurant_id
  AND la.id = cp.loyalty_account_id;

ALTER TABLE customer_profile
  DROP CONSTRAINT customer_profile_pkey;

ALTER TABLE customer_profile
  ALTER COLUMN loyalty_account_id DROP NOT NULL;

-- Backfill any loyalty_account row that does not yet have a customer_profile row.
INSERT INTO customer_profile (
  id, restaurant_id, loyalty_account_id, normalized_phone,
  phone_verified, created_at, updated_at
)
SELECT la.id, la.restaurant_id, la.id, la.normalized_phone,
       false, la.created_at, la.created_at
FROM loyalty_account la
WHERE NOT EXISTS (
  SELECT 1
  FROM customer_profile cp
  WHERE cp.restaurant_id = la.restaurant_id
    AND cp.loyalty_account_id = la.id
);

ALTER TABLE customer_profile
  ALTER COLUMN id SET NOT NULL,
  ALTER COLUMN id SET DEFAULT gen_random_uuid(),
  ALTER COLUMN normalized_phone SET NOT NULL;

ALTER TABLE customer_profile
  ADD CONSTRAINT chk_customer_profile_phone
    CHECK (normalized_phone ~ '^\+[1-9][0-9]{7,14}$');

ALTER TABLE customer_profile
  ADD PRIMARY KEY (id),
  ADD CONSTRAINT uq_customer_profile_tenant UNIQUE (restaurant_id, id),
  ADD CONSTRAINT uq_customer_profile_phone UNIQUE (restaurant_id, normalized_phone);

CREATE UNIQUE INDEX uq_customer_profile_loyalty
  ON customer_profile (restaurant_id, loyalty_account_id)
  WHERE loyalty_account_id IS NOT NULL;

-- 2. Re-key customer_marketing_consent to customer_profile and add Decision 2 columns.
ALTER TABLE customer_marketing_consent
  ADD COLUMN customer_id UUID,
  ADD COLUMN purpose VARCHAR(40),
  ADD COLUMN evidence_ref VARCHAR(160),
  ADD COLUMN evidence_description VARCHAR(500),
  ADD COLUMN initiation_mode VARCHAR(24)
    CHECK (initiation_mode IN ('CUSTOMER_INITIATED', 'STAFF_CAPTURED')),
  ADD COLUMN captured_by UUID,
  ADD COLUMN captured_at TIMESTAMPTZ;

UPDATE customer_marketing_consent
SET customer_id = loyalty_account_id
WHERE customer_id IS NULL;

ALTER TABLE customer_marketing_consent
  DROP CONSTRAINT customer_marketing_consent_pkey;

ALTER TABLE customer_marketing_consent
  ALTER COLUMN customer_id SET NOT NULL,
  ALTER COLUMN loyalty_account_id DROP NOT NULL;

ALTER TABLE customer_marketing_consent
  ADD PRIMARY KEY (restaurant_id, customer_id, channel),
  ADD CONSTRAINT fk_customer_marketing_consent_customer
    FOREIGN KEY (restaurant_id, customer_id) REFERENCES customer_profile(restaurant_id, id),
  ADD CONSTRAINT fk_customer_marketing_consent_captured_by
    FOREIGN KEY (restaurant_id, captured_by) REFERENCES app_user(restaurant_id, id);

ALTER TABLE customer_marketing_consent
  ADD CONSTRAINT chk_customer_consent_opt_in_evidence CHECK (
    status <> 'OPTED_IN' OR (
      source IS NOT NULL
      AND length(btrim(source)) > 0
      AND upper(btrim(source)) <> 'ADMIN_MANUAL'
      AND purpose IS NOT NULL
      AND length(btrim(purpose)) > 0
      AND initiation_mode IS NOT NULL
      AND (
        (evidence_ref IS NOT NULL AND length(btrim(evidence_ref)) > 0)
        OR (evidence_description IS NOT NULL AND length(btrim(evidence_description)) > 0)
      )
    )
  ) NOT VALID;

-- 3. Re-key customer_consent_event to customer_profile and add Decision 2 columns.
ALTER TABLE customer_consent_event
  ADD COLUMN customer_id UUID,
  ADD COLUMN purpose VARCHAR(40),
  ADD COLUMN evidence_ref VARCHAR(160),
  ADD COLUMN evidence_description VARCHAR(500),
  ADD COLUMN initiation_mode VARCHAR(24)
    CHECK (initiation_mode IN ('CUSTOMER_INITIATED', 'STAFF_CAPTURED')),
  ADD COLUMN captured_at TIMESTAMPTZ NOT NULL DEFAULT now();

-- Populate customer_id only on existing immutable audit rows within this migration transaction.
ALTER TABLE customer_consent_event DISABLE TRIGGER consent_event_no_mutation;

UPDATE customer_consent_event
SET customer_id = loyalty_account_id
WHERE customer_id IS NULL;

ALTER TABLE customer_consent_event ENABLE TRIGGER consent_event_no_mutation;

ALTER TABLE customer_consent_event
  ALTER COLUMN customer_id SET NOT NULL,
  ALTER COLUMN loyalty_account_id DROP NOT NULL;

ALTER TABLE customer_consent_event
  ADD CONSTRAINT fk_customer_consent_event_customer
    FOREIGN KEY (restaurant_id, customer_id) REFERENCES customer_profile(restaurant_id, id);

ALTER TABLE customer_consent_event
  ADD CONSTRAINT chk_consent_event_opt_in_evidence CHECK (
    new_status <> 'OPTED_IN' OR (
      source IS NOT NULL
      AND length(btrim(source)) > 0
      AND upper(btrim(source)) <> 'ADMIN_MANUAL'
      AND purpose IS NOT NULL
      AND length(btrim(purpose)) > 0
      AND initiation_mode IS NOT NULL
      AND (
        (evidence_ref IS NOT NULL AND length(btrim(evidence_ref)) > 0)
        OR (evidence_description IS NOT NULL AND length(btrim(evidence_description)) > 0)
      )
    )
  ) NOT VALID;

CREATE INDEX ix_consent_event_customer
  ON customer_consent_event (restaurant_id, customer_id, created_at DESC, id DESC);

-- 4. Targeted additive indexes for CRM directory search/pagination and analytics/timeline.
CREATE INDEX ix_customer_profile_updated
  ON customer_profile (restaurant_id, updated_at DESC, id);

CREATE INDEX ix_customer_profile_email
  ON customer_profile (restaurant_id, lower(email))
  WHERE email IS NOT NULL;

CREATE INDEX ix_bill_rest_status_paid
  ON bill (restaurant_id, status, paid_at)
  WHERE status = 'PAID';

CREATE INDEX ix_payment_rest_bill_status
  ON payment (restaurant_id, bill_id, status);

CREATE INDEX ix_payment_refund_rest_payment_status
  ON payment_refund (restaurant_id, payment_id, status);

CREATE INDEX ix_lbe_rest_account_created
  ON loyalty_bill_earning (restaurant_id, account_id, created_at);

CREATE INDEX ix_lbr_rest_account_created
  ON loyalty_bill_redemption (restaurant_id, account_id, created_at);

-- 5. Re-assert least-privilege runtime grants (no DELETE/TRUNCATE or trigger privileges).
GRANT SELECT, INSERT, UPDATE ON customer_profile TO resto_runtime;
GRANT SELECT, INSERT, UPDATE ON customer_marketing_consent TO resto_runtime;
GRANT SELECT, INSERT ON customer_consent_event TO resto_runtime;
