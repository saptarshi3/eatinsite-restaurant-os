-- Preserve historical orders; only newly submitted requests have an exact payload snapshot.
ALTER TABLE customer_order ADD COLUMN request_payload JSONB;

-- Multiple keys may resolve to the same pending checkout without creating another gateway order.
CREATE TABLE guest_checkout_request (
 restaurant_id UUID NOT NULL,
 session_id UUID NOT NULL,
 idempotency_key VARCHAR(64) NOT NULL CHECK (length(idempotency_key) BETWEEN 8 AND 64),
 payment_id UUID NOT NULL,
 requested_amount_paise BIGINT CHECK (requested_amount_paise > 0),
 requested_share_id UUID,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 PRIMARY KEY (restaurant_id,session_id,idempotency_key),
 FOREIGN KEY (restaurant_id,session_id) REFERENCES table_session(restaurant_id,id),
 FOREIGN KEY (restaurant_id,payment_id) REFERENCES payment(restaurant_id,id),
 FOREIGN KEY (restaurant_id,requested_share_id) REFERENCES bill_share(restaurant_id,id)
);
GRANT SELECT,INSERT ON guest_checkout_request TO resto_runtime;
