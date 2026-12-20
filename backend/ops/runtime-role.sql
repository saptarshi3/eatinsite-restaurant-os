-- =============================================================================
-- Authoritative Production Runtime Grant Reconciliation (through V32)
-- =============================================================================
-- Run as the schema owner / DBA after Flyway migrations (or after Flyway
-- baseline following backend/ops/fresh-install-schema.sql).
-- Does NOT create login credentials or embed any password.
-- Does NOT grant access to dev_gateway_order (use backend/ops/dev-runtime-role.sql
-- ONLY in isolated local dev/test environments).
-- Safe to run repeatedly (idempotent).
-- =============================================================================

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'resto_runtime') THEN
    CREATE ROLE resto_runtime NOLOGIN NOSUPERUSER NOCREATEROLE NOCREATEDB NOREPLICATION NOBYPASSRLS;
  END IF;
  IF EXISTS (
    SELECT 1 FROM pg_roles
    WHERE rolname = 'resto_runtime'
      AND (rolsuper OR rolcreaterole OR rolcreatedb OR rolreplication OR rolbypassrls OR rolcanlogin)
  ) THEN
    RAISE EXCEPTION 'resto_runtime has unsafe attributes; administrator review required';
  END IF;
  IF EXISTS (
    SELECT 1 FROM pg_auth_members
    WHERE member = (SELECT oid FROM pg_roles WHERE rolname = 'resto_runtime')
  ) THEN
    RAISE EXCEPTION 'resto_runtime has inherited memberships; administrator review required';
  END IF;
END $$;

-- Schema and database boundaries
REVOKE CREATE ON SCHEMA public FROM PUBLIC, resto_runtime;
GRANT USAGE ON SCHEMA public TO resto_runtime;
DO $$
BEGIN
  EXECUTE format('REVOKE TEMPORARY ON DATABASE %I FROM PUBLIC, resto_runtime', current_database());
  EXECUTE format('GRANT TEMPORARY ON DATABASE %I TO %I', current_database(), current_user);
END $$;

-- Reset table/view privileges before applying exact least-privilege grants
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM resto_runtime;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM resto_runtime;

-- Core operational tables (SELECT, INSERT, UPDATE — no DELETE/TRUNCATE)
GRANT SELECT, INSERT, UPDATE ON TABLE
  public.app_user,
  public.bill,
  public.bill_revision,
  public.customer_order,
  public.dining_table,
  public.gateway_event,
  public.invoice_counter,
  public.loyalty_device_identity,
  public.loyalty_policy,
  public.menu_category,
  public.menu_item,
  public.menu_locale,
  public.menu_locale_policy,
  public.order_item,
  public.partner_key,
  public.password_token,
  public.payment,
  public.payment_refund,
  public.refresh_token,
  public.registration_proof,
  public.reservation,
  public.reservation_deposit_payment,
  public.reservation_deposit_refund,
  public.restaurant,
  public.service_request,
  public.staff_registration,
  public.staff_shift,
  public.table_session,
  public.tenant_onboarding,
  public.waiter_assignment
TO resto_runtime;

-- Tables requiring runtime DELETE for legitimate application workflows
GRANT SELECT, INSERT, DELETE ON TABLE
  public.bill_share,
  public.bill_share_item,
  public.push_subscription,
  public.session_loyalty_nomination
TO resto_runtime;

-- V16: SELECT ... FOR UPDATE lock privilege on bill_share without modifying amounts
GRANT UPDATE(id) ON TABLE public.bill_share TO resto_runtime;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.menu_category_translation,
  public.menu_item_translation
TO resto_runtime;

-- Append-only / immutable history tables (SELECT, INSERT — no UPDATE/DELETE/TRUNCATE)
GRANT SELECT, INSERT ON TABLE
  public.audit_log,
  public.gateway_capture,
  public.invoice_archive,
  public.loyalty_account,
  public.loyalty_bill_earning,
  public.loyalty_bill_redemption,
  public.loyalty_clawback,
  public.loyalty_redemption_restoration,
  public.loyalty_refund_effect,
  public.loyalty_transaction,
  public.reservation_deposit_application,
  public.reservation_deposit_event,
  public.reservation_refund_request,
  public.revision_entry
TO resto_runtime;

-- Read-only tables (V28/V31: maintained strictly by SECURITY DEFINER triggers/functions)
GRANT SELECT ON TABLE
  public.loyalty_clawback_recovery,
  public.loyalty_point_consumption
TO resto_runtime;

-- Read-only views
GRANT SELECT ON TABLE
  public.loyalty_account_balance,
  public.loyalty_outstanding_clawback,
  public.loyalty_unspent_credit
TO resto_runtime;

-- Sequences
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO resto_runtime;

-- SECURITY DEFINER functions: internal triggers revoked, explicit RPCs granted
REVOKE ALL ON FUNCTION public.loyalty_guard_insert() FROM PUBLIC, resto_runtime;
REVOKE ALL ON FUNCTION public.loyalty_recover_on_credit() FROM PUBLIC, resto_runtime;
REVOKE ALL ON FUNCTION public.loyalty_allocate_debit(uuid, uuid) FROM PUBLIC, resto_runtime;
REVOKE ALL ON FUNCTION public.loyalty_track_debit() FROM PUBLIC, resto_runtime;
REVOKE ALL ON FUNCTION public.loyalty_lock_account(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.loyalty_lock_account(uuid, uuid) TO resto_runtime;
REVOKE ALL ON FUNCTION public.loyalty_collect_clawback(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.loyalty_collect_clawback(uuid, uuid) TO resto_runtime;
REVOKE ALL ON FUNCTION public.loyalty_try_lock_account(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.loyalty_try_lock_account(uuid, uuid) TO resto_runtime;

-- Migration metadata and development-only payment table are strictly inaccessible
REVOKE ALL ON TABLE public.schema_marker FROM resto_runtime;
REVOKE ALL ON TABLE public.dev_gateway_order FROM resto_runtime;
DO $$
BEGIN
  IF to_regclass('public.flyway_schema_history') IS NOT NULL THEN
    EXECUTE 'REVOKE ALL ON TABLE public.flyway_schema_history FROM resto_runtime';
  END IF;
END $$;
