-- Row locks require UPDATE privilege in PostgreSQL. The runtime must not receive
-- UPDATE on account columns merely to serialize ledger work.
CREATE FUNCTION loyalty_lock_account(rid UUID,aid UUID) RETURNS UUID
 LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
DECLARE found_id UUID;
BEGIN
 SELECT id INTO found_id FROM public.loyalty_account WHERE restaurant_id=rid AND id=aid FOR UPDATE;
 RETURN found_id;
END $$;
REVOKE ALL ON FUNCTION loyalty_lock_account(UUID,UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION loyalty_lock_account(UUID,UUID) TO resto_runtime;
