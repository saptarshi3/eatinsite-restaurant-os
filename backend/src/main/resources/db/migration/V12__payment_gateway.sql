ALTER TABLE payment ADD COLUMN currency CHAR(3) NOT NULL DEFAULT 'INR';
ALTER TABLE payment ADD COLUMN provider VARCHAR(20);
ALTER TABLE payment ADD COLUMN review_reason VARCHAR(120);
CREATE UNIQUE INDEX uq_gateway_order ON payment(gateway_order_id) WHERE gateway_order_id IS NOT NULL;
CREATE TABLE gateway_event (
 id VARCHAR(64) PRIMARY KEY,provider VARCHAR(20) NOT NULL,payment_id UUID,
 payload_hash CHAR(64) NOT NULL,result VARCHAR(40) NOT NULL DEFAULT 'RECEIVED',
 created_at TIMESTAMPTZ NOT NULL DEFAULT now());
ALTER TABLE payment ADD CONSTRAINT uq_payment_tenant UNIQUE(restaurant_id,id);
CREATE TABLE payment_refund (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),restaurant_id UUID NOT NULL,payment_id UUID NOT NULL,
 amount_paise BIGINT NOT NULL CHECK(amount_paise>0),reason VARCHAR(300) NOT NULL,
 idempotency_key VARCHAR(64) NOT NULL,provider_ref VARCHAR(100),status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING','SUCCEEDED','FAILED')),
 requested_by UUID NOT NULL,created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 FOREIGN KEY(restaurant_id,payment_id) REFERENCES payment(restaurant_id,id),
 FOREIGN KEY(restaurant_id,requested_by) REFERENCES app_user(restaurant_id,id),UNIQUE(restaurant_id,idempotency_key));
GRANT SELECT,INSERT,UPDATE ON gateway_event,payment_refund TO resto_runtime;
CREATE TABLE dev_gateway_order(order_id VARCHAR(80) PRIMARY KEY,amount_paise BIGINT NOT NULL,state VARCHAR(20) NOT NULL DEFAULT 'PENDING');
GRANT SELECT,INSERT,UPDATE ON dev_gateway_order TO resto_runtime;
