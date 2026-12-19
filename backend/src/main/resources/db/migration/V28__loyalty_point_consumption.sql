ALTER TABLE loyalty_transaction ADD COLUMN source_transaction_id UUID;
ALTER TABLE loyalty_transaction ADD COLUMN source_operation VARCHAR(10) CHECK(source_operation IN ('EXPIRY','CLAWBACK'));
ALTER TABLE loyalty_transaction ADD CONSTRAINT fk_loyalty_source FOREIGN KEY(restaurant_id,source_transaction_id) REFERENCES loyalty_transaction(restaurant_id,id);
ALTER TABLE loyalty_transaction ADD CHECK((source_transaction_id IS NULL AND source_operation IS NULL) OR (source_transaction_id IS NOT NULL AND source_operation IS NOT NULL AND transaction_type='REVERSAL' AND points_delta<0));
CREATE UNIQUE INDEX uq_loyalty_lot_expiry ON loyalty_transaction(restaurant_id,source_transaction_id) WHERE source_operation='EXPIRY';
CREATE TABLE loyalty_point_consumption (
 restaurant_id UUID NOT NULL,debit_id UUID NOT NULL,credit_id UUID NOT NULL,points BIGINT NOT NULL CHECK(points>0),
 PRIMARY KEY(restaurant_id,debit_id,credit_id),
 FOREIGN KEY(restaurant_id,debit_id) REFERENCES loyalty_transaction(restaurant_id,id),
 FOREIGN KEY(restaurant_id,credit_id) REFERENCES loyalty_transaction(restaurant_id,id)
);
CREATE TRIGGER immutable_rows BEFORE UPDATE OR DELETE ON loyalty_point_consumption FOR EACH STATEMENT EXECUTE FUNCTION loyalty_ledger_immutable();
CREATE TRIGGER immutable_truncate BEFORE TRUNCATE ON loyalty_point_consumption FOR EACH STATEMENT EXECUTE FUNCTION loyalty_ledger_immutable();
GRANT SELECT ON loyalty_point_consumption TO resto_runtime;
CREATE VIEW loyalty_unspent_credit AS
 SELECT t.id,t.restaurant_id,t.account_id,t.created_at,t.transaction_type,
 (t.points_delta-coalesce(sum(c.points),0))::bigint remaining_points
 FROM loyalty_transaction t LEFT JOIN loyalty_point_consumption c ON c.restaurant_id=t.restaurant_id AND c.credit_id=t.id
 WHERE t.points_delta>0 GROUP BY t.id;
GRANT SELECT ON loyalty_unspent_credit TO resto_runtime;

CREATE FUNCTION loyalty_allocate_debit(rid UUID,tid UUID) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
DECLARE debit RECORD; credit RECORD; remaining BIGINT; take BIGINT;
BEGIN
 SELECT * INTO debit FROM public.loyalty_transaction WHERE restaurant_id=rid AND id=tid AND points_delta<0;
 IF NOT FOUND THEN RETURN; END IF;
 remaining=-debit.points_delta;
 IF debit.source_transaction_id IS NOT NULL THEN
  IF NOT EXISTS(SELECT 1 FROM public.loyalty_transaction t WHERE t.restaurant_id=rid AND t.id=debit.source_transaction_id AND t.account_id=debit.account_id AND t.transaction_type='EARN' AND t.points_delta>0) THEN
   RAISE EXCEPTION 'Invalid loyalty source' USING ERRCODE='23514'; END IF;
  IF debit.source_operation='EXPIRY' AND NOT EXISTS(SELECT 1 FROM public.loyalty_bill_earning e WHERE e.restaurant_id=rid AND e.transaction_id=debit.source_transaction_id AND e.expires_at<=CURRENT_TIMESTAMP) THEN
   RAISE EXCEPTION 'Loyalty lot is not due' USING ERRCODE='23514'; END IF;
 END IF;
 FOR credit IN SELECT * FROM public.loyalty_unspent_credit u WHERE u.restaurant_id=rid AND u.account_id=debit.account_id AND u.remaining_points>0
  AND (debit.source_operation IS DISTINCT FROM 'EXPIRY' OR u.id=debit.source_transaction_id)
  ORDER BY (u.id=debit.source_transaction_id) DESC NULLS LAST,u.created_at,u.id LOOP
  take=least(remaining,credit.remaining_points);
  INSERT INTO public.loyalty_point_consumption VALUES(rid,tid,credit.id,take);
  remaining=remaining-take; IF remaining=0 THEN EXIT; END IF;
 END LOOP;
 IF remaining<>0 THEN RAISE EXCEPTION 'Insufficient unspent loyalty credits' USING ERRCODE='23514'; END IF;
