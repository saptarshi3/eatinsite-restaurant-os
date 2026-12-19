CREATE TABLE reservation_deposit_payment (
 id UUID PRIMARY KEY,
 restaurant_id UUID NOT NULL,
 reservation_id UUID NOT NULL,
 partner_key_id UUID NOT NULL,
 idempotency_key VARCHAR(100) NOT NULL,
 amount_paise BIGINT NOT NULL CHECK(amount_paise > 0),
 currency CHAR(3) NOT NULL DEFAULT 'INR' CHECK(currency='INR'),
 status VARCHAR(12) NOT NULL CHECK(status IN ('INITIATING','PENDING','UNKNOWN','SUCCEEDED')),
 provider VARCHAR(20),
 gateway_order_id VARCHAR(100),
 public_key VARCHAR(120),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 FOREIGN KEY(restaurant_id,reservation_id) REFERENCES reservation(restaurant_id,id),
 FOREIGN KEY(restaurant_id,partner_key_id) REFERENCES partner_key(restaurant_id,id),
 UNIQUE(restaurant_id,idempotency_key),
 -- No replacement checkout until a later reconciliation/retry policy can prove it safe.
 UNIQUE(restaurant_id,reservation_id),
 UNIQUE(provider,gateway_order_id),
 CHECK(status NOT IN ('PENDING','SUCCEEDED') OR
       (provider IS NOT NULL AND gateway_order_id IS NOT NULL AND public_key IS NOT NULL))
);
GRANT SELECT,INSERT,UPDATE ON reservation_deposit_payment TO resto_runtime;
