CREATE TABLE loyalty_policy (
 restaurant_id UUID PRIMARY KEY REFERENCES restaurant(id),
 enabled BOOLEAN NOT NULL DEFAULT false,
 earn_spend_paise BIGINT CHECK(earn_spend_paise>0),
 earn_points BIGINT CHECK(earn_points>0),
 redeem_points BIGINT CHECK(redeem_points>0),
 redeem_value_paise BIGINT CHECK(redeem_value_paise>0),
 expiry_mode VARCHAR(12) NOT NULL DEFAULT 'UNCONFIGURED' CHECK(expiry_mode IN ('UNCONFIGURED','NEVER','DAYS')),
 expiry_days INT CHECK(expiry_days>0),
 CHECK((expiry_mode='DAYS' AND expiry_days IS NOT NULL) OR (expiry_mode<>'DAYS' AND expiry_days IS NULL)),
 CHECK(NOT enabled OR (earn_spend_paise IS NOT NULL AND earn_points IS NOT NULL AND redeem_points IS NOT NULL AND redeem_value_paise IS NOT NULL AND expiry_mode<>'UNCONFIGURED'))
);
CREATE TABLE loyalty_account (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(), restaurant_id UUID NOT NULL REFERENCES restaurant(id),
 normalized_phone VARCHAR(16) NOT NULL CHECK(normalized_phone ~ '^\+[1-9][0-9]{7,14}$'),
 -- A concurrency token, never a points balance. Only the ledger trigger can update it at runtime.
 ledger_revision BIGINT NOT NULL DEFAULT 0 CHECK(ledger_revision>=0),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 UNIQUE(restaurant_id,normalized_phone),UNIQUE(restaurant_id,id)
);
CREATE TABLE loyalty_transaction (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),restaurant_id UUID NOT NULL,account_id UUID NOT NULL,
 transaction_type VARCHAR(12) NOT NULL CHECK(transaction_type IN ('EARN','REDEMPTION','ADJUSTMENT','REVERSAL')),
 points_delta BIGINT NOT NULL CHECK(points_delta<>0),
 idempotency_key VARCHAR(100) NOT NULL CHECK(idempotency_key ~ '^[A-Za-z0-9._:-]{1,100}$'),
 reason VARCHAR(300) NOT NULL CHECK(length(btrim(reason))>0),
 order_id UUID,bill_id UUID,actor_id UUID,created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 CHECK(transaction_type<>'EARN' OR points_delta>0),
 CHECK(transaction_type<>'REDEMPTION' OR points_delta<0),
 CHECK(transaction_type<>'ADJUSTMENT' OR actor_id IS NOT NULL),
 FOREIGN KEY(restaurant_id,account_id) REFERENCES loyalty_account(restaurant_id,id),
 FOREIGN KEY(restaurant_id,order_id) REFERENCES customer_order(restaurant_id,id),
 FOREIGN KEY(restaurant_id,bill_id) REFERENCES bill(restaurant_id,id),
 FOREIGN KEY(restaurant_id,actor_id) REFERENCES app_user(restaurant_id,id),
 UNIQUE(restaurant_id,idempotency_key)
);
CREATE INDEX ix_loyalty_account_ledger ON loyalty_transaction(restaurant_id,account_id,created_at,id);
CREATE VIEW loyalty_account_balance AS
 SELECT a.id,a.restaurant_id,a.created_at,COALESCE(sum(t.points_delta),0)::BIGINT AS points_balance
 FROM loyalty_account a LEFT JOIN loyalty_transaction t ON t.restaurant_id=a.restaurant_id AND t.account_id=a.id
 GROUP BY a.id,a.restaurant_id,a.created_at;

CREATE FUNCTION loyalty_guard_insert() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
DECLARE active BOOLEAN; balance NUMERIC;
BEGIN
 SELECT enabled INTO active FROM public.loyalty_policy WHERE restaurant_id=NEW.restaurant_id FOR SHARE;
 IF active IS DISTINCT FROM true THEN RAISE EXCEPTION 'Loyalty is not enabled' USING ERRCODE='23514'; END IF;
 -- The actual write also prevents stale-snapshot write skew at REPEATABLE READ/SERIALIZABLE.
 UPDATE public.loyalty_account SET ledger_revision=ledger_revision+1 WHERE restaurant_id=NEW.restaurant_id AND id=NEW.account_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Loyalty account not found' USING ERRCODE='23503'; END IF;
 SELECT COALESCE(sum(points_delta),0)+NEW.points_delta INTO balance FROM public.loyalty_transaction WHERE restaurant_id=NEW.restaurant_id AND account_id=NEW.account_id;
 IF balance<0 OR balance>9223372036854775807 THEN RAISE EXCEPTION 'Invalid loyalty balance' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION loyalty_guard_insert() FROM PUBLIC,resto_runtime;
CREATE TRIGGER loyalty_validate_insert BEFORE INSERT ON loyalty_transaction FOR EACH ROW EXECUTE FUNCTION loyalty_guard_insert();
CREATE FUNCTION loyalty_ledger_immutable() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'Loyalty ledger is immutable' USING ERRCODE='55000'; END $$;
CREATE TRIGGER loyalty_no_mutation BEFORE UPDATE OR DELETE ON loyalty_transaction FOR EACH STATEMENT EXECUTE FUNCTION loyalty_ledger_immutable();
CREATE TRIGGER loyalty_no_truncate BEFORE TRUNCATE ON loyalty_transaction FOR EACH STATEMENT EXECUTE FUNCTION loyalty_ledger_immutable();
GRANT SELECT,INSERT,UPDATE ON loyalty_policy TO resto_runtime;
GRANT SELECT,INSERT ON loyalty_account,loyalty_transaction TO resto_runtime;
GRANT SELECT ON loyalty_account_balance TO resto_runtime;
