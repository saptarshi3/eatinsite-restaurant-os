ALTER TABLE restaurant ADD COLUMN reservation_cancel_cutoff_minutes INT CHECK(reservation_cancel_cutoff_minutes BETWEEN 0 AND 525600);
ALTER TABLE restaurant ADD COLUMN reservation_arrival_early_minutes INT CHECK(reservation_arrival_early_minutes BETWEEN 0 AND 1440);
ALTER TABLE restaurant ADD COLUMN reservation_no_show_grace_minutes INT NOT NULL DEFAULT 15 CHECK(reservation_no_show_grace_minutes BETWEEN 1 AND 1440);
ALTER TABLE restaurant ADD COLUMN reservation_no_show_refund VARCHAR(10) NOT NULL DEFAULT 'REVIEW' CHECK(reservation_no_show_refund IN ('REVIEW','FULL'));
ALTER TABLE restaurant ADD COLUMN reservation_excess_policy VARCHAR(10) NOT NULL DEFAULT 'REVIEW' CHECK(reservation_excess_policy IN ('REVIEW','REFUND'));
ALTER TABLE reservation ADD COLUMN cancelled_at TIMESTAMPTZ;
ALTER TABLE reservation ADD COLUMN cancellation_reason VARCHAR(300);
ALTER TABLE reservation ADD COLUMN refund_eligible BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE reservation ADD COLUMN deposit_resolution VARCHAR(30) NOT NULL DEFAULT 'NONE';
ALTER TABLE reservation_deposit_payment ADD CONSTRAINT uq_deposit_tenant UNIQUE(restaurant_id,id);
ALTER TABLE reservation_deposit_payment ADD COLUMN gateway_payment_id VARCHAR(80);
ALTER TABLE reservation_deposit_payment ADD COLUMN paid_at TIMESTAMPTZ;
ALTER TABLE reservation_deposit_payment ADD COLUMN review_reason VARCHAR(80);
CREATE UNIQUE INDEX uq_deposit_capture ON reservation_deposit_payment(provider,gateway_payment_id) WHERE gateway_payment_id IS NOT NULL;
CREATE UNIQUE INDEX uq_session_reservation ON table_session(restaurant_id,reservation_id) WHERE reservation_id IS NOT NULL;

-- One verified gateway capture may fund either a bill or a deposit, never both.
CREATE TABLE gateway_capture (
 provider VARCHAR(20) NOT NULL, payment_reference VARCHAR(80) NOT NULL,
 restaurant_id UUID NOT NULL REFERENCES restaurant(id), kind VARCHAR(10) NOT NULL CHECK(kind IN ('BILL','DEPOSIT')),
 record_id UUID NOT NULL, PRIMARY KEY(provider,payment_reference)
);
INSERT INTO gateway_capture(provider,payment_reference,restaurant_id,kind,record_id)
 SELECT provider,gateway_payment_id,restaurant_id,'BILL',id FROM payment WHERE provider IS NOT NULL AND gateway_payment_id IS NOT NULL;
INSERT INTO gateway_capture(provider,payment_reference,restaurant_id,kind,record_id)
 SELECT provider,gateway_payment_id,restaurant_id,'DEPOSIT',id FROM reservation_deposit_payment WHERE gateway_payment_id IS NOT NULL;
CREATE TABLE reservation_deposit_event (
 provider VARCHAR(20) NOT NULL,event_id CHAR(64) NOT NULL,restaurant_id UUID NOT NULL,
 payment_id UUID NOT NULL,created_at TIMESTAMPTZ NOT NULL DEFAULT now(),PRIMARY KEY(provider,event_id),
 FOREIGN KEY(restaurant_id,payment_id) REFERENCES reservation_deposit_payment(restaurant_id,id)
);
CREATE TABLE reservation_deposit_refund (
 id UUID PRIMARY KEY,restaurant_id UUID NOT NULL,payment_id UUID NOT NULL,
 amount_paise BIGINT NOT NULL CHECK(amount_paise>0),idempotency_key VARCHAR(100) NOT NULL,
 status VARCHAR(12) NOT NULL DEFAULT 'READY' CHECK(status IN ('READY','SENDING','PENDING','SUCCEEDED','FAILED','UNKNOWN')),
 provider_ref VARCHAR(100),attempted_at TIMESTAMPTZ,created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 FOREIGN KEY(restaurant_id,payment_id) REFERENCES reservation_deposit_payment(restaurant_id,id),
 UNIQUE(restaurant_id,idempotency_key), UNIQUE(restaurant_id,payment_id), UNIQUE(provider_ref),UNIQUE(restaurant_id,id)
);
CREATE TABLE reservation_refund_request (
 restaurant_id UUID NOT NULL, idempotency_key VARCHAR(100) NOT NULL, refund_id UUID NOT NULL,
 PRIMARY KEY(restaurant_id,idempotency_key), FOREIGN KEY(restaurant_id,refund_id) REFERENCES reservation_deposit_refund(restaurant_id,id)
);
CREATE TABLE reservation_deposit_application (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(), restaurant_id UUID NOT NULL,payment_id UUID NOT NULL,
 bill_id UUID NOT NULL, amount_paise BIGINT NOT NULL CHECK(amount_paise>=0),
 excess_paise BIGINT NOT NULL CHECK(excess_paise>=0),created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 FOREIGN KEY(restaurant_id,payment_id) REFERENCES reservation_deposit_payment(restaurant_id,id),
 FOREIGN KEY(restaurant_id,bill_id) REFERENCES bill(restaurant_id,id),UNIQUE(payment_id),UNIQUE(bill_id)
);
GRANT SELECT,INSERT ON gateway_capture,reservation_deposit_event,reservation_deposit_application TO resto_runtime;
GRANT SELECT,INSERT,UPDATE ON reservation_deposit_refund TO resto_runtime;
GRANT SELECT,INSERT ON reservation_refund_request TO resto_runtime;
