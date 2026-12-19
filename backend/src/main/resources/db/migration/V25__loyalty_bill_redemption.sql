CREATE TABLE loyalty_bill_redemption (
 restaurant_id UUID NOT NULL,bill_id UUID NOT NULL,account_id UUID NOT NULL,transaction_id UUID NOT NULL,
 idempotency_key VARCHAR(100) NOT NULL CHECK(idempotency_key ~ '^[A-Za-z0-9._:-]{1,100}$'),
 points BIGINT NOT NULL CHECK(points>0),value_paise BIGINT NOT NULL CHECK(value_paise>0),
 quoted_version BIGINT NOT NULL,redeem_points BIGINT NOT NULL CHECK(redeem_points>0),
 redeem_value_paise BIGINT NOT NULL CHECK(redeem_value_paise>0),created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 PRIMARY KEY(restaurant_id,bill_id),UNIQUE(restaurant_id,idempotency_key),
 FOREIGN KEY(restaurant_id,bill_id) REFERENCES bill(restaurant_id,id),
 FOREIGN KEY(restaurant_id,account_id) REFERENCES loyalty_account(restaurant_id,id),
 FOREIGN KEY(restaurant_id,transaction_id) REFERENCES loyalty_transaction(restaurant_id,id)
);
CREATE TRIGGER loyalty_redemption_no_mutation BEFORE UPDATE OR DELETE ON loyalty_bill_redemption FOR EACH STATEMENT EXECUTE FUNCTION loyalty_ledger_immutable();
CREATE TRIGGER loyalty_redemption_no_truncate BEFORE TRUNCATE ON loyalty_bill_redemption FOR EACH STATEMENT EXECUTE FUNCTION loyalty_ledger_immutable();
GRANT SELECT,INSERT ON loyalty_bill_redemption TO resto_runtime;
