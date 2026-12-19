ALTER TABLE payment_refund ADD CONSTRAINT uq_payment_refund_tenant UNIQUE(restaurant_id,id);
ALTER TABLE payment_refund DROP CONSTRAINT payment_refund_status_check;
ALTER TABLE payment_refund ADD CONSTRAINT payment_refund_status_check CHECK(status IN ('PENDING','SENDING','UNKNOWN','SUCCEEDED','FAILED'));
ALTER TABLE payment_refund ADD COLUMN attempted_at TIMESTAMPTZ;
CREATE TABLE loyalty_refund_effect (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),restaurant_id UUID NOT NULL,bill_id UUID NOT NULL,
 refund_id UUID,source_key VARCHAR(100) NOT NULL,refunded_paise BIGINT NOT NULL CHECK(refunded_paise>=0),
 earned_reversed BIGINT NOT NULL CHECK(earned_reversed>=0),redeemed_restored BIGINT NOT NULL CHECK(redeemed_restored>=0),
 earn_transaction_id UUID,redeem_transaction_id UUID,created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 UNIQUE(restaurant_id,source_key),UNIQUE(restaurant_id,id),
 FOREIGN KEY(restaurant_id,bill_id) REFERENCES bill(restaurant_id,id),
 FOREIGN KEY(restaurant_id,refund_id) REFERENCES payment_refund(restaurant_id,id),
 FOREIGN KEY(restaurant_id,earn_transaction_id) REFERENCES loyalty_transaction(restaurant_id,id),
 FOREIGN KEY(restaurant_id,redeem_transaction_id) REFERENCES loyalty_transaction(restaurant_id,id)
);
CREATE TABLE loyalty_clawback (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),restaurant_id UUID NOT NULL,account_id UUID NOT NULL,
 effect_id UUID NOT NULL,points BIGINT NOT NULL CHECK(points>0),created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 UNIQUE(restaurant_id,effect_id),UNIQUE(restaurant_id,id),
 FOREIGN KEY(restaurant_id,effect_id) REFERENCES loyalty_refund_effect(restaurant_id,id),
 FOREIGN KEY(restaurant_id,account_id) REFERENCES loyalty_account(restaurant_id,id)
);
CREATE TABLE loyalty_clawback_recovery (
 restaurant_id UUID NOT NULL,claim_id UUID NOT NULL,transaction_id UUID NOT NULL,points BIGINT NOT NULL CHECK(points>0),
 PRIMARY KEY(restaurant_id,transaction_id),
 FOREIGN KEY(restaurant_id,claim_id) REFERENCES loyalty_clawback(restaurant_id,id),
 FOREIGN KEY(restaurant_id,transaction_id) REFERENCES loyalty_transaction(restaurant_id,id)
);
CREATE TABLE loyalty_redemption_restoration (
 restaurant_id UUID NOT NULL,effect_id UUID NOT NULL,transaction_id UUID NOT NULL,
 PRIMARY KEY(restaurant_id,effect_id),
 FOREIGN KEY(restaurant_id,effect_id) REFERENCES loyalty_refund_effect(restaurant_id,id),
 FOREIGN KEY(restaurant_id,transaction_id) REFERENCES loyalty_transaction(restaurant_id,id)
);
CREATE VIEW loyalty_outstanding_clawback AS
 SELECT c.id,c.restaurant_id,c.account_id,c.effect_id,c.created_at,
 (c.points-coalesce(sum(r.points),0))::bigint outstanding_points
 FROM loyalty_clawback c LEFT JOIN loyalty_clawback_recovery r ON r.restaurant_id=c.restaurant_id AND r.claim_id=c.id
 GROUP BY c.id;

-- Every later positive posting (including administrative credits) repays old debt before it can be spent.
-- The V22 policy, concurrency, non-negative-balance and immutability guards remain unchanged.
CREATE FUNCTION loyalty_collect_clawback(rid UUID,aid UUID) RETURNS void
 LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
DECLARE claim RECORD; available BIGINT; take BIGINT; tid UUID;
BEGIN
 PERFORM 1 FROM public.loyalty_policy WHERE restaurant_id=rid AND enabled FOR SHARE;
 IF NOT FOUND THEN RETURN; END IF;
 PERFORM public.loyalty_lock_account(rid,aid);
 FOR claim IN SELECT o.*,e.bill_id FROM public.loyalty_outstanding_clawback o JOIN public.loyalty_refund_effect e ON e.restaurant_id=o.restaurant_id AND e.id=o.effect_id
 WHERE o.restaurant_id=rid AND o.account_id=aid AND o.outstanding_points>0 ORDER BY o.created_at,o.id LOOP
  SELECT coalesce(sum(points_delta),0)::bigint INTO available FROM public.loyalty_transaction WHERE restaurant_id=rid AND account_id=aid;
  take=least(available,claim.outstanding_points); IF take<=0 THEN EXIT; END IF;
  tid=gen_random_uuid();
  INSERT INTO public.loyalty_transaction(id,restaurant_id,account_id,transaction_type,points_delta,idempotency_key,reason,bill_id)
  VALUES(tid,rid,aid,'REVERSAL',-take,'clawback:'||tid,'Confirmed refund earning clawback',claim.bill_id);
  INSERT INTO public.loyalty_clawback_recovery VALUES(rid,claim.id,tid,take);
  INSERT INTO public.audit_log(restaurant_id,action,entity,entity_id,details) VALUES(rid,'LOYALTY_CLAWBACK_RECOVERED','loyalty_account',aid::text,jsonb_build_object('transactionId',tid::text,'points',take::text));
 END LOOP;
END $$;
REVOKE ALL ON FUNCTION loyalty_collect_clawback(UUID,UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION loyalty_collect_clawback(UUID,UUID) TO resto_runtime;
CREATE FUNCTION loyalty_recover_on_credit() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
BEGIN IF NEW.points_delta>0 THEN PERFORM public.loyalty_collect_clawback(NEW.restaurant_id,NEW.account_id); END IF; RETURN NEW; END $$;
REVOKE ALL ON FUNCTION loyalty_recover_on_credit() FROM PUBLIC,resto_runtime;
CREATE TRIGGER loyalty_recover_credit AFTER INSERT ON loyalty_transaction FOR EACH ROW EXECUTE FUNCTION loyalty_recover_on_credit();

DO $$ DECLARE tab TEXT; BEGIN
 FOREACH tab IN ARRAY ARRAY['loyalty_refund_effect','loyalty_clawback','loyalty_clawback_recovery','loyalty_redemption_restoration'] LOOP
  EXECUTE format('CREATE TRIGGER immutable_rows BEFORE UPDATE OR DELETE ON %I FOR EACH STATEMENT EXECUTE FUNCTION loyalty_ledger_immutable()',tab);
  EXECUTE format('CREATE TRIGGER immutable_truncate BEFORE TRUNCATE ON %I FOR EACH STATEMENT EXECUTE FUNCTION loyalty_ledger_immutable()',tab);
  EXECUTE format('GRANT SELECT,INSERT ON %I TO resto_runtime',tab);
 END LOOP;
END $$;
GRANT SELECT ON loyalty_outstanding_clawback TO resto_runtime;
