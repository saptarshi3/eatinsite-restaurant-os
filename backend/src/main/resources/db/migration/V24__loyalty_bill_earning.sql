-- A settled bill can earn at most once, including concurrent/replayed finalization.
CREATE UNIQUE INDEX uq_loyalty_bill_earn ON loyalty_transaction(restaurant_id,bill_id)
 WHERE transaction_type='EARN' AND bill_id IS NOT NULL;
ALTER TABLE loyalty_transaction ADD CONSTRAINT uq_loyalty_transaction_tenant UNIQUE(restaurant_id,id);
CREATE TABLE loyalty_bill_earning (
 restaurant_id UUID NOT NULL, bill_id UUID NOT NULL, account_id UUID NOT NULL,
 transaction_id UUID NOT NULL, eligible_spend_paise BIGINT NOT NULL CHECK(eligible_spend_paise>0),
 earn_spend_paise BIGINT NOT NULL CHECK(earn_spend_paise>0), earn_points BIGINT NOT NULL CHECK(earn_points>0),
 expires_at TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 PRIMARY KEY(restaurant_id,bill_id), UNIQUE(restaurant_id,transaction_id),
 FOREIGN KEY(restaurant_id,bill_id) REFERENCES bill(restaurant_id,id),
 FOREIGN KEY(restaurant_id,account_id) REFERENCES loyalty_account(restaurant_id,id),
 FOREIGN KEY(restaurant_id,transaction_id) REFERENCES loyalty_transaction(restaurant_id,id)
);
CREATE TRIGGER loyalty_earning_no_mutation BEFORE UPDATE OR DELETE ON loyalty_bill_earning FOR EACH STATEMENT EXECUTE FUNCTION loyalty_ledger_immutable();
CREATE TRIGGER loyalty_earning_no_truncate BEFORE TRUNCATE ON loyalty_bill_earning FOR EACH STATEMENT EXECUTE FUNCTION loyalty_ledger_immutable();
GRANT SELECT,INSERT ON loyalty_bill_earning TO resto_runtime;
