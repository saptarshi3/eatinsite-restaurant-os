-- =============================================================================
-- Authoritative Fresh-Install Schema Baseline (equivalent to Flyway V1..V32)
-- Generated from disposable PostgreSQL 16 database migrated through V32.
--
-- Prerequisites:
--   1. DBA runs backend/ops/bootstrap-roles.sql (idempotent; creates NOLOGIN
--      resto_runtime without unsafe privileges or inherited memberships).
--   2. Extension btree_gist must be available (or pre-installed by DBA before
--      running this script as a non-superuser migration role).
--
-- Guarantees:
--   - Contains NO CREATE ROLE statements and NO hardcoded role owners.
--   - Works when resto_runtime already exists in the cluster.
--   - Works when the migration identity lacks CREATEROLE and SUPERUSER.
--   - Preserves all tables, constraints (including GiST exclusion constraints),
--     indexes, sequences, views, triggers, SECURITY DEFINER functions with
--     pinned search_path, required reference rows, and least-privilege grants.
--
-- After loading this script, baseline Flyway at version 32 (see
-- backend/ops/DATABASE_PROVISIONING.md) so future V33+ migrations run in order.
-- =============================================================================

--
-- PostgreSQL database dump
--


-- Dumped from database version 16.16 (Debian 16.16-1.pgdg13+1)
-- Dumped by pg_dump version 16.16 (Debian 16.16-1.pgdg13+1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: btree_gist; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS btree_gist WITH SCHEMA public;


--
-- Name: EXTENSION btree_gist; Type: COMMENT; Schema: -; Owner: -
--



--
-- Name: loyalty_allocate_debit(uuid, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.loyalty_allocate_debit(rid uuid, tid uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'pg_temp'
    AS $$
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


--
-- Name: loyalty_collect_clawback(uuid, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.loyalty_collect_clawback(rid uuid, aid uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'pg_temp'
    AS $$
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


--
-- Name: loyalty_guard_insert(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.loyalty_guard_insert() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'pg_temp'
    AS $$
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


--
-- Name: loyalty_ledger_immutable(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.loyalty_ledger_immutable() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN RAISE EXCEPTION 'Loyalty ledger is immutable' USING ERRCODE='55000'; END $$;


--
-- Name: loyalty_lock_account(uuid, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.loyalty_lock_account(rid uuid, aid uuid) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'pg_temp'
    AS $$
DECLARE found_id UUID;
BEGIN
 SELECT id INTO found_id FROM public.loyalty_account WHERE restaurant_id=rid AND id=aid FOR UPDATE;
 RETURN found_id;
END $$;


--
-- Name: loyalty_recover_on_credit(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.loyalty_recover_on_credit() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'pg_temp'
    AS $$
BEGIN IF NEW.points_delta>0 THEN PERFORM public.loyalty_collect_clawback(NEW.restaurant_id,NEW.account_id); END IF; RETURN NEW; END $$;


--
-- Name: loyalty_track_debit(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.loyalty_track_debit() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'pg_temp'
    AS $$
BEGIN IF NEW.points_delta<0 THEN PERFORM public.loyalty_allocate_debit(NEW.restaurant_id,NEW.id); END IF; RETURN NEW; END $$;


--
-- Name: loyalty_try_lock_account(uuid, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.loyalty_try_lock_account(rid uuid, aid uuid) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'pg_temp'
    AS $$
DECLARE found_id UUID; BEGIN SELECT id INTO found_id FROM public.loyalty_account WHERE restaurant_id=rid AND id=aid FOR UPDATE SKIP LOCKED; RETURN found_id; END $$;


--
-- Name: protect_financial_history(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.protect_financial_history() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN RAISE EXCEPTION 'Financial history is immutable'; END $$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: app_user; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.app_user (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    restaurant_id uuid NOT NULL,
    role character varying(20) NOT NULL,
    full_name character varying(120) NOT NULL,
    email character varying(255) NOT NULL,
    phone character varying(20) NOT NULL,
    password_hash character varying(120),
    status character varying(20) NOT NULL,
    token_version integer DEFAULT 0 NOT NULL,
    failed_logins integer DEFAULT 0 NOT NULL,
    locked_until timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    mfa_secret text,
    mfa_last_step bigint DEFAULT '-1'::integer NOT NULL,
    shift_managed boolean DEFAULT false NOT NULL,
    CONSTRAINT app_user_role_check CHECK (((role)::text = ANY ((ARRAY['OWNER'::character varying, 'MANAGER'::character varying, 'CASHIER'::character varying, 'WAITER'::character varying])::text[]))),
    CONSTRAINT app_user_status_check CHECK (((status)::text = ANY ((ARRAY['INVITED'::character varying, 'PENDING'::character varying, 'ACTIVE'::character varying, 'SUSPENDED'::character varying, 'REJECTED'::character varying])::text[])))
);


--
-- Name: audit_log; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.audit_log (
    id bigint NOT NULL,
    restaurant_id uuid,
    actor_id uuid,
    action character varying(60) NOT NULL,
    entity character varying(40),
    entity_id character varying(60),
    details jsonb,
    ip character varying(45),
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: audit_log_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.audit_log_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: audit_log_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.audit_log_id_seq OWNED BY public.audit_log.id;


--
-- Name: bill; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.bill (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    restaurant_id uuid NOT NULL,
    session_id uuid NOT NULL,
    status character varying(20) DEFAULT 'OPEN'::character varying NOT NULL,
    subtotal_paise bigint DEFAULT 0 NOT NULL,
    tax_paise bigint DEFAULT 0 NOT NULL,
    service_charge_paise bigint DEFAULT 0 NOT NULL,
    discount_paise bigint DEFAULT 0 NOT NULL,
    advance_adjustment_paise bigint DEFAULT 0 NOT NULL,
    round_off_paise bigint DEFAULT 0 NOT NULL,
    total_paise bigint DEFAULT 0 NOT NULL,
    invoice_no character varying(30),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    paid_at timestamp with time zone,
    version bigint DEFAULT 0 NOT NULL,
    receipt_token character varying(64),
    CONSTRAINT bill_status_check CHECK (((status)::text = ANY ((ARRAY['OPEN'::character varying, 'PAYMENT_REQUESTED'::character varying, 'PAID'::character varying, 'VOID'::character varying, 'WRITTEN_OFF'::character varying])::text[])))
);


--
-- Name: bill_revision; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.bill_revision (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    restaurant_id uuid NOT NULL,
    bill_id uuid NOT NULL,
    opened_by uuid NOT NULL,
    reason character varying(300) NOT NULL,
    status character varying(30) DEFAULT 'OPEN'::character varying NOT NULL,
    original_total_paise bigint NOT NULL,
    original_received_paise bigint NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    closed_at timestamp with time zone,
    CONSTRAINT bill_revision_reason_check CHECK ((length(TRIM(BOTH FROM reason)) > 0)),
    CONSTRAINT bill_revision_status_check CHECK (((status)::text = ANY ((ARRAY['OPEN'::character varying, 'REVIEWED_NO_CHANGE'::character varying, 'ACCOUNTING_REVIEW_REQUIRED'::character varying])::text[])))
);


--
-- Name: bill_share; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.bill_share (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    restaurant_id uuid NOT NULL,
    bill_id uuid NOT NULL,
    payer_label character varying(60) NOT NULL,
    mode character varying(10) NOT NULL,
    amount_paise bigint NOT NULL,
    tax_paise bigint NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT bill_share_amount_paise_check CHECK ((amount_paise > 0)),
    CONSTRAINT bill_share_mode_check CHECK (((mode)::text = ANY ((ARRAY['ITEM'::character varying, 'AMOUNT'::character varying])::text[]))),
    CONSTRAINT bill_share_tax_paise_check CHECK ((tax_paise >= 0))
);


--
-- Name: bill_share_item; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.bill_share_item (
    restaurant_id uuid NOT NULL,
    bill_id uuid NOT NULL,
    share_id uuid NOT NULL,
    item_id uuid NOT NULL
);


--
-- Name: customer_order; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.customer_order (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    restaurant_id uuid NOT NULL,
    session_id uuid NOT NULL,
    batch_no integer NOT NULL,
    status character varying(12) DEFAULT 'PLACED'::character varying NOT NULL,
    placed_by character varying(10) NOT NULL,
    placed_by_user uuid,
    idempotency_key character varying(64) NOT NULL,
    placed_at timestamp with time zone DEFAULT now() NOT NULL,
    est_ready_at timestamp with time zone,
    cancellation_reason character varying(300),
    CONSTRAINT customer_order_batch_no_check CHECK ((batch_no > 0)),
    CONSTRAINT customer_order_placed_by_check CHECK (((placed_by)::text = ANY ((ARRAY['CUSTOMER'::character varying, 'WAITER'::character varying])::text[]))),
    CONSTRAINT customer_order_status_check CHECK (((status)::text = ANY ((ARRAY['PLACED'::character varying, 'ACCEPTED'::character varying, 'PREPARING'::character varying, 'READY'::character varying, 'SERVED'::character varying, 'CANCELLED'::character varying])::text[])))
);


--
-- Name: dev_gateway_order; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.dev_gateway_order (
    order_id character varying(80) NOT NULL,
    amount_paise bigint NOT NULL,
    state character varying(20) DEFAULT 'PENDING'::character varying NOT NULL
);


--
-- Name: dining_table; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.dining_table (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    restaurant_id uuid NOT NULL,
    number integer NOT NULL,
    capacity integer NOT NULL,
    section character varying(40),
    qr_token character varying(64) NOT NULL,
    out_of_service boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT dining_table_capacity_check CHECK (((capacity >= 1) AND (capacity <= 50)))
);


--
-- Name: gateway_capture; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.gateway_capture (
    provider character varying(20) NOT NULL,
    payment_reference character varying(80) NOT NULL,
    restaurant_id uuid NOT NULL,
    kind character varying(10) NOT NULL,
    record_id uuid NOT NULL,
    CONSTRAINT gateway_capture_kind_check CHECK (((kind)::text = ANY ((ARRAY['BILL'::character varying, 'DEPOSIT'::character varying])::text[])))
);


--
-- Name: gateway_event; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.gateway_event (
    id character varying(64) NOT NULL,
    provider character varying(20) NOT NULL,
    payment_id uuid,
    payload_hash character(64) NOT NULL,
    result character varying(40) DEFAULT 'RECEIVED'::character varying NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: invoice_archive; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.invoice_archive (
    receipt_token character varying(64) NOT NULL,
    restaurant_id uuid NOT NULL,
    bill_id uuid NOT NULL,
    invoice_no character varying(30) NOT NULL,
    document jsonb NOT NULL,
    payment_snapshot jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: invoice_counter; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.invoice_counter (
    restaurant_id uuid NOT NULL,
    fy character varying(9) NOT NULL,
    last_no bigint NOT NULL,
    CONSTRAINT invoice_counter_last_no_check CHECK ((last_no > 0))
);


--
-- Name: loyalty_account; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.loyalty_account (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    restaurant_id uuid NOT NULL,
    normalized_phone character varying(16) NOT NULL,
    ledger_revision bigint DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT loyalty_account_ledger_revision_check CHECK ((ledger_revision >= 0)),
    CONSTRAINT loyalty_account_normalized_phone_check CHECK (((normalized_phone)::text ~ '^\+[1-9][0-9]{7,14}$'::text))
);


--
-- Name: loyalty_transaction; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.loyalty_transaction (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    restaurant_id uuid NOT NULL,
    account_id uuid NOT NULL,
    transaction_type character varying(12) NOT NULL,
    points_delta bigint NOT NULL,
    idempotency_key character varying(100) NOT NULL,
    reason character varying(300) NOT NULL,
    order_id uuid,
    bill_id uuid,
    actor_id uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    source_transaction_id uuid,
    source_operation character varying(10),
    CONSTRAINT loyalty_transaction_check CHECK ((((transaction_type)::text <> 'EARN'::text) OR (points_delta > 0))),
    CONSTRAINT loyalty_transaction_check1 CHECK ((((transaction_type)::text <> 'REDEMPTION'::text) OR (points_delta < 0))),
    CONSTRAINT loyalty_transaction_check2 CHECK ((((transaction_type)::text <> 'ADJUSTMENT'::text) OR (actor_id IS NOT NULL))),
    CONSTRAINT loyalty_transaction_check3 CHECK ((((source_transaction_id IS NULL) AND (source_operation IS NULL)) OR ((source_transaction_id IS NOT NULL) AND (source_operation IS NOT NULL) AND ((transaction_type)::text = 'REVERSAL'::text) AND (points_delta < 0)))),
    CONSTRAINT loyalty_transaction_idempotency_key_check CHECK (((idempotency_key)::text ~ '^[A-Za-z0-9._:-]{1,100}$'::text)),
    CONSTRAINT loyalty_transaction_points_delta_check CHECK ((points_delta <> 0)),
    CONSTRAINT loyalty_transaction_reason_check CHECK ((length(btrim((reason)::text)) > 0)),
    CONSTRAINT loyalty_transaction_source_operation_check CHECK (((source_operation)::text = ANY ((ARRAY['EXPIRY'::character varying, 'CLAWBACK'::character varying])::text[]))),
    CONSTRAINT loyalty_transaction_transaction_type_check CHECK (((transaction_type)::text = ANY ((ARRAY['EARN'::character varying, 'REDEMPTION'::character varying, 'ADJUSTMENT'::character varying, 'REVERSAL'::character varying])::text[])))
);


--
-- Name: loyalty_account_balance; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.loyalty_account_balance AS
 SELECT a.id,
    a.restaurant_id,
    a.created_at,
    (COALESCE(sum(t.points_delta), (0)::numeric))::bigint AS points_balance
   FROM (public.loyalty_account a
     LEFT JOIN public.loyalty_transaction t ON (((t.restaurant_id = a.restaurant_id) AND (t.account_id = a.id))))
  GROUP BY a.id, a.restaurant_id, a.created_at;


--
-- Name: loyalty_bill_earning; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.loyalty_bill_earning (
    restaurant_id uuid NOT NULL,
    bill_id uuid NOT NULL,
    account_id uuid NOT NULL,
    transaction_id uuid NOT NULL,
    eligible_spend_paise bigint NOT NULL,
    earn_spend_paise bigint NOT NULL,
    earn_points bigint NOT NULL,
    expires_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT loyalty_bill_earning_earn_points_check CHECK ((earn_points > 0)),
    CONSTRAINT loyalty_bill_earning_earn_spend_paise_check CHECK ((earn_spend_paise > 0)),
    CONSTRAINT loyalty_bill_earning_eligible_spend_paise_check CHECK ((eligible_spend_paise > 0))
);


--
-- Name: loyalty_bill_redemption; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.loyalty_bill_redemption (
    restaurant_id uuid NOT NULL,
    bill_id uuid NOT NULL,
    account_id uuid NOT NULL,
    transaction_id uuid NOT NULL,
    idempotency_key character varying(100) NOT NULL,
    points bigint NOT NULL,
    value_paise bigint NOT NULL,
    quoted_version bigint NOT NULL,
    redeem_points bigint NOT NULL,
    redeem_value_paise bigint NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT loyalty_bill_redemption_idempotency_key_check CHECK (((idempotency_key)::text ~ '^[A-Za-z0-9._:-]{1,100}$'::text)),
    CONSTRAINT loyalty_bill_redemption_points_check CHECK ((points > 0)),
    CONSTRAINT loyalty_bill_redemption_redeem_points_check CHECK ((redeem_points > 0)),
    CONSTRAINT loyalty_bill_redemption_redeem_value_paise_check CHECK ((redeem_value_paise > 0)),
    CONSTRAINT loyalty_bill_redemption_value_paise_check CHECK ((value_paise > 0))
);


--
-- Name: loyalty_clawback; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.loyalty_clawback (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    restaurant_id uuid NOT NULL,
    account_id uuid NOT NULL,
    effect_id uuid NOT NULL,
    points bigint NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT loyalty_clawback_points_check CHECK ((points > 0))
);


--
-- Name: loyalty_clawback_recovery; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.loyalty_clawback_recovery (
    restaurant_id uuid NOT NULL,
    claim_id uuid NOT NULL,
    transaction_id uuid NOT NULL,
    points bigint NOT NULL,
    CONSTRAINT loyalty_clawback_recovery_points_check CHECK ((points > 0))
);


--
-- Name: loyalty_device_identity; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.loyalty_device_identity (
    id uuid NOT NULL,
    restaurant_id uuid NOT NULL,
    session_id uuid NOT NULL,
    account_id uuid,
    generation bigint DEFAULT 0 NOT NULL,
    consented_at timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
    linked_at timestamp with time zone,
    revoked_at timestamp with time zone,
    expires_at timestamp with time zone DEFAULT (clock_timestamp() + '12:00:00'::interval) NOT NULL,
    CONSTRAINT loyalty_device_identity_generation_check CHECK ((generation >= 0))
);


--
-- Name: loyalty_outstanding_clawback; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.loyalty_outstanding_clawback AS
SELECT
    NULL::uuid AS id,
    NULL::uuid AS restaurant_id,
    NULL::uuid AS account_id,
    NULL::uuid AS effect_id,
    NULL::timestamp with time zone AS created_at,
    NULL::bigint AS outstanding_points;


--
-- Name: loyalty_point_consumption; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.loyalty_point_consumption (
    restaurant_id uuid NOT NULL,
    debit_id uuid NOT NULL,
    credit_id uuid NOT NULL,
    points bigint NOT NULL,
    CONSTRAINT loyalty_point_consumption_points_check CHECK ((points > 0))
);


--
-- Name: loyalty_policy; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.loyalty_policy (
    restaurant_id uuid NOT NULL,
    enabled boolean DEFAULT false NOT NULL,
    earn_spend_paise bigint,
    earn_points bigint,
    redeem_points bigint,
    redeem_value_paise bigint,
    expiry_mode character varying(12) DEFAULT 'UNCONFIGURED'::character varying NOT NULL,
    expiry_days integer,
    CONSTRAINT loyalty_policy_check CHECK (((((expiry_mode)::text = 'DAYS'::text) AND (expiry_days IS NOT NULL)) OR (((expiry_mode)::text <> 'DAYS'::text) AND (expiry_days IS NULL)))),
    CONSTRAINT loyalty_policy_check1 CHECK (((NOT enabled) OR ((earn_spend_paise IS NOT NULL) AND (earn_points IS NOT NULL) AND (redeem_points IS NOT NULL) AND (redeem_value_paise IS NOT NULL) AND ((expiry_mode)::text <> 'UNCONFIGURED'::text)))),
    CONSTRAINT loyalty_policy_earn_points_check CHECK ((earn_points > 0)),
    CONSTRAINT loyalty_policy_earn_spend_paise_check CHECK ((earn_spend_paise > 0)),
    CONSTRAINT loyalty_policy_expiry_days_check CHECK ((expiry_days > 0)),
    CONSTRAINT loyalty_policy_expiry_mode_check CHECK (((expiry_mode)::text = ANY ((ARRAY['UNCONFIGURED'::character varying, 'NEVER'::character varying, 'DAYS'::character varying])::text[]))),
    CONSTRAINT loyalty_policy_redeem_points_check CHECK ((redeem_points > 0)),
    CONSTRAINT loyalty_policy_redeem_value_paise_check CHECK ((redeem_value_paise > 0))
);


--
-- Name: loyalty_redemption_restoration; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.loyalty_redemption_restoration (
    restaurant_id uuid NOT NULL,
    effect_id uuid NOT NULL,
    transaction_id uuid NOT NULL
);


--
-- Name: loyalty_refund_effect; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.loyalty_refund_effect (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    restaurant_id uuid NOT NULL,
    bill_id uuid NOT NULL,
    refund_id uuid,
    source_key character varying(100) NOT NULL,
    refunded_paise bigint NOT NULL,
    earned_reversed bigint NOT NULL,
    redeemed_restored bigint NOT NULL,
    earn_transaction_id uuid,
    redeem_transaction_id uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT loyalty_refund_effect_earned_reversed_check CHECK ((earned_reversed >= 0)),
    CONSTRAINT loyalty_refund_effect_redeemed_restored_check CHECK ((redeemed_restored >= 0)),
    CONSTRAINT loyalty_refund_effect_refunded_paise_check CHECK ((refunded_paise >= 0))
);


--
-- Name: loyalty_unspent_credit; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.loyalty_unspent_credit AS
SELECT
    NULL::uuid AS id,
    NULL::uuid AS restaurant_id,
    NULL::uuid AS account_id,
    NULL::timestamp with time zone AS created_at,
    NULL::character varying(12) AS transaction_type,
    NULL::bigint AS remaining_points;


--
-- Name: menu_category; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.menu_category (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    restaurant_id uuid NOT NULL,
    name character varying(80) NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    is_active boolean DEFAULT true NOT NULL
);


--
-- Name: menu_category_translation; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.menu_category_translation (
    restaurant_id uuid NOT NULL,
    category_id uuid NOT NULL,
    locale character varying(35) NOT NULL,
    name character varying(80) NOT NULL,
    CONSTRAINT menu_category_translation_name_check CHECK ((length(btrim((name)::text)) > 0))
);


--
-- Name: menu_item; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.menu_item (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    restaurant_id uuid NOT NULL,
    category_id uuid NOT NULL,
    name character varying(120) NOT NULL,
    description text,
    price_paise bigint NOT NULL,
    tax_rate_bp integer DEFAULT 500 NOT NULL,
    veg_type character varying(10) DEFAULT 'VEG'::character varying NOT NULL,
    spice_level smallint DEFAULT 0 NOT NULL,
    main_nutrient character varying(10) DEFAULT 'NONE'::character varying NOT NULL,
    allergens character varying(200),
    prep_minutes integer DEFAULT 10 NOT NULL,
    image_key character varying(300),
    is_available boolean DEFAULT true NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT menu_item_main_nutrient_check CHECK (((main_nutrient)::text = ANY ((ARRAY['PROTEIN'::character varying, 'CARBS'::character varying, 'BOTH'::character varying, 'NONE'::character varying])::text[]))),
    CONSTRAINT menu_item_prep_minutes_check CHECK (((prep_minutes >= 1) AND (prep_minutes <= 180))),
    CONSTRAINT menu_item_price_paise_check CHECK ((price_paise >= 0)),
    CONSTRAINT menu_item_spice_level_check CHECK (((spice_level >= 0) AND (spice_level <= 3))),
    CONSTRAINT menu_item_tax_rate_bp_check CHECK (((tax_rate_bp >= 0) AND (tax_rate_bp <= 4000))),
    CONSTRAINT menu_item_veg_type_check CHECK (((veg_type)::text = ANY ((ARRAY['VEG'::character varying, 'NON_VEG'::character varying, 'EGG'::character varying])::text[])))
);


--
-- Name: menu_item_translation; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.menu_item_translation (
    restaurant_id uuid NOT NULL,
    item_id uuid NOT NULL,
    locale character varying(35) NOT NULL,
    name character varying(120),
    description character varying(1000),
    allergens character varying(200),
    CONSTRAINT menu_item_translation_allergens_check CHECK ((length(btrim((allergens)::text)) > 0)),
    CONSTRAINT menu_item_translation_check CHECK (((name IS NOT NULL) OR (description IS NOT NULL) OR (allergens IS NOT NULL))),
    CONSTRAINT menu_item_translation_description_check CHECK ((length(btrim((description)::text)) > 0)),
    CONSTRAINT menu_item_translation_name_check CHECK ((length(btrim((name)::text)) > 0))
);


--
-- Name: menu_locale; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.menu_locale (
    restaurant_id uuid NOT NULL,
    locale character varying(35) NOT NULL,
    enabled boolean DEFAULT true NOT NULL
);


--
-- Name: menu_locale_policy; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.menu_locale_policy (
    restaurant_id uuid NOT NULL,
    default_locale character varying(35)
);


--
-- Name: order_item; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.order_item (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    order_id uuid NOT NULL,
    menu_item_id uuid NOT NULL,
    name_snapshot character varying(120) NOT NULL,
    unit_price_paise bigint NOT NULL,
    tax_rate_bp integer NOT NULL,
    qty integer NOT NULL,
    status character varying(12) DEFAULT 'PLACED'::character varying NOT NULL,
    notes character varying(200),
    restaurant_id uuid NOT NULL,
    prices_include_tax boolean DEFAULT false NOT NULL,
    cancellation_reason character varying(300),
    CONSTRAINT order_item_check CHECK (((unit_price_paise >= 0) AND ((tax_rate_bp >= 0) AND (tax_rate_bp <= 4000)))),
    CONSTRAINT order_item_qty_check CHECK (((qty >= 1) AND (qty <= 50))),
    CONSTRAINT order_item_status_check CHECK (((status)::text = ANY ((ARRAY['PLACED'::character varying, 'ACCEPTED'::character varying, 'PREPARING'::character varying, 'READY'::character varying, 'SERVED'::character varying, 'CANCELLED'::character varying])::text[])))
);


--
-- Name: partner_key; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.partner_key (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    restaurant_id uuid NOT NULL,
    label character varying(100) NOT NULL,
    secret_hash character(64) NOT NULL,
    prefix character varying(40) NOT NULL,
    scopes character varying(80)[] NOT NULL,
    status character varying(10) DEFAULT 'ACTIVE'::character varying NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    last_used_at timestamp with time zone,
    revoked_at timestamp with time zone,
    CONSTRAINT partner_key_check CHECK (((((status)::text = 'ACTIVE'::text) AND (revoked_at IS NULL)) OR (((status)::text = 'REVOKED'::text) AND (revoked_at IS NOT NULL)))),
    CONSTRAINT partner_key_status_check CHECK (((status)::text = ANY ((ARRAY['ACTIVE'::character varying, 'REVOKED'::character varying])::text[])))
);


--
-- Name: password_token; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.password_token (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    token_hash character(64) NOT NULL,
    purpose character varying(10) NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    used_at timestamp with time zone,
    restaurant_id uuid NOT NULL,
    CONSTRAINT password_token_purpose_check CHECK (((purpose)::text = ANY ((ARRAY['INVITE'::character varying, 'RESET'::character varying])::text[])))
);


--
-- Name: payment; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payment (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    bill_id uuid NOT NULL,
    method character varying(10) NOT NULL,
    amount_paise bigint NOT NULL,
    status character varying(10) DEFAULT 'CREATED'::character varying NOT NULL,
    gateway_order_id character varying(80),
    gateway_payment_id character varying(80),
    recorded_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    paid_at timestamp with time zone,
    restaurant_id uuid NOT NULL,
    reference character varying(120),
    idempotency_key character varying(64),
    currency character(3) DEFAULT 'INR'::bpchar NOT NULL,
    provider character varying(20),
    review_reason character varying(120),
    share_id uuid,
    captured_unallocated boolean DEFAULT false NOT NULL,
    provider_received_paise bigint,
    provider_received_currency character varying(3),
    CONSTRAINT payment_amount_paise_check CHECK ((amount_paise > 0)),
    CONSTRAINT payment_method_check CHECK (((method)::text = ANY ((ARRAY['ONLINE'::character varying, 'CASH'::character varying, 'CARD'::character varying, 'UPI_QR'::character varying])::text[]))),
    CONSTRAINT payment_status_check CHECK (((status)::text = ANY ((ARRAY['CREATED'::character varying, 'PENDING'::character varying, 'SUCCEEDED'::character varying, 'FAILED'::character varying, 'REFUNDED'::character varying])::text[])))
);


--
-- Name: payment_refund; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payment_refund (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    restaurant_id uuid NOT NULL,
    payment_id uuid NOT NULL,
    amount_paise bigint NOT NULL,
    reason character varying(300) NOT NULL,
    idempotency_key character varying(64) NOT NULL,
    provider_ref character varying(100),
    status character varying(20) DEFAULT 'PENDING'::character varying NOT NULL,
    requested_by uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    attempted_at timestamp with time zone,
    CONSTRAINT payment_refund_amount_paise_check CHECK ((amount_paise > 0)),
    CONSTRAINT payment_refund_status_check CHECK (((status)::text = ANY ((ARRAY['PENDING'::character varying, 'SENDING'::character varying, 'UNKNOWN'::character varying, 'SUCCEEDED'::character varying, 'FAILED'::character varying])::text[])))
);


--
-- Name: push_subscription; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.push_subscription (
    endpoint_hash character(64) NOT NULL,
    restaurant_id uuid NOT NULL,
    user_id uuid NOT NULL,
    endpoint character varying(2048) NOT NULL,
    p256dh character varying(180) NOT NULL,
    auth character varying(80) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: refresh_token; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.refresh_token (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    family_id uuid NOT NULL,
    token_hash character(64) NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    used_at timestamp with time zone,
    revoked boolean DEFAULT false NOT NULL,
    restaurant_id uuid NOT NULL
);


--
-- Name: registration_proof; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.registration_proof (
    id uuid NOT NULL,
    restaurant_id uuid NOT NULL,
    token_hash character(64) NOT NULL,
    phone character varying(20) NOT NULL,
    invitation_hash character(64) NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    used_at timestamp with time zone
);


--
-- Name: reservation; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.reservation (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    restaurant_id uuid NOT NULL,
    partner_key_id uuid NOT NULL,
    table_id uuid NOT NULL,
    guest_name character varying(120) NOT NULL,
    guest_phone character varying(20) NOT NULL,
    party_size integer NOT NULL,
    during tstzrange NOT NULL,
    status character varying(12) DEFAULT 'HELD'::character varying NOT NULL,
    deposit_paise bigint DEFAULT 0 NOT NULL,
    hold_expires_at timestamp with time zone NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    cancelled_at timestamp with time zone,
    cancellation_reason character varying(300),
    refund_eligible boolean DEFAULT false NOT NULL,
    deposit_resolution character varying(30) DEFAULT 'NONE'::character varying NOT NULL,
    CONSTRAINT reservation_deposit_paise_check CHECK ((deposit_paise >= 0)),
    CONSTRAINT reservation_during_check CHECK (((NOT isempty(during)) AND (NOT lower_inf(during)) AND (NOT upper_inf(during)) AND isfinite(lower(during)) AND isfinite(upper(during)) AND lower_inc(during) AND (NOT upper_inc(during)) AND (lower(during) < upper(during)))),
    CONSTRAINT reservation_party_size_check CHECK ((party_size > 0)),
    CONSTRAINT reservation_status_check CHECK (((status)::text = ANY ((ARRAY['HELD'::character varying, 'CONFIRMED'::character varying, 'ARRIVED'::character varying, 'COMPLETED'::character varying, 'CANCELLED'::character varying, 'NO_SHOW'::character varying, 'EXPIRED'::character varying])::text[])))
);


--
-- Name: reservation_deposit_application; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.reservation_deposit_application (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    restaurant_id uuid NOT NULL,
    payment_id uuid NOT NULL,
    bill_id uuid NOT NULL,
    amount_paise bigint NOT NULL,
    excess_paise bigint NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT reservation_deposit_application_amount_paise_check CHECK ((amount_paise >= 0)),
    CONSTRAINT reservation_deposit_application_excess_paise_check CHECK ((excess_paise >= 0))
);


--
-- Name: reservation_deposit_event; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.reservation_deposit_event (
    provider character varying(20) NOT NULL,
    event_id character(64) NOT NULL,
    restaurant_id uuid NOT NULL,
    payment_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: reservation_deposit_payment; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.reservation_deposit_payment (
    id uuid NOT NULL,
    restaurant_id uuid NOT NULL,
    reservation_id uuid NOT NULL,
    partner_key_id uuid NOT NULL,
    idempotency_key character varying(100) NOT NULL,
    amount_paise bigint NOT NULL,
    currency character(3) DEFAULT 'INR'::bpchar NOT NULL,
    status character varying(12) NOT NULL,
    provider character varying(20),
    gateway_order_id character varying(100),
    public_key character varying(120),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    gateway_payment_id character varying(80),
    paid_at timestamp with time zone,
    review_reason character varying(80),
    CONSTRAINT reservation_deposit_payment_amount_paise_check CHECK ((amount_paise > 0)),
    CONSTRAINT reservation_deposit_payment_check CHECK ((((status)::text <> ALL ((ARRAY['PENDING'::character varying, 'SUCCEEDED'::character varying])::text[])) OR ((provider IS NOT NULL) AND (gateway_order_id IS NOT NULL) AND (public_key IS NOT NULL)))),
    CONSTRAINT reservation_deposit_payment_currency_check CHECK ((currency = 'INR'::bpchar)),
    CONSTRAINT reservation_deposit_payment_status_check CHECK (((status)::text = ANY ((ARRAY['INITIATING'::character varying, 'PENDING'::character varying, 'UNKNOWN'::character varying, 'SUCCEEDED'::character varying])::text[])))
);


--
-- Name: reservation_deposit_refund; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.reservation_deposit_refund (
    id uuid NOT NULL,
    restaurant_id uuid NOT NULL,
    payment_id uuid NOT NULL,
    amount_paise bigint NOT NULL,
    idempotency_key character varying(100) NOT NULL,
    status character varying(12) DEFAULT 'READY'::character varying NOT NULL,
    provider_ref character varying(100),
    attempted_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT reservation_deposit_refund_amount_paise_check CHECK ((amount_paise > 0)),
    CONSTRAINT reservation_deposit_refund_status_check CHECK (((status)::text = ANY ((ARRAY['READY'::character varying, 'SENDING'::character varying, 'PENDING'::character varying, 'SUCCEEDED'::character varying, 'FAILED'::character varying, 'UNKNOWN'::character varying])::text[])))
);


--
-- Name: reservation_refund_request; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.reservation_refund_request (
    restaurant_id uuid NOT NULL,
    idempotency_key character varying(100) NOT NULL,
    refund_id uuid NOT NULL
);


--
-- Name: restaurant; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.restaurant (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(150) NOT NULL,
    gstin character varying(15),
    address text,
    timezone character varying(50) DEFAULT 'Asia/Kolkata'::character varying NOT NULL,
    service_charge_bp integer DEFAULT 0 NOT NULL,
    browsing_idle_minutes integer DEFAULT 10 NOT NULL,
    prices_include_tax boolean DEFAULT false NOT NULL,
    waiter_invite_code character varying(32),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    waiter_invite_hash character(64),
    menu_version bigint DEFAULT 0 NOT NULL,
    reservation_deposit_paise bigint DEFAULT 0 NOT NULL,
    reservation_cancel_cutoff_minutes integer,
    reservation_arrival_early_minutes integer,
    reservation_no_show_grace_minutes integer DEFAULT 15 NOT NULL,
    reservation_no_show_refund character varying(10) DEFAULT 'REVIEW'::character varying NOT NULL,
    reservation_excess_policy character varying(10) DEFAULT 'REVIEW'::character varying NOT NULL,
    CONSTRAINT restaurant_browsing_idle_minutes_check CHECK ((browsing_idle_minutes > 0)),
    CONSTRAINT restaurant_reservation_arrival_early_minutes_check CHECK (((reservation_arrival_early_minutes >= 0) AND (reservation_arrival_early_minutes <= 1440))),
    CONSTRAINT restaurant_reservation_cancel_cutoff_minutes_check CHECK (((reservation_cancel_cutoff_minutes >= 0) AND (reservation_cancel_cutoff_minutes <= 525600))),
    CONSTRAINT restaurant_reservation_deposit_paise_check CHECK ((reservation_deposit_paise >= 0)),
    CONSTRAINT restaurant_reservation_excess_policy_check CHECK (((reservation_excess_policy)::text = ANY ((ARRAY['REVIEW'::character varying, 'REFUND'::character varying])::text[]))),
    CONSTRAINT restaurant_reservation_no_show_grace_minutes_check CHECK (((reservation_no_show_grace_minutes >= 1) AND (reservation_no_show_grace_minutes <= 1440))),
    CONSTRAINT restaurant_reservation_no_show_refund_check CHECK (((reservation_no_show_refund)::text = ANY ((ARRAY['REVIEW'::character varying, 'FULL'::character varying])::text[]))),
    CONSTRAINT restaurant_service_charge_bp_check CHECK (((service_charge_bp >= 0) AND (service_charge_bp <= 3000)))
);


--
-- Name: revision_entry; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.revision_entry (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    restaurant_id uuid NOT NULL,
    revision_id uuid NOT NULL,
    proposed_delta_paise bigint NOT NULL,
    reason character varying(300) NOT NULL,
    actor_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT revision_entry_reason_check CHECK ((length(TRIM(BOTH FROM reason)) > 0))
);


--
-- Name: schema_marker; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.schema_marker (
    version integer NOT NULL,
    installed_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: service_request; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.service_request (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    restaurant_id uuid NOT NULL,
    session_id uuid NOT NULL,
    type character varying(12) NOT NULL,
    status character varying(14) DEFAULT 'OPEN'::character varying NOT NULL,
    assigned_to uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    acknowledged_at timestamp with time zone,
    resolved_at timestamp with time zone,
    message character varying(200),
    last_assigned_at timestamp with time zone,
    CONSTRAINT service_request_status_check CHECK (((status)::text = ANY ((ARRAY['OPEN'::character varying, 'ACKNOWLEDGED'::character varying, 'RESOLVED'::character varying, 'ESCALATED'::character varying])::text[]))),
    CONSTRAINT service_request_type_check CHECK (((type)::text = ANY ((ARRAY['CALL_WAITER'::character varying, 'BILL'::character varying])::text[])))
);


--
-- Name: session_loyalty_nomination; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.session_loyalty_nomination (
    restaurant_id uuid NOT NULL,
    session_id uuid NOT NULL,
    device_id uuid NOT NULL,
    account_id uuid NOT NULL,
    nominated_at timestamp with time zone DEFAULT clock_timestamp() NOT NULL
);


--
-- Name: staff_registration; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.staff_registration (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    document_key character varying(300) NOT NULL,
    document_type character varying(60),
    status character varying(20) DEFAULT 'PENDING'::character varying NOT NULL,
    reviewed_by uuid,
    reviewed_at timestamp with time zone,
    reject_reason character varying(300),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    restaurant_id uuid NOT NULL,
    CONSTRAINT staff_registration_status_check CHECK (((status)::text = ANY ((ARRAY['PENDING'::character varying, 'APPROVED'::character varying, 'REJECTED'::character varying])::text[])))
);


--
-- Name: staff_shift; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.staff_shift (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    restaurant_id uuid NOT NULL,
    waiter_id uuid NOT NULL,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    ended_at timestamp with time zone,
    started_by uuid NOT NULL,
    ended_by uuid,
    CONSTRAINT staff_shift_check CHECK (((ended_at IS NULL) OR (ended_at >= started_at)))
);


--
-- Name: table_session; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.table_session (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    restaurant_id uuid NOT NULL,
    table_id uuid NOT NULL,
    status character varying(20) NOT NULL,
    source character varying(10) NOT NULL,
    party_size integer,
    join_code character varying(8),
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    occupied_at timestamp with time zone,
    last_activity_at timestamp with time zone DEFAULT now() NOT NULL,
    closed_at timestamp with time zone,
    closed_reason character varying(30),
    version bigint DEFAULT 0 NOT NULL,
    cart_version bigint DEFAULT 0 NOT NULL,
    reservation_id uuid,
    CONSTRAINT table_session_source_check CHECK (((source)::text = ANY ((ARRAY['QR'::character varying, 'WAITER'::character varying])::text[]))),
    CONSTRAINT table_session_status_check CHECK (((status)::text = ANY ((ARRAY['RESERVED'::character varying, 'BROWSING'::character varying, 'OCCUPIED'::character varying, 'PAYMENT_PENDING'::character varying, 'NEEDS_CLEANING'::character varying, 'CLOSED'::character varying])::text[])))
);


--
-- Name: tenant_onboarding; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tenant_onboarding (
    restaurant_id uuid NOT NULL,
    owner_id uuid NOT NULL,
    request_key character(64) NOT NULL,
    request_fingerprint character(64) NOT NULL,
    password_token_id uuid NOT NULL,
    encrypted_invitation character varying(400),
    delivery_status character varying(10) DEFAULT 'PENDING'::character varying NOT NULL,
    attempted_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT tenant_onboarding_delivery_status_check CHECK (((delivery_status)::text = ANY ((ARRAY['PENDING'::character varying, 'SENDING'::character varying, 'SENT'::character varying])::text[])))
);


--
-- Name: waiter_assignment; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.waiter_assignment (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    restaurant_id uuid NOT NULL,
    waiter_id uuid NOT NULL,
    table_id uuid NOT NULL,
    valid_from timestamp with time zone DEFAULT now() NOT NULL,
    valid_to timestamp with time zone
);


--
-- Name: audit_log id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_log ALTER COLUMN id SET DEFAULT nextval('public.audit_log_id_seq'::regclass);


--
-- Name: app_user app_user_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.app_user
    ADD CONSTRAINT app_user_pkey PRIMARY KEY (id);


--
-- Name: audit_log audit_log_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_log
    ADD CONSTRAINT audit_log_pkey PRIMARY KEY (id);


--
-- Name: bill bill_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bill
    ADD CONSTRAINT bill_pkey PRIMARY KEY (id);


--
-- Name: bill bill_receipt_token_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bill
    ADD CONSTRAINT bill_receipt_token_key UNIQUE (receipt_token);


--
-- Name: bill_revision bill_revision_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bill_revision
    ADD CONSTRAINT bill_revision_pkey PRIMARY KEY (id);


--
-- Name: bill_revision bill_revision_restaurant_id_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bill_revision
    ADD CONSTRAINT bill_revision_restaurant_id_id_key UNIQUE (restaurant_id, id);


--
-- Name: bill bill_session_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bill
    ADD CONSTRAINT bill_session_id_key UNIQUE (session_id);


--
-- Name: bill_share bill_share_bill_id_payer_label_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bill_share
    ADD CONSTRAINT bill_share_bill_id_payer_label_key UNIQUE (bill_id, payer_label);


--
-- Name: bill_share_item bill_share_item_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bill_share_item
    ADD CONSTRAINT bill_share_item_pkey PRIMARY KEY (bill_id, item_id);


--
-- Name: bill_share bill_share_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bill_share
    ADD CONSTRAINT bill_share_pkey PRIMARY KEY (id);


--
-- Name: bill_share bill_share_restaurant_id_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bill_share
    ADD CONSTRAINT bill_share_restaurant_id_id_key UNIQUE (restaurant_id, id);


--
-- Name: customer_order customer_order_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_order
    ADD CONSTRAINT customer_order_pkey PRIMARY KEY (id);


--
-- Name: customer_order customer_order_session_id_batch_no_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_order
    ADD CONSTRAINT customer_order_session_id_batch_no_key UNIQUE (session_id, batch_no);


--
-- Name: customer_order customer_order_session_id_idempotency_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_order
    ADD CONSTRAINT customer_order_session_id_idempotency_key_key UNIQUE (session_id, idempotency_key);


--
-- Name: dev_gateway_order dev_gateway_order_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.dev_gateway_order
    ADD CONSTRAINT dev_gateway_order_pkey PRIMARY KEY (order_id);


--
-- Name: dining_table dining_table_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.dining_table
    ADD CONSTRAINT dining_table_pkey PRIMARY KEY (id);


--
-- Name: dining_table dining_table_qr_token_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.dining_table
    ADD CONSTRAINT dining_table_qr_token_key UNIQUE (qr_token);


--
-- Name: dining_table dining_table_restaurant_id_number_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.dining_table
    ADD CONSTRAINT dining_table_restaurant_id_number_key UNIQUE (restaurant_id, number);


--
-- Name: gateway_capture gateway_capture_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gateway_capture
    ADD CONSTRAINT gateway_capture_pkey PRIMARY KEY (provider, payment_reference);


--
-- Name: gateway_event gateway_event_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gateway_event
    ADD CONSTRAINT gateway_event_pkey PRIMARY KEY (id);


--
-- Name: invoice_archive invoice_archive_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoice_archive
    ADD CONSTRAINT invoice_archive_pkey PRIMARY KEY (receipt_token);


--
-- Name: invoice_counter invoice_counter_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoice_counter
    ADD CONSTRAINT invoice_counter_pkey PRIMARY KEY (restaurant_id, fy);


--
-- Name: loyalty_account loyalty_account_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_account
    ADD CONSTRAINT loyalty_account_pkey PRIMARY KEY (id);


--
-- Name: loyalty_account loyalty_account_restaurant_id_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_account
    ADD CONSTRAINT loyalty_account_restaurant_id_id_key UNIQUE (restaurant_id, id);


--
-- Name: loyalty_account loyalty_account_restaurant_id_normalized_phone_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_account
    ADD CONSTRAINT loyalty_account_restaurant_id_normalized_phone_key UNIQUE (restaurant_id, normalized_phone);


--
-- Name: loyalty_bill_earning loyalty_bill_earning_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_bill_earning
    ADD CONSTRAINT loyalty_bill_earning_pkey PRIMARY KEY (restaurant_id, bill_id);


--
-- Name: loyalty_bill_earning loyalty_bill_earning_restaurant_id_transaction_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_bill_earning
    ADD CONSTRAINT loyalty_bill_earning_restaurant_id_transaction_id_key UNIQUE (restaurant_id, transaction_id);


--
-- Name: loyalty_bill_redemption loyalty_bill_redemption_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_bill_redemption
    ADD CONSTRAINT loyalty_bill_redemption_pkey PRIMARY KEY (restaurant_id, bill_id);


--
-- Name: loyalty_bill_redemption loyalty_bill_redemption_restaurant_id_idempotency_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_bill_redemption
    ADD CONSTRAINT loyalty_bill_redemption_restaurant_id_idempotency_key_key UNIQUE (restaurant_id, idempotency_key);


--
-- Name: loyalty_clawback loyalty_clawback_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_clawback
    ADD CONSTRAINT loyalty_clawback_pkey PRIMARY KEY (id);


--
-- Name: loyalty_clawback_recovery loyalty_clawback_recovery_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_clawback_recovery
    ADD CONSTRAINT loyalty_clawback_recovery_pkey PRIMARY KEY (restaurant_id, transaction_id);


--
-- Name: loyalty_clawback loyalty_clawback_restaurant_id_effect_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_clawback
    ADD CONSTRAINT loyalty_clawback_restaurant_id_effect_id_key UNIQUE (restaurant_id, effect_id);


--
-- Name: loyalty_clawback loyalty_clawback_restaurant_id_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_clawback
    ADD CONSTRAINT loyalty_clawback_restaurant_id_id_key UNIQUE (restaurant_id, id);


--
-- Name: loyalty_device_identity loyalty_device_identity_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_device_identity
    ADD CONSTRAINT loyalty_device_identity_pkey PRIMARY KEY (id);


--
-- Name: loyalty_device_identity loyalty_device_identity_restaurant_id_session_id_id_account_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_device_identity
    ADD CONSTRAINT loyalty_device_identity_restaurant_id_session_id_id_account_key UNIQUE (restaurant_id, session_id, id, account_id);


--
-- Name: loyalty_device_identity loyalty_device_identity_restaurant_id_session_id_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_device_identity
    ADD CONSTRAINT loyalty_device_identity_restaurant_id_session_id_id_key UNIQUE (restaurant_id, session_id, id);


--
-- Name: loyalty_point_consumption loyalty_point_consumption_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_point_consumption
    ADD CONSTRAINT loyalty_point_consumption_pkey PRIMARY KEY (restaurant_id, debit_id, credit_id);


--
-- Name: loyalty_policy loyalty_policy_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_policy
    ADD CONSTRAINT loyalty_policy_pkey PRIMARY KEY (restaurant_id);


--
-- Name: loyalty_redemption_restoration loyalty_redemption_restoration_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_redemption_restoration
    ADD CONSTRAINT loyalty_redemption_restoration_pkey PRIMARY KEY (restaurant_id, effect_id);


--
-- Name: loyalty_refund_effect loyalty_refund_effect_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_refund_effect
    ADD CONSTRAINT loyalty_refund_effect_pkey PRIMARY KEY (id);


--
-- Name: loyalty_refund_effect loyalty_refund_effect_restaurant_id_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_refund_effect
    ADD CONSTRAINT loyalty_refund_effect_restaurant_id_id_key UNIQUE (restaurant_id, id);


--
-- Name: loyalty_refund_effect loyalty_refund_effect_restaurant_id_source_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_refund_effect
    ADD CONSTRAINT loyalty_refund_effect_restaurant_id_source_key_key UNIQUE (restaurant_id, source_key);


--
-- Name: loyalty_transaction loyalty_transaction_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_transaction
    ADD CONSTRAINT loyalty_transaction_pkey PRIMARY KEY (id);


--
-- Name: loyalty_transaction loyalty_transaction_restaurant_id_idempotency_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_transaction
    ADD CONSTRAINT loyalty_transaction_restaurant_id_idempotency_key_key UNIQUE (restaurant_id, idempotency_key);


--
-- Name: menu_category menu_category_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.menu_category
    ADD CONSTRAINT menu_category_pkey PRIMARY KEY (id);


--
-- Name: menu_category_translation menu_category_translation_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.menu_category_translation
    ADD CONSTRAINT menu_category_translation_pkey PRIMARY KEY (restaurant_id, category_id, locale);


--
-- Name: menu_item menu_item_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.menu_item
    ADD CONSTRAINT menu_item_pkey PRIMARY KEY (id);


--
-- Name: menu_item_translation menu_item_translation_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.menu_item_translation
    ADD CONSTRAINT menu_item_translation_pkey PRIMARY KEY (restaurant_id, item_id, locale);


--
-- Name: menu_locale menu_locale_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.menu_locale
    ADD CONSTRAINT menu_locale_pkey PRIMARY KEY (restaurant_id, locale);


--
-- Name: menu_locale_policy menu_locale_policy_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.menu_locale_policy
    ADD CONSTRAINT menu_locale_policy_pkey PRIMARY KEY (restaurant_id);


--
-- Name: order_item order_item_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.order_item
    ADD CONSTRAINT order_item_pkey PRIMARY KEY (id);


--
-- Name: partner_key partner_key_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_key
    ADD CONSTRAINT partner_key_pkey PRIMARY KEY (id);


--
-- Name: partner_key partner_key_prefix_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_key
    ADD CONSTRAINT partner_key_prefix_key UNIQUE (prefix);


--
-- Name: partner_key partner_key_restaurant_id_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_key
    ADD CONSTRAINT partner_key_restaurant_id_id_key UNIQUE (restaurant_id, id);


--
-- Name: password_token password_token_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.password_token
    ADD CONSTRAINT password_token_pkey PRIMARY KEY (id);


--
-- Name: password_token password_token_token_hash_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.password_token
    ADD CONSTRAINT password_token_token_hash_key UNIQUE (token_hash);


--
-- Name: payment payment_gateway_payment_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment
    ADD CONSTRAINT payment_gateway_payment_id_key UNIQUE (gateway_payment_id);


--
-- Name: payment payment_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment
    ADD CONSTRAINT payment_pkey PRIMARY KEY (id);


--
-- Name: payment_refund payment_refund_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_refund
    ADD CONSTRAINT payment_refund_pkey PRIMARY KEY (id);


--
-- Name: payment_refund payment_refund_restaurant_id_idempotency_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_refund
    ADD CONSTRAINT payment_refund_restaurant_id_idempotency_key_key UNIQUE (restaurant_id, idempotency_key);


--
-- Name: push_subscription push_subscription_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.push_subscription
    ADD CONSTRAINT push_subscription_pkey PRIMARY KEY (endpoint_hash);


--
-- Name: refresh_token refresh_token_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refresh_token
    ADD CONSTRAINT refresh_token_pkey PRIMARY KEY (id);


--
-- Name: refresh_token refresh_token_token_hash_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refresh_token
    ADD CONSTRAINT refresh_token_token_hash_key UNIQUE (token_hash);


--
-- Name: registration_proof registration_proof_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.registration_proof
    ADD CONSTRAINT registration_proof_pkey PRIMARY KEY (id);


--
-- Name: registration_proof registration_proof_token_hash_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.registration_proof
    ADD CONSTRAINT registration_proof_token_hash_key UNIQUE (token_hash);


--
-- Name: reservation reservation_active_overlap; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reservation
    ADD CONSTRAINT reservation_active_overlap EXCLUDE USING gist (restaurant_id WITH =, table_id WITH =, during WITH &&) WHERE (((status)::text = ANY ((ARRAY['HELD'::character varying, 'CONFIRMED'::character varying, 'ARRIVED'::character varying])::text[])));


--
-- Name: reservation_deposit_application reservation_deposit_application_bill_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reservation_deposit_application
    ADD CONSTRAINT reservation_deposit_application_bill_id_key UNIQUE (bill_id);


--
-- Name: reservation_deposit_application reservation_deposit_application_payment_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reservation_deposit_application
    ADD CONSTRAINT reservation_deposit_application_payment_id_key UNIQUE (payment_id);


--
-- Name: reservation_deposit_application reservation_deposit_application_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reservation_deposit_application
    ADD CONSTRAINT reservation_deposit_application_pkey PRIMARY KEY (id);


--
-- Name: reservation_deposit_event reservation_deposit_event_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reservation_deposit_event
    ADD CONSTRAINT reservation_deposit_event_pkey PRIMARY KEY (provider, event_id);


--
-- Name: reservation_deposit_payment reservation_deposit_payment_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reservation_deposit_payment
    ADD CONSTRAINT reservation_deposit_payment_pkey PRIMARY KEY (id);


--
-- Name: reservation_deposit_payment reservation_deposit_payment_provider_gateway_order_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reservation_deposit_payment
    ADD CONSTRAINT reservation_deposit_payment_provider_gateway_order_id_key UNIQUE (provider, gateway_order_id);


--
-- Name: reservation_deposit_payment reservation_deposit_payment_restaurant_id_idempotency_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reservation_deposit_payment
    ADD CONSTRAINT reservation_deposit_payment_restaurant_id_idempotency_key_key UNIQUE (restaurant_id, idempotency_key);


--
-- Name: reservation_deposit_payment reservation_deposit_payment_restaurant_id_reservation_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reservation_deposit_payment
    ADD CONSTRAINT reservation_deposit_payment_restaurant_id_reservation_id_key UNIQUE (restaurant_id, reservation_id);


--
-- Name: reservation_deposit_refund reservation_deposit_refund_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reservation_deposit_refund
    ADD CONSTRAINT reservation_deposit_refund_pkey PRIMARY KEY (id);


--
-- Name: reservation_deposit_refund reservation_deposit_refund_provider_ref_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reservation_deposit_refund
    ADD CONSTRAINT reservation_deposit_refund_provider_ref_key UNIQUE (provider_ref);


--
-- Name: reservation_deposit_refund reservation_deposit_refund_restaurant_id_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reservation_deposit_refund
    ADD CONSTRAINT reservation_deposit_refund_restaurant_id_id_key UNIQUE (restaurant_id, id);


--
-- Name: reservation_deposit_refund reservation_deposit_refund_restaurant_id_idempotency_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reservation_deposit_refund
    ADD CONSTRAINT reservation_deposit_refund_restaurant_id_idempotency_key_key UNIQUE (restaurant_id, idempotency_key);


--
-- Name: reservation_deposit_refund reservation_deposit_refund_restaurant_id_payment_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reservation_deposit_refund
    ADD CONSTRAINT reservation_deposit_refund_restaurant_id_payment_id_key UNIQUE (restaurant_id, payment_id);


--
-- Name: reservation reservation_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reservation
    ADD CONSTRAINT reservation_pkey PRIMARY KEY (id);


--
-- Name: reservation_refund_request reservation_refund_request_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reservation_refund_request
    ADD CONSTRAINT reservation_refund_request_pkey PRIMARY KEY (restaurant_id, idempotency_key);


--
-- Name: reservation reservation_restaurant_id_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reservation
    ADD CONSTRAINT reservation_restaurant_id_id_key UNIQUE (restaurant_id, id);


--
-- Name: restaurant restaurant_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.restaurant
    ADD CONSTRAINT restaurant_pkey PRIMARY KEY (id);


--
-- Name: restaurant restaurant_waiter_invite_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.restaurant
    ADD CONSTRAINT restaurant_waiter_invite_code_key UNIQUE (waiter_invite_code);


--
-- Name: restaurant restaurant_waiter_invite_hash_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.restaurant
    ADD CONSTRAINT restaurant_waiter_invite_hash_key UNIQUE (waiter_invite_hash);


--
-- Name: revision_entry revision_entry_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.revision_entry
    ADD CONSTRAINT revision_entry_pkey PRIMARY KEY (id);


--
-- Name: schema_marker schema_marker_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.schema_marker
    ADD CONSTRAINT schema_marker_pkey PRIMARY KEY (version);


--
-- Name: service_request service_request_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.service_request
    ADD CONSTRAINT service_request_pkey PRIMARY KEY (id);


--
-- Name: session_loyalty_nomination session_loyalty_nomination_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.session_loyalty_nomination
    ADD CONSTRAINT session_loyalty_nomination_pkey PRIMARY KEY (restaurant_id, session_id);


--
-- Name: staff_registration staff_registration_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.staff_registration
    ADD CONSTRAINT staff_registration_pkey PRIMARY KEY (id);


--
-- Name: staff_registration staff_registration_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.staff_registration
    ADD CONSTRAINT staff_registration_user_id_key UNIQUE (user_id);


--
-- Name: staff_shift staff_shift_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.staff_shift
    ADD CONSTRAINT staff_shift_pkey PRIMARY KEY (id);


--
-- Name: table_session table_session_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.table_session
    ADD CONSTRAINT table_session_pkey PRIMARY KEY (id);


--
-- Name: tenant_onboarding tenant_onboarding_password_token_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tenant_onboarding
    ADD CONSTRAINT tenant_onboarding_password_token_id_key UNIQUE (password_token_id);


--
-- Name: tenant_onboarding tenant_onboarding_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tenant_onboarding
    ADD CONSTRAINT tenant_onboarding_pkey PRIMARY KEY (restaurant_id);


--
-- Name: tenant_onboarding tenant_onboarding_request_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tenant_onboarding
    ADD CONSTRAINT tenant_onboarding_request_key_key UNIQUE (request_key);


--
-- Name: app_user uq_app_user_tenant; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.app_user
    ADD CONSTRAINT uq_app_user_tenant UNIQUE (restaurant_id, id);


--
-- Name: bill uq_bill_tenant; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bill
    ADD CONSTRAINT uq_bill_tenant UNIQUE (restaurant_id, id);


--
-- Name: customer_order uq_customer_order_tenant; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_order
    ADD CONSTRAINT uq_customer_order_tenant UNIQUE (restaurant_id, id);


--
-- Name: reservation_deposit_payment uq_deposit_tenant; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reservation_deposit_payment
    ADD CONSTRAINT uq_deposit_tenant UNIQUE (restaurant_id, id);


--
-- Name: dining_table uq_dining_table_tenant; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.dining_table
    ADD CONSTRAINT uq_dining_table_tenant UNIQUE (restaurant_id, id);


--
-- Name: loyalty_transaction uq_loyalty_transaction_tenant; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_transaction
    ADD CONSTRAINT uq_loyalty_transaction_tenant UNIQUE (restaurant_id, id);


--
-- Name: menu_category uq_menu_category_tenant; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.menu_category
    ADD CONSTRAINT uq_menu_category_tenant UNIQUE (restaurant_id, id);


--
-- Name: menu_item uq_menu_item_tenant; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.menu_item
    ADD CONSTRAINT uq_menu_item_tenant UNIQUE (restaurant_id, id);


--
-- Name: order_item uq_order_item_tenant; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.order_item
    ADD CONSTRAINT uq_order_item_tenant UNIQUE (restaurant_id, id);


--
-- Name: password_token uq_password_token_tenant; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.password_token
    ADD CONSTRAINT uq_password_token_tenant UNIQUE (restaurant_id, id);


--
-- Name: payment_refund uq_payment_refund_tenant; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_refund
    ADD CONSTRAINT uq_payment_refund_tenant UNIQUE (restaurant_id, id);


--
-- Name: payment uq_payment_tenant; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment
    ADD CONSTRAINT uq_payment_tenant UNIQUE (restaurant_id, id);


--
-- Name: table_session uq_table_session_tenant; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.table_session
    ADD CONSTRAINT uq_table_session_tenant UNIQUE (restaurant_id, id);


--
-- Name: waiter_assignment waiter_assignment_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.waiter_assignment
    ADD CONSTRAINT waiter_assignment_pkey PRIMARY KEY (id);


--
-- Name: ix_assignment_waiter; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_assignment_waiter ON public.waiter_assignment USING btree (waiter_id) WHERE (valid_to IS NULL);


--
-- Name: ix_audit_rest_time; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_audit_rest_time ON public.audit_log USING btree (restaurant_id, created_at DESC);


--
-- Name: ix_loyalty_account_ledger; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_loyalty_account_ledger ON public.loyalty_transaction USING btree (restaurant_id, account_id, created_at, id);


--
-- Name: ix_loyalty_device_session; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_loyalty_device_session ON public.loyalty_device_identity USING btree (restaurant_id, session_id);


--
-- Name: ix_menu_item_rest; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_menu_item_rest ON public.menu_item USING btree (restaurant_id, category_id);


--
-- Name: ix_order_item_order; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_order_item_order ON public.order_item USING btree (order_id);


--
-- Name: ix_partner_key_restaurant; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_partner_key_restaurant ON public.partner_key USING btree (restaurant_id, status);


--
-- Name: ix_refresh_family; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_refresh_family ON public.refresh_token USING btree (family_id);


--
-- Name: ix_reservation_rest_created; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_reservation_rest_created ON public.reservation USING btree (restaurant_id, created_at);


--
-- Name: ix_reservation_rest_status_expiry; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_reservation_rest_status_expiry ON public.reservation USING btree (restaurant_id, status, hold_expires_at);


--
-- Name: ix_session_restaurant_open; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_session_restaurant_open ON public.table_session USING btree (restaurant_id) WHERE ((status)::text <> 'CLOSED'::text);


--
-- Name: uq_active_assignment; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_active_assignment ON public.waiter_assignment USING btree (table_id) WHERE (valid_to IS NULL);


--
-- Name: uq_active_shift; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_active_shift ON public.staff_shift USING btree (waiter_id) WHERE (ended_at IS NULL);


--
-- Name: uq_bill_restaurant_invoice; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_bill_restaurant_invoice ON public.bill USING btree (restaurant_id, invoice_no) WHERE (invoice_no IS NOT NULL);


--
-- Name: uq_deposit_capture; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_deposit_capture ON public.reservation_deposit_payment USING btree (provider, gateway_payment_id) WHERE (gateway_payment_id IS NOT NULL);


--
-- Name: uq_gateway_order; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_gateway_order ON public.payment USING btree (gateway_order_id) WHERE (gateway_order_id IS NOT NULL);


--
-- Name: uq_loyalty_bill_earn; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_loyalty_bill_earn ON public.loyalty_transaction USING btree (restaurant_id, bill_id) WHERE (((transaction_type)::text = 'EARN'::text) AND (bill_id IS NOT NULL));


--
-- Name: uq_loyalty_lot_expiry; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_loyalty_lot_expiry ON public.loyalty_transaction USING btree (restaurant_id, source_transaction_id) WHERE ((source_operation)::text = 'EXPIRY'::text);


--
-- Name: uq_manual_payment_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_manual_payment_key ON public.payment USING btree (restaurant_id, bill_id, idempotency_key) WHERE (idempotency_key IS NOT NULL);


--
-- Name: uq_one_owner; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_one_owner ON public.app_user USING btree (restaurant_id) WHERE ((role)::text = 'OWNER'::text);


--
-- Name: uq_open_request; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_open_request ON public.service_request USING btree (session_id, type) WHERE ((status)::text = ANY ((ARRAY['OPEN'::character varying, 'ACKNOWLEDGED'::character varying, 'ESCALATED'::character varying])::text[]));


--
-- Name: uq_open_revision; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_open_revision ON public.bill_revision USING btree (bill_id) WHERE ((status)::text = 'OPEN'::text);


--
-- Name: uq_open_session_per_table; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_open_session_per_table ON public.table_session USING btree (table_id) WHERE ((status)::text <> 'CLOSED'::text);


--
-- Name: uq_session_reservation; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_session_reservation ON public.table_session USING btree (restaurant_id, reservation_id) WHERE (reservation_id IS NOT NULL);


--
-- Name: uq_user_email; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_user_email ON public.app_user USING btree (lower((email)::text));


--
-- Name: uq_user_phone; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_user_phone ON public.app_user USING btree (phone);


--
-- Name: loyalty_outstanding_clawback _RETURN; Type: RULE; Schema: public; Owner: -
--

CREATE OR REPLACE VIEW public.loyalty_outstanding_clawback AS
 SELECT c.id,
    c.restaurant_id,
    c.account_id,
    c.effect_id,
    c.created_at,
    (((c.points)::numeric - COALESCE(sum(r.points), (0)::numeric)))::bigint AS outstanding_points
   FROM (public.loyalty_clawback c
     LEFT JOIN public.loyalty_clawback_recovery r ON (((r.restaurant_id = c.restaurant_id) AND (r.claim_id = c.id))))
  GROUP BY c.id;


--
-- Name: loyalty_unspent_credit _RETURN; Type: RULE; Schema: public; Owner: -
--

CREATE OR REPLACE VIEW public.loyalty_unspent_credit AS
 SELECT t.id,
    t.restaurant_id,
    t.account_id,
    t.created_at,
    t.transaction_type,
    (((t.points_delta)::numeric - COALESCE(sum(c.points), (0)::numeric)))::bigint AS remaining_points
   FROM (public.loyalty_transaction t
     LEFT JOIN public.loyalty_point_consumption c ON (((c.restaurant_id = t.restaurant_id) AND (c.credit_id = t.id))))
  WHERE (t.points_delta > 0)
  GROUP BY t.id;


--
-- Name: invoice_archive immutable_invoice_archive; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER immutable_invoice_archive BEFORE DELETE OR UPDATE OR TRUNCATE ON public.invoice_archive FOR EACH STATEMENT EXECUTE FUNCTION public.protect_financial_history();


--
-- Name: revision_entry immutable_revision_entry; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER immutable_revision_entry BEFORE DELETE OR UPDATE OR TRUNCATE ON public.revision_entry FOR EACH STATEMENT EXECUTE FUNCTION public.protect_financial_history();


--
-- Name: loyalty_clawback immutable_rows; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER immutable_rows BEFORE DELETE OR UPDATE ON public.loyalty_clawback FOR EACH STATEMENT EXECUTE FUNCTION public.loyalty_ledger_immutable();


--
-- Name: loyalty_clawback_recovery immutable_rows; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER immutable_rows BEFORE DELETE OR UPDATE ON public.loyalty_clawback_recovery FOR EACH STATEMENT EXECUTE FUNCTION public.loyalty_ledger_immutable();


--
-- Name: loyalty_point_consumption immutable_rows; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER immutable_rows BEFORE DELETE OR UPDATE ON public.loyalty_point_consumption FOR EACH STATEMENT EXECUTE FUNCTION public.loyalty_ledger_immutable();


--
-- Name: loyalty_redemption_restoration immutable_rows; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER immutable_rows BEFORE DELETE OR UPDATE ON public.loyalty_redemption_restoration FOR EACH STATEMENT EXECUTE FUNCTION public.loyalty_ledger_immutable();


--
-- Name: loyalty_refund_effect immutable_rows; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER immutable_rows BEFORE DELETE OR UPDATE ON public.loyalty_refund_effect FOR EACH STATEMENT EXECUTE FUNCTION public.loyalty_ledger_immutable();


--
-- Name: loyalty_clawback immutable_truncate; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER immutable_truncate BEFORE TRUNCATE ON public.loyalty_clawback FOR EACH STATEMENT EXECUTE FUNCTION public.loyalty_ledger_immutable();


--
-- Name: loyalty_clawback_recovery immutable_truncate; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER immutable_truncate BEFORE TRUNCATE ON public.loyalty_clawback_recovery FOR EACH STATEMENT EXECUTE FUNCTION public.loyalty_ledger_immutable();


--
-- Name: loyalty_point_consumption immutable_truncate; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER immutable_truncate BEFORE TRUNCATE ON public.loyalty_point_consumption FOR EACH STATEMENT EXECUTE FUNCTION public.loyalty_ledger_immutable();


--
-- Name: loyalty_redemption_restoration immutable_truncate; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER immutable_truncate BEFORE TRUNCATE ON public.loyalty_redemption_restoration FOR EACH STATEMENT EXECUTE FUNCTION public.loyalty_ledger_immutable();


--
-- Name: loyalty_refund_effect immutable_truncate; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER immutable_truncate BEFORE TRUNCATE ON public.loyalty_refund_effect FOR EACH STATEMENT EXECUTE FUNCTION public.loyalty_ledger_immutable();


--
-- Name: loyalty_bill_earning loyalty_earning_no_mutation; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER loyalty_earning_no_mutation BEFORE DELETE OR UPDATE ON public.loyalty_bill_earning FOR EACH STATEMENT EXECUTE FUNCTION public.loyalty_ledger_immutable();


--
-- Name: loyalty_bill_earning loyalty_earning_no_truncate; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER loyalty_earning_no_truncate BEFORE TRUNCATE ON public.loyalty_bill_earning FOR EACH STATEMENT EXECUTE FUNCTION public.loyalty_ledger_immutable();


--
-- Name: loyalty_transaction loyalty_no_mutation; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER loyalty_no_mutation BEFORE DELETE OR UPDATE ON public.loyalty_transaction FOR EACH STATEMENT EXECUTE FUNCTION public.loyalty_ledger_immutable();


--
-- Name: loyalty_transaction loyalty_no_truncate; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER loyalty_no_truncate BEFORE TRUNCATE ON public.loyalty_transaction FOR EACH STATEMENT EXECUTE FUNCTION public.loyalty_ledger_immutable();


--
-- Name: loyalty_transaction loyalty_recover_credit; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER loyalty_recover_credit AFTER INSERT ON public.loyalty_transaction FOR EACH ROW EXECUTE FUNCTION public.loyalty_recover_on_credit();


--
-- Name: loyalty_bill_redemption loyalty_redemption_no_mutation; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER loyalty_redemption_no_mutation BEFORE DELETE OR UPDATE ON public.loyalty_bill_redemption FOR EACH STATEMENT EXECUTE FUNCTION public.loyalty_ledger_immutable();


--
-- Name: loyalty_bill_redemption loyalty_redemption_no_truncate; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER loyalty_redemption_no_truncate BEFORE TRUNCATE ON public.loyalty_bill_redemption FOR EACH STATEMENT EXECUTE FUNCTION public.loyalty_ledger_immutable();


--
-- Name: loyalty_transaction loyalty_track_debit; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER loyalty_track_debit AFTER INSERT ON public.loyalty_transaction FOR EACH ROW EXECUTE FUNCTION public.loyalty_track_debit();


--
-- Name: loyalty_transaction loyalty_validate_insert; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER loyalty_validate_insert BEFORE INSERT ON public.loyalty_transaction FOR EACH ROW EXECUTE FUNCTION public.loyalty_guard_insert();


--
-- Name: app_user app_user_restaurant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.app_user
    ADD CONSTRAINT app_user_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurant(id);


--
-- Name: bill bill_restaurant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bill
    ADD CONSTRAINT bill_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurant(id);


--
-- Name: bill_revision bill_revision_restaurant_id_bill_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bill_revision
    ADD CONSTRAINT bill_revision_restaurant_id_bill_id_fkey FOREIGN KEY (restaurant_id, bill_id) REFERENCES public.bill(restaurant_id, id);


--
-- Name: bill_revision bill_revision_restaurant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bill_revision
    ADD CONSTRAINT bill_revision_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurant(id);


--
-- Name: bill_revision bill_revision_restaurant_id_opened_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bill_revision
    ADD CONSTRAINT bill_revision_restaurant_id_opened_by_fkey FOREIGN KEY (restaurant_id, opened_by) REFERENCES public.app_user(restaurant_id, id);


--
-- Name: bill bill_session_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bill
    ADD CONSTRAINT bill_session_id_fkey FOREIGN KEY (session_id) REFERENCES public.table_session(id);


--
-- Name: bill_share_item bill_share_item_restaurant_id_bill_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bill_share_item
    ADD CONSTRAINT bill_share_item_restaurant_id_bill_id_fkey FOREIGN KEY (restaurant_id, bill_id) REFERENCES public.bill(restaurant_id, id);


--
-- Name: bill_share_item bill_share_item_restaurant_id_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bill_share_item
    ADD CONSTRAINT bill_share_item_restaurant_id_item_id_fkey FOREIGN KEY (restaurant_id, item_id) REFERENCES public.order_item(restaurant_id, id);


--
-- Name: bill_share_item bill_share_item_restaurant_id_share_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bill_share_item
    ADD CONSTRAINT bill_share_item_restaurant_id_share_id_fkey FOREIGN KEY (restaurant_id, share_id) REFERENCES public.bill_share(restaurant_id, id);


--
-- Name: bill_share bill_share_restaurant_id_bill_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bill_share
    ADD CONSTRAINT bill_share_restaurant_id_bill_id_fkey FOREIGN KEY (restaurant_id, bill_id) REFERENCES public.bill(restaurant_id, id);


--
-- Name: customer_order customer_order_placed_by_user_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_order
    ADD CONSTRAINT customer_order_placed_by_user_fkey FOREIGN KEY (placed_by_user) REFERENCES public.app_user(id);


--
-- Name: customer_order customer_order_restaurant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_order
    ADD CONSTRAINT customer_order_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurant(id);


--
-- Name: customer_order customer_order_session_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_order
    ADD CONSTRAINT customer_order_session_id_fkey FOREIGN KEY (session_id) REFERENCES public.table_session(id);


--
-- Name: dining_table dining_table_restaurant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.dining_table
    ADD CONSTRAINT dining_table_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurant(id);


--
-- Name: bill fk_bill_session_id_tenant; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bill
    ADD CONSTRAINT fk_bill_session_id_tenant FOREIGN KEY (restaurant_id, session_id) REFERENCES public.table_session(restaurant_id, id);


--
-- Name: customer_order fk_customer_order_placed_by_user_tenant; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_order
    ADD CONSTRAINT fk_customer_order_placed_by_user_tenant FOREIGN KEY (restaurant_id, placed_by_user) REFERENCES public.app_user(restaurant_id, id);


--
-- Name: customer_order fk_customer_order_session_id_tenant; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.customer_order
    ADD CONSTRAINT fk_customer_order_session_id_tenant FOREIGN KEY (restaurant_id, session_id) REFERENCES public.table_session(restaurant_id, id);


--
-- Name: loyalty_transaction fk_loyalty_source; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_transaction
    ADD CONSTRAINT fk_loyalty_source FOREIGN KEY (restaurant_id, source_transaction_id) REFERENCES public.loyalty_transaction(restaurant_id, id);


--
-- Name: menu_item fk_menu_item_category_id_tenant; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.menu_item
    ADD CONSTRAINT fk_menu_item_category_id_tenant FOREIGN KEY (restaurant_id, category_id) REFERENCES public.menu_category(restaurant_id, id);


--
-- Name: order_item fk_order_item_menu_item_id_tenant; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.order_item
    ADD CONSTRAINT fk_order_item_menu_item_id_tenant FOREIGN KEY (restaurant_id, menu_item_id) REFERENCES public.menu_item(restaurant_id, id);


--
-- Name: order_item fk_order_item_order_id_tenant; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.order_item
    ADD CONSTRAINT fk_order_item_order_id_tenant FOREIGN KEY (restaurant_id, order_id) REFERENCES public.customer_order(restaurant_id, id);


--
-- Name: password_token fk_password_token_user_id_tenant; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.password_token
    ADD CONSTRAINT fk_password_token_user_id_tenant FOREIGN KEY (restaurant_id, user_id) REFERENCES public.app_user(restaurant_id, id);


--
-- Name: payment fk_payment_bill_id_tenant; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment
    ADD CONSTRAINT fk_payment_bill_id_tenant FOREIGN KEY (restaurant_id, bill_id) REFERENCES public.bill(restaurant_id, id);


--
-- Name: payment fk_payment_recorded_by_tenant; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment
    ADD CONSTRAINT fk_payment_recorded_by_tenant FOREIGN KEY (restaurant_id, recorded_by) REFERENCES public.app_user(restaurant_id, id);


--
-- Name: payment fk_payment_share; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment
    ADD CONSTRAINT fk_payment_share FOREIGN KEY (restaurant_id, share_id) REFERENCES public.bill_share(restaurant_id, id);


--
-- Name: refresh_token fk_refresh_token_user_id_tenant; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refresh_token
    ADD CONSTRAINT fk_refresh_token_user_id_tenant FOREIGN KEY (restaurant_id, user_id) REFERENCES public.app_user(restaurant_id, id);


--
-- Name: service_request fk_service_request_assigned_to_tenant; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.service_request
    ADD CONSTRAINT fk_service_request_assigned_to_tenant FOREIGN KEY (restaurant_id, assigned_to) REFERENCES public.app_user(restaurant_id, id);


--
-- Name: service_request fk_service_request_session_id_tenant; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.service_request
    ADD CONSTRAINT fk_service_request_session_id_tenant FOREIGN KEY (restaurant_id, session_id) REFERENCES public.table_session(restaurant_id, id);


--
-- Name: table_session fk_session_reservation_tenant; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.table_session
    ADD CONSTRAINT fk_session_reservation_tenant FOREIGN KEY (restaurant_id, reservation_id) REFERENCES public.reservation(restaurant_id, id);


--
-- Name: staff_registration fk_staff_registration_reviewed_by_tenant; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.staff_registration
    ADD CONSTRAINT fk_staff_registration_reviewed_by_tenant FOREIGN KEY (restaurant_id, reviewed_by) REFERENCES public.app_user(restaurant_id, id);


--
-- Name: staff_registration fk_staff_registration_user_id_tenant; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.staff_registration
    ADD CONSTRAINT fk_staff_registration_user_id_tenant FOREIGN KEY (restaurant_id, user_id) REFERENCES public.app_user(restaurant_id, id);


--
-- Name: table_session fk_table_session_table_id_tenant; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.table_session
    ADD CONSTRAINT fk_table_session_table_id_tenant FOREIGN KEY (restaurant_id, table_id) REFERENCES public.dining_table(restaurant_id, id);


--
-- Name: waiter_assignment fk_waiter_assignment_table_id_tenant; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.waiter_assignment
    ADD CONSTRAINT fk_waiter_assignment_table_id_tenant FOREIGN KEY (restaurant_id, table_id) REFERENCES public.dining_table(restaurant_id, id);


--
-- Name: waiter_assignment fk_waiter_assignment_waiter_id_tenant; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.waiter_assignment
    ADD CONSTRAINT fk_waiter_assignment_waiter_id_tenant FOREIGN KEY (restaurant_id, waiter_id) REFERENCES public.app_user(restaurant_id, id);


--
-- Name: gateway_capture gateway_capture_restaurant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gateway_capture
    ADD CONSTRAINT gateway_capture_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurant(id);


--
-- Name: invoice_archive invoice_archive_restaurant_id_bill_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoice_archive
    ADD CONSTRAINT invoice_archive_restaurant_id_bill_id_fkey FOREIGN KEY (restaurant_id, bill_id) REFERENCES public.bill(restaurant_id, id);


--
-- Name: invoice_archive invoice_archive_restaurant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoice_archive
    ADD CONSTRAINT invoice_archive_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurant(id);


--
-- Name: invoice_counter invoice_counter_restaurant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.invoice_counter
    ADD CONSTRAINT invoice_counter_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurant(id);


--
-- Name: loyalty_account loyalty_account_restaurant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_account
    ADD CONSTRAINT loyalty_account_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurant(id);


--
-- Name: loyalty_bill_earning loyalty_bill_earning_restaurant_id_account_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_bill_earning
    ADD CONSTRAINT loyalty_bill_earning_restaurant_id_account_id_fkey FOREIGN KEY (restaurant_id, account_id) REFERENCES public.loyalty_account(restaurant_id, id);


--
-- Name: loyalty_bill_earning loyalty_bill_earning_restaurant_id_bill_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_bill_earning
    ADD CONSTRAINT loyalty_bill_earning_restaurant_id_bill_id_fkey FOREIGN KEY (restaurant_id, bill_id) REFERENCES public.bill(restaurant_id, id);


--
-- Name: loyalty_bill_earning loyalty_bill_earning_restaurant_id_transaction_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_bill_earning
    ADD CONSTRAINT loyalty_bill_earning_restaurant_id_transaction_id_fkey FOREIGN KEY (restaurant_id, transaction_id) REFERENCES public.loyalty_transaction(restaurant_id, id);


--
-- Name: loyalty_bill_redemption loyalty_bill_redemption_restaurant_id_account_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_bill_redemption
    ADD CONSTRAINT loyalty_bill_redemption_restaurant_id_account_id_fkey FOREIGN KEY (restaurant_id, account_id) REFERENCES public.loyalty_account(restaurant_id, id);


--
-- Name: loyalty_bill_redemption loyalty_bill_redemption_restaurant_id_bill_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_bill_redemption
    ADD CONSTRAINT loyalty_bill_redemption_restaurant_id_bill_id_fkey FOREIGN KEY (restaurant_id, bill_id) REFERENCES public.bill(restaurant_id, id);


--
-- Name: loyalty_bill_redemption loyalty_bill_redemption_restaurant_id_transaction_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_bill_redemption
    ADD CONSTRAINT loyalty_bill_redemption_restaurant_id_transaction_id_fkey FOREIGN KEY (restaurant_id, transaction_id) REFERENCES public.loyalty_transaction(restaurant_id, id);


--
-- Name: loyalty_clawback_recovery loyalty_clawback_recovery_restaurant_id_claim_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_clawback_recovery
    ADD CONSTRAINT loyalty_clawback_recovery_restaurant_id_claim_id_fkey FOREIGN KEY (restaurant_id, claim_id) REFERENCES public.loyalty_clawback(restaurant_id, id);


--
-- Name: loyalty_clawback_recovery loyalty_clawback_recovery_restaurant_id_transaction_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_clawback_recovery
    ADD CONSTRAINT loyalty_clawback_recovery_restaurant_id_transaction_id_fkey FOREIGN KEY (restaurant_id, transaction_id) REFERENCES public.loyalty_transaction(restaurant_id, id);


--
-- Name: loyalty_clawback loyalty_clawback_restaurant_id_account_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_clawback
    ADD CONSTRAINT loyalty_clawback_restaurant_id_account_id_fkey FOREIGN KEY (restaurant_id, account_id) REFERENCES public.loyalty_account(restaurant_id, id);


--
-- Name: loyalty_clawback loyalty_clawback_restaurant_id_effect_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_clawback
    ADD CONSTRAINT loyalty_clawback_restaurant_id_effect_id_fkey FOREIGN KEY (restaurant_id, effect_id) REFERENCES public.loyalty_refund_effect(restaurant_id, id);


--
-- Name: loyalty_device_identity loyalty_device_identity_restaurant_id_account_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_device_identity
    ADD CONSTRAINT loyalty_device_identity_restaurant_id_account_id_fkey FOREIGN KEY (restaurant_id, account_id) REFERENCES public.loyalty_account(restaurant_id, id);


--
-- Name: loyalty_device_identity loyalty_device_identity_restaurant_id_session_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_device_identity
    ADD CONSTRAINT loyalty_device_identity_restaurant_id_session_id_fkey FOREIGN KEY (restaurant_id, session_id) REFERENCES public.table_session(restaurant_id, id);


--
-- Name: loyalty_point_consumption loyalty_point_consumption_restaurant_id_credit_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_point_consumption
    ADD CONSTRAINT loyalty_point_consumption_restaurant_id_credit_id_fkey FOREIGN KEY (restaurant_id, credit_id) REFERENCES public.loyalty_transaction(restaurant_id, id);


--
-- Name: loyalty_point_consumption loyalty_point_consumption_restaurant_id_debit_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_point_consumption
    ADD CONSTRAINT loyalty_point_consumption_restaurant_id_debit_id_fkey FOREIGN KEY (restaurant_id, debit_id) REFERENCES public.loyalty_transaction(restaurant_id, id);


--
-- Name: loyalty_policy loyalty_policy_restaurant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_policy
    ADD CONSTRAINT loyalty_policy_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurant(id);


--
-- Name: loyalty_redemption_restoration loyalty_redemption_restoratio_restaurant_id_transaction_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_redemption_restoration
    ADD CONSTRAINT loyalty_redemption_restoratio_restaurant_id_transaction_id_fkey FOREIGN KEY (restaurant_id, transaction_id) REFERENCES public.loyalty_transaction(restaurant_id, id);


--
-- Name: loyalty_redemption_restoration loyalty_redemption_restoration_restaurant_id_effect_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_redemption_restoration
    ADD CONSTRAINT loyalty_redemption_restoration_restaurant_id_effect_id_fkey FOREIGN KEY (restaurant_id, effect_id) REFERENCES public.loyalty_refund_effect(restaurant_id, id);


--
-- Name: loyalty_refund_effect loyalty_refund_effect_restaurant_id_bill_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_refund_effect
    ADD CONSTRAINT loyalty_refund_effect_restaurant_id_bill_id_fkey FOREIGN KEY (restaurant_id, bill_id) REFERENCES public.bill(restaurant_id, id);


--
-- Name: loyalty_refund_effect loyalty_refund_effect_restaurant_id_earn_transaction_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_refund_effect
    ADD CONSTRAINT loyalty_refund_effect_restaurant_id_earn_transaction_id_fkey FOREIGN KEY (restaurant_id, earn_transaction_id) REFERENCES public.loyalty_transaction(restaurant_id, id);


--
-- Name: loyalty_refund_effect loyalty_refund_effect_restaurant_id_redeem_transaction_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_refund_effect
    ADD CONSTRAINT loyalty_refund_effect_restaurant_id_redeem_transaction_id_fkey FOREIGN KEY (restaurant_id, redeem_transaction_id) REFERENCES public.loyalty_transaction(restaurant_id, id);


--
-- Name: loyalty_refund_effect loyalty_refund_effect_restaurant_id_refund_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_refund_effect
    ADD CONSTRAINT loyalty_refund_effect_restaurant_id_refund_id_fkey FOREIGN KEY (restaurant_id, refund_id) REFERENCES public.payment_refund(restaurant_id, id);


--
-- Name: loyalty_transaction loyalty_transaction_restaurant_id_account_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_transaction
    ADD CONSTRAINT loyalty_transaction_restaurant_id_account_id_fkey FOREIGN KEY (restaurant_id, account_id) REFERENCES public.loyalty_account(restaurant_id, id);


--
-- Name: loyalty_transaction loyalty_transaction_restaurant_id_actor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_transaction
    ADD CONSTRAINT loyalty_transaction_restaurant_id_actor_id_fkey FOREIGN KEY (restaurant_id, actor_id) REFERENCES public.app_user(restaurant_id, id);


--
-- Name: loyalty_transaction loyalty_transaction_restaurant_id_bill_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_transaction
    ADD CONSTRAINT loyalty_transaction_restaurant_id_bill_id_fkey FOREIGN KEY (restaurant_id, bill_id) REFERENCES public.bill(restaurant_id, id);


--
-- Name: loyalty_transaction loyalty_transaction_restaurant_id_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.loyalty_transaction
    ADD CONSTRAINT loyalty_transaction_restaurant_id_order_id_fkey FOREIGN KEY (restaurant_id, order_id) REFERENCES public.customer_order(restaurant_id, id);


--
-- Name: menu_category menu_category_restaurant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.menu_category
    ADD CONSTRAINT menu_category_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurant(id);


--
-- Name: menu_category_translation menu_category_translation_restaurant_id_category_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.menu_category_translation
    ADD CONSTRAINT menu_category_translation_restaurant_id_category_id_fkey FOREIGN KEY (restaurant_id, category_id) REFERENCES public.menu_category(restaurant_id, id);


--
-- Name: menu_category_translation menu_category_translation_restaurant_id_locale_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.menu_category_translation
    ADD CONSTRAINT menu_category_translation_restaurant_id_locale_fkey FOREIGN KEY (restaurant_id, locale) REFERENCES public.menu_locale(restaurant_id, locale);


--
-- Name: menu_item menu_item_category_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.menu_item
    ADD CONSTRAINT menu_item_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.menu_category(id);


--
-- Name: menu_item menu_item_restaurant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.menu_item
    ADD CONSTRAINT menu_item_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurant(id);


--
-- Name: menu_item_translation menu_item_translation_restaurant_id_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.menu_item_translation
    ADD CONSTRAINT menu_item_translation_restaurant_id_item_id_fkey FOREIGN KEY (restaurant_id, item_id) REFERENCES public.menu_item(restaurant_id, id);


--
-- Name: menu_item_translation menu_item_translation_restaurant_id_locale_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.menu_item_translation
    ADD CONSTRAINT menu_item_translation_restaurant_id_locale_fkey FOREIGN KEY (restaurant_id, locale) REFERENCES public.menu_locale(restaurant_id, locale);


--
-- Name: menu_locale_policy menu_locale_policy_restaurant_id_default_locale_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.menu_locale_policy
    ADD CONSTRAINT menu_locale_policy_restaurant_id_default_locale_fkey FOREIGN KEY (restaurant_id, default_locale) REFERENCES public.menu_locale(restaurant_id, locale);


--
-- Name: menu_locale_policy menu_locale_policy_restaurant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.menu_locale_policy
    ADD CONSTRAINT menu_locale_policy_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurant(id);


--
-- Name: menu_locale menu_locale_restaurant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.menu_locale
    ADD CONSTRAINT menu_locale_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurant(id);


--
-- Name: order_item order_item_menu_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.order_item
    ADD CONSTRAINT order_item_menu_item_id_fkey FOREIGN KEY (menu_item_id) REFERENCES public.menu_item(id);


--
-- Name: order_item order_item_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.order_item
    ADD CONSTRAINT order_item_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.customer_order(id);


--
-- Name: order_item order_item_restaurant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.order_item
    ADD CONSTRAINT order_item_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurant(id);


--
-- Name: partner_key partner_key_restaurant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.partner_key
    ADD CONSTRAINT partner_key_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurant(id);


--
-- Name: password_token password_token_restaurant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.password_token
    ADD CONSTRAINT password_token_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurant(id);


--
-- Name: password_token password_token_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.password_token
    ADD CONSTRAINT password_token_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.app_user(id);


--
-- Name: payment payment_bill_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment
    ADD CONSTRAINT payment_bill_id_fkey FOREIGN KEY (bill_id) REFERENCES public.bill(id);


--
-- Name: payment payment_recorded_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment
    ADD CONSTRAINT payment_recorded_by_fkey FOREIGN KEY (recorded_by) REFERENCES public.app_user(id);


--
-- Name: payment_refund payment_refund_restaurant_id_payment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_refund
    ADD CONSTRAINT payment_refund_restaurant_id_payment_id_fkey FOREIGN KEY (restaurant_id, payment_id) REFERENCES public.payment(restaurant_id, id);


--
-- Name: payment_refund payment_refund_restaurant_id_requested_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_refund
    ADD CONSTRAINT payment_refund_restaurant_id_requested_by_fkey FOREIGN KEY (restaurant_id, requested_by) REFERENCES public.app_user(restaurant_id, id);


--
-- Name: payment payment_restaurant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment
    ADD CONSTRAINT payment_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurant(id);


--
-- Name: push_subscription push_subscription_restaurant_id_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.push_subscription
    ADD CONSTRAINT push_subscription_restaurant_id_user_id_fkey FOREIGN KEY (restaurant_id, user_id) REFERENCES public.app_user(restaurant_id, id);


--
-- Name: refresh_token refresh_token_restaurant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refresh_token
    ADD CONSTRAINT refresh_token_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurant(id);


--
-- Name: refresh_token refresh_token_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refresh_token
    ADD CONSTRAINT refresh_token_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.app_user(id);


--
-- Name: registration_proof registration_proof_restaurant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.registration_proof
    ADD CONSTRAINT registration_proof_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurant(id);


--
-- Name: reservation_deposit_application reservation_deposit_application_restaurant_id_bill_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reservation_deposit_application
    ADD CONSTRAINT reservation_deposit_application_restaurant_id_bill_id_fkey FOREIGN KEY (restaurant_id, bill_id) REFERENCES public.bill(restaurant_id, id);


--
-- Name: reservation_deposit_application reservation_deposit_application_restaurant_id_payment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reservation_deposit_application
    ADD CONSTRAINT reservation_deposit_application_restaurant_id_payment_id_fkey FOREIGN KEY (restaurant_id, payment_id) REFERENCES public.reservation_deposit_payment(restaurant_id, id);


--
-- Name: reservation_deposit_event reservation_deposit_event_restaurant_id_payment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reservation_deposit_event
    ADD CONSTRAINT reservation_deposit_event_restaurant_id_payment_id_fkey FOREIGN KEY (restaurant_id, payment_id) REFERENCES public.reservation_deposit_payment(restaurant_id, id);


--
-- Name: reservation_deposit_payment reservation_deposit_payment_restaurant_id_partner_key_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reservation_deposit_payment
    ADD CONSTRAINT reservation_deposit_payment_restaurant_id_partner_key_id_fkey FOREIGN KEY (restaurant_id, partner_key_id) REFERENCES public.partner_key(restaurant_id, id);


--
-- Name: reservation_deposit_payment reservation_deposit_payment_restaurant_id_reservation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reservation_deposit_payment
    ADD CONSTRAINT reservation_deposit_payment_restaurant_id_reservation_id_fkey FOREIGN KEY (restaurant_id, reservation_id) REFERENCES public.reservation(restaurant_id, id);


--
-- Name: reservation_deposit_refund reservation_deposit_refund_restaurant_id_payment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reservation_deposit_refund
    ADD CONSTRAINT reservation_deposit_refund_restaurant_id_payment_id_fkey FOREIGN KEY (restaurant_id, payment_id) REFERENCES public.reservation_deposit_payment(restaurant_id, id);


--
-- Name: reservation_refund_request reservation_refund_request_restaurant_id_refund_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reservation_refund_request
    ADD CONSTRAINT reservation_refund_request_restaurant_id_refund_id_fkey FOREIGN KEY (restaurant_id, refund_id) REFERENCES public.reservation_deposit_refund(restaurant_id, id);


--
-- Name: reservation reservation_restaurant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reservation
    ADD CONSTRAINT reservation_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurant(id);


--
-- Name: reservation reservation_restaurant_id_partner_key_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reservation
    ADD CONSTRAINT reservation_restaurant_id_partner_key_id_fkey FOREIGN KEY (restaurant_id, partner_key_id) REFERENCES public.partner_key(restaurant_id, id);


--
-- Name: reservation reservation_restaurant_id_table_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reservation
    ADD CONSTRAINT reservation_restaurant_id_table_id_fkey FOREIGN KEY (restaurant_id, table_id) REFERENCES public.dining_table(restaurant_id, id);


--
-- Name: revision_entry revision_entry_restaurant_id_actor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.revision_entry
    ADD CONSTRAINT revision_entry_restaurant_id_actor_id_fkey FOREIGN KEY (restaurant_id, actor_id) REFERENCES public.app_user(restaurant_id, id);


--
-- Name: revision_entry revision_entry_restaurant_id_revision_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.revision_entry
    ADD CONSTRAINT revision_entry_restaurant_id_revision_id_fkey FOREIGN KEY (restaurant_id, revision_id) REFERENCES public.bill_revision(restaurant_id, id);


--
-- Name: service_request service_request_assigned_to_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.service_request
    ADD CONSTRAINT service_request_assigned_to_fkey FOREIGN KEY (assigned_to) REFERENCES public.app_user(id);


--
-- Name: service_request service_request_restaurant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.service_request
    ADD CONSTRAINT service_request_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurant(id);


--
-- Name: service_request service_request_session_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.service_request
    ADD CONSTRAINT service_request_session_id_fkey FOREIGN KEY (session_id) REFERENCES public.table_session(id);


--
-- Name: session_loyalty_nomination session_loyalty_nomination_restaurant_id_account_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.session_loyalty_nomination
    ADD CONSTRAINT session_loyalty_nomination_restaurant_id_account_id_fkey FOREIGN KEY (restaurant_id, account_id) REFERENCES public.loyalty_account(restaurant_id, id);


--
-- Name: session_loyalty_nomination session_loyalty_nomination_restaurant_id_session_id_device_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.session_loyalty_nomination
    ADD CONSTRAINT session_loyalty_nomination_restaurant_id_session_id_device_fkey FOREIGN KEY (restaurant_id, session_id, device_id, account_id) REFERENCES public.loyalty_device_identity(restaurant_id, session_id, id, account_id);


--
-- Name: session_loyalty_nomination session_loyalty_nomination_restaurant_id_session_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.session_loyalty_nomination
    ADD CONSTRAINT session_loyalty_nomination_restaurant_id_session_id_fkey FOREIGN KEY (restaurant_id, session_id) REFERENCES public.table_session(restaurant_id, id);


--
-- Name: staff_registration staff_registration_restaurant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.staff_registration
    ADD CONSTRAINT staff_registration_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurant(id);


--
-- Name: staff_registration staff_registration_reviewed_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.staff_registration
    ADD CONSTRAINT staff_registration_reviewed_by_fkey FOREIGN KEY (reviewed_by) REFERENCES public.app_user(id);


--
-- Name: staff_registration staff_registration_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.staff_registration
    ADD CONSTRAINT staff_registration_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.app_user(id);


--
-- Name: staff_shift staff_shift_restaurant_id_ended_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.staff_shift
    ADD CONSTRAINT staff_shift_restaurant_id_ended_by_fkey FOREIGN KEY (restaurant_id, ended_by) REFERENCES public.app_user(restaurant_id, id);


--
-- Name: staff_shift staff_shift_restaurant_id_started_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.staff_shift
    ADD CONSTRAINT staff_shift_restaurant_id_started_by_fkey FOREIGN KEY (restaurant_id, started_by) REFERENCES public.app_user(restaurant_id, id);


--
-- Name: staff_shift staff_shift_restaurant_id_waiter_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.staff_shift
    ADD CONSTRAINT staff_shift_restaurant_id_waiter_id_fkey FOREIGN KEY (restaurant_id, waiter_id) REFERENCES public.app_user(restaurant_id, id);


--
-- Name: table_session table_session_restaurant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.table_session
    ADD CONSTRAINT table_session_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurant(id);


--
-- Name: table_session table_session_table_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.table_session
    ADD CONSTRAINT table_session_table_id_fkey FOREIGN KEY (table_id) REFERENCES public.dining_table(id);


--
-- Name: tenant_onboarding tenant_onboarding_restaurant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tenant_onboarding
    ADD CONSTRAINT tenant_onboarding_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurant(id);


--
-- Name: tenant_onboarding tenant_onboarding_restaurant_id_owner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tenant_onboarding
    ADD CONSTRAINT tenant_onboarding_restaurant_id_owner_id_fkey FOREIGN KEY (restaurant_id, owner_id) REFERENCES public.app_user(restaurant_id, id);


--
-- Name: tenant_onboarding tenant_onboarding_restaurant_id_password_token_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tenant_onboarding
    ADD CONSTRAINT tenant_onboarding_restaurant_id_password_token_id_fkey FOREIGN KEY (restaurant_id, password_token_id) REFERENCES public.password_token(restaurant_id, id);


--
-- Name: waiter_assignment waiter_assignment_restaurant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.waiter_assignment
    ADD CONSTRAINT waiter_assignment_restaurant_id_fkey FOREIGN KEY (restaurant_id) REFERENCES public.restaurant(id);


--
-- Name: waiter_assignment waiter_assignment_table_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.waiter_assignment
    ADD CONSTRAINT waiter_assignment_table_id_fkey FOREIGN KEY (table_id) REFERENCES public.dining_table(id);


--
-- Name: waiter_assignment waiter_assignment_waiter_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.waiter_assignment
    ADD CONSTRAINT waiter_assignment_waiter_id_fkey FOREIGN KEY (waiter_id) REFERENCES public.app_user(id);


--
-- Name: SCHEMA public; Type: ACL; Schema: -; Owner: -
--

GRANT USAGE ON SCHEMA public TO resto_runtime;


--
-- Name: FUNCTION loyalty_allocate_debit(rid uuid, tid uuid); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.loyalty_allocate_debit(rid uuid, tid uuid) FROM PUBLIC;


--
-- Name: FUNCTION loyalty_collect_clawback(rid uuid, aid uuid); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.loyalty_collect_clawback(rid uuid, aid uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.loyalty_collect_clawback(rid uuid, aid uuid) TO resto_runtime;


--
-- Name: FUNCTION loyalty_guard_insert(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.loyalty_guard_insert() FROM PUBLIC;


--
-- Name: FUNCTION loyalty_lock_account(rid uuid, aid uuid); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.loyalty_lock_account(rid uuid, aid uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.loyalty_lock_account(rid uuid, aid uuid) TO resto_runtime;


--
-- Name: FUNCTION loyalty_recover_on_credit(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.loyalty_recover_on_credit() FROM PUBLIC;


--
-- Name: FUNCTION loyalty_track_debit(); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.loyalty_track_debit() FROM PUBLIC;


--
-- Name: FUNCTION loyalty_try_lock_account(rid uuid, aid uuid); Type: ACL; Schema: public; Owner: -
--

REVOKE ALL ON FUNCTION public.loyalty_try_lock_account(rid uuid, aid uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.loyalty_try_lock_account(rid uuid, aid uuid) TO resto_runtime;


--
-- Name: TABLE app_user; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,UPDATE ON TABLE public.app_user TO resto_runtime;


--
-- Name: TABLE audit_log; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT ON TABLE public.audit_log TO resto_runtime;


--
-- Name: SEQUENCE audit_log_id_seq; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,USAGE ON SEQUENCE public.audit_log_id_seq TO resto_runtime;


--
-- Name: TABLE bill; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,UPDATE ON TABLE public.bill TO resto_runtime;


--
-- Name: TABLE bill_revision; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,UPDATE ON TABLE public.bill_revision TO resto_runtime;


--
-- Name: TABLE bill_share; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE ON TABLE public.bill_share TO resto_runtime;


--
-- Name: COLUMN bill_share.id; Type: ACL; Schema: public; Owner: -
--

GRANT UPDATE(id) ON TABLE public.bill_share TO resto_runtime;


--
-- Name: TABLE bill_share_item; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE ON TABLE public.bill_share_item TO resto_runtime;


--
-- Name: TABLE customer_order; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,UPDATE ON TABLE public.customer_order TO resto_runtime;


--
-- Name: TABLE dining_table; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,UPDATE ON TABLE public.dining_table TO resto_runtime;


--
-- Name: TABLE gateway_capture; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT ON TABLE public.gateway_capture TO resto_runtime;


--
-- Name: TABLE gateway_event; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,UPDATE ON TABLE public.gateway_event TO resto_runtime;


--
-- Name: TABLE invoice_archive; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT ON TABLE public.invoice_archive TO resto_runtime;


--
-- Name: TABLE invoice_counter; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,UPDATE ON TABLE public.invoice_counter TO resto_runtime;


--
-- Name: TABLE loyalty_account; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT ON TABLE public.loyalty_account TO resto_runtime;


--
-- Name: TABLE loyalty_transaction; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT ON TABLE public.loyalty_transaction TO resto_runtime;


--
-- Name: TABLE loyalty_account_balance; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT ON TABLE public.loyalty_account_balance TO resto_runtime;


--
-- Name: TABLE loyalty_bill_earning; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT ON TABLE public.loyalty_bill_earning TO resto_runtime;


--
-- Name: TABLE loyalty_bill_redemption; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT ON TABLE public.loyalty_bill_redemption TO resto_runtime;


--
-- Name: TABLE loyalty_clawback; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT ON TABLE public.loyalty_clawback TO resto_runtime;


--
-- Name: TABLE loyalty_clawback_recovery; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT ON TABLE public.loyalty_clawback_recovery TO resto_runtime;


--
-- Name: TABLE loyalty_device_identity; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,UPDATE ON TABLE public.loyalty_device_identity TO resto_runtime;


--
-- Name: TABLE loyalty_outstanding_clawback; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT ON TABLE public.loyalty_outstanding_clawback TO resto_runtime;


--
-- Name: TABLE loyalty_point_consumption; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT ON TABLE public.loyalty_point_consumption TO resto_runtime;


--
-- Name: TABLE loyalty_policy; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,UPDATE ON TABLE public.loyalty_policy TO resto_runtime;


--
-- Name: TABLE loyalty_redemption_restoration; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT ON TABLE public.loyalty_redemption_restoration TO resto_runtime;


--
-- Name: TABLE loyalty_refund_effect; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT ON TABLE public.loyalty_refund_effect TO resto_runtime;


--
-- Name: TABLE loyalty_unspent_credit; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT ON TABLE public.loyalty_unspent_credit TO resto_runtime;


--
-- Name: TABLE menu_category; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,UPDATE ON TABLE public.menu_category TO resto_runtime;


--
-- Name: TABLE menu_category_translation; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.menu_category_translation TO resto_runtime;


--
-- Name: TABLE menu_item; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,UPDATE ON TABLE public.menu_item TO resto_runtime;


--
-- Name: TABLE menu_item_translation; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.menu_item_translation TO resto_runtime;


--
-- Name: TABLE menu_locale; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,UPDATE ON TABLE public.menu_locale TO resto_runtime;


--
-- Name: TABLE menu_locale_policy; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,UPDATE ON TABLE public.menu_locale_policy TO resto_runtime;


--
-- Name: TABLE order_item; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,UPDATE ON TABLE public.order_item TO resto_runtime;


--
-- Name: TABLE partner_key; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,UPDATE ON TABLE public.partner_key TO resto_runtime;


--
-- Name: TABLE password_token; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,UPDATE ON TABLE public.password_token TO resto_runtime;


--
-- Name: TABLE payment; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,UPDATE ON TABLE public.payment TO resto_runtime;


--
-- Name: TABLE payment_refund; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,UPDATE ON TABLE public.payment_refund TO resto_runtime;


--
-- Name: TABLE push_subscription; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE ON TABLE public.push_subscription TO resto_runtime;


--
-- Name: TABLE refresh_token; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,UPDATE ON TABLE public.refresh_token TO resto_runtime;


--
-- Name: TABLE registration_proof; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,UPDATE ON TABLE public.registration_proof TO resto_runtime;


--
-- Name: TABLE reservation; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,UPDATE ON TABLE public.reservation TO resto_runtime;


--
-- Name: TABLE reservation_deposit_application; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT ON TABLE public.reservation_deposit_application TO resto_runtime;


--
-- Name: TABLE reservation_deposit_event; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT ON TABLE public.reservation_deposit_event TO resto_runtime;


--
-- Name: TABLE reservation_deposit_payment; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,UPDATE ON TABLE public.reservation_deposit_payment TO resto_runtime;


--
-- Name: TABLE reservation_deposit_refund; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,UPDATE ON TABLE public.reservation_deposit_refund TO resto_runtime;


--
-- Name: TABLE reservation_refund_request; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT ON TABLE public.reservation_refund_request TO resto_runtime;


--
-- Name: TABLE restaurant; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,UPDATE ON TABLE public.restaurant TO resto_runtime;


--
-- Name: TABLE revision_entry; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT ON TABLE public.revision_entry TO resto_runtime;


--
-- Name: TABLE service_request; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,UPDATE ON TABLE public.service_request TO resto_runtime;


--
-- Name: TABLE session_loyalty_nomination; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,DELETE ON TABLE public.session_loyalty_nomination TO resto_runtime;


--
-- Name: TABLE staff_registration; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,UPDATE ON TABLE public.staff_registration TO resto_runtime;


--
-- Name: TABLE staff_shift; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,UPDATE ON TABLE public.staff_shift TO resto_runtime;


--
-- Name: TABLE table_session; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,UPDATE ON TABLE public.table_session TO resto_runtime;


--
-- Name: TABLE tenant_onboarding; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,UPDATE ON TABLE public.tenant_onboarding TO resto_runtime;


--
-- Name: TABLE waiter_assignment; Type: ACL; Schema: public; Owner: -
--

GRANT SELECT,INSERT,UPDATE ON TABLE public.waiter_assignment TO resto_runtime;


--
-- PostgreSQL database dump complete
--



-- Required reference data from V1__foundation.sql
INSERT INTO public.schema_marker(version) VALUES (1) ON CONFLICT (version) DO NOTHING;

-- Explicit schema & database hardening equivalent to V32__restrict_runtime_deletion_and_ddl.sql
REVOKE CREATE ON SCHEMA public FROM PUBLIC, resto_runtime;
REVOKE ALL ON public.schema_marker FROM resto_runtime;
REVOKE ALL ON public.dev_gateway_order FROM resto_runtime;
REVOKE DELETE ON ALL TABLES IN SCHEMA public FROM resto_runtime;
GRANT DELETE ON public.bill_share_item, public.bill_share, public.push_subscription,
  public.session_loyalty_nomination, public.menu_category_translation,
  public.menu_item_translation TO resto_runtime;
DO $$ BEGIN
  EXECUTE format('REVOKE TEMPORARY ON DATABASE %I FROM PUBLIC, resto_runtime', current_database());
  EXECUTE format('GRANT TEMPORARY ON DATABASE %I TO %I', current_database(), current_user);
END $$;