END $$;
REVOKE ALL ON FUNCTION loyalty_allocate_debit(UUID,UUID) FROM PUBLIC,resto_runtime;
-- Historical fungible credits/debits predate lot expiry. Preserve all postings and assign their consumption FIFO.
DO $$ DECLARE debit RECORD; BEGIN
 FOR debit IN SELECT restaurant_id,id FROM loyalty_transaction WHERE points_delta<0 ORDER BY created_at,id LOOP
  PERFORM loyalty_allocate_debit(debit.restaurant_id,debit.id);
 END LOOP;
END $$;
CREATE FUNCTION loyalty_track_debit() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
BEGIN IF NEW.points_delta<0 THEN PERFORM public.loyalty_allocate_debit(NEW.restaurant_id,NEW.id); END IF; RETURN NEW; END $$;
REVOKE ALL ON FUNCTION loyalty_track_debit() FROM PUBLIC,resto_runtime;
CREATE TRIGGER loyalty_track_debit AFTER INSERT ON loyalty_transaction FOR EACH ROW EXECUTE FUNCTION loyalty_track_debit();
CREATE FUNCTION loyalty_try_lock_account(rid UUID,aid UUID) RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
DECLARE found_id UUID; BEGIN SELECT id INTO found_id FROM public.loyalty_account WHERE restaurant_id=rid AND id=aid FOR UPDATE SKIP LOCKED; RETURN found_id; END $$;
REVOKE ALL ON FUNCTION loyalty_try_lock_account(UUID,UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION loyalty_try_lock_account(UUID,UUID) TO resto_runtime;

-- Prefer the refunded earning lot before other credits; expired lots cannot be clawed back again.
CREATE OR REPLACE FUNCTION loyalty_collect_clawback(rid UUID,aid UUID) RETURNS void
 LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
DECLARE claim RECORD; available BIGINT; take BIGINT; tid UUID;
BEGIN
 PERFORM 1 FROM public.loyalty_policy WHERE restaurant_id=rid AND enabled FOR SHARE;
 IF NOT FOUND THEN RETURN; END IF;
 PERFORM public.loyalty_lock_account(rid,aid);
 FOR claim IN SELECT o.*,e.bill_id,e.earn_transaction_id FROM public.loyalty_outstanding_clawback o JOIN public.loyalty_refund_effect e ON e.restaurant_id=o.restaurant_id AND e.id=o.effect_id
 WHERE o.restaurant_id=rid AND o.account_id=aid AND o.outstanding_points>0 ORDER BY o.created_at,o.id LOOP
  SELECT coalesce(sum(points_delta),0)::bigint INTO available FROM public.loyalty_transaction WHERE restaurant_id=rid AND account_id=aid;
  take=least(available,claim.outstanding_points); IF take<=0 THEN EXIT; END IF;
  tid=gen_random_uuid();
  INSERT INTO public.loyalty_transaction(id,restaurant_id,account_id,transaction_type,points_delta,idempotency_key,reason,bill_id,source_transaction_id,source_operation)
  VALUES(tid,rid,aid,'REVERSAL',-take,'clawback:'||tid,'Confirmed refund earning clawback',claim.bill_id,claim.earn_transaction_id,'CLAWBACK');
  INSERT INTO public.loyalty_clawback_recovery VALUES(rid,claim.id,tid,take);
  INSERT INTO public.audit_log(restaurant_id,action,entity,entity_id,details) VALUES(rid,'LOYALTY_CLAWBACK_RECOVERED','loyalty_account',aid::text,jsonb_build_object('transactionId',tid::text,'points',take::text));
 END LOOP;
END $$;
