CREATE TABLE invoice_counter (
 restaurant_id UUID NOT NULL REFERENCES restaurant(id),
 fy VARCHAR(9) NOT NULL,
 last_no BIGINT NOT NULL CHECK(last_no>0),
 PRIMARY KEY(restaurant_id,fy)
);
ALTER TABLE bill ADD COLUMN receipt_token VARCHAR(64) UNIQUE;
CREATE UNIQUE INDEX uq_bill_restaurant_invoice ON bill(restaurant_id,invoice_no) WHERE invoice_no IS NOT NULL;
ALTER TABLE payment ADD COLUMN reference VARCHAR(120);
ALTER TABLE payment ADD COLUMN idempotency_key VARCHAR(64);
CREATE UNIQUE INDEX uq_manual_payment_key ON payment(restaurant_id,bill_id,idempotency_key) WHERE idempotency_key IS NOT NULL;
GRANT SELECT,INSERT,UPDATE ON invoice_counter TO resto_runtime;
