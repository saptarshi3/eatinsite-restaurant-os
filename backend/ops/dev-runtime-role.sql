-- =============================================================================
-- Development / Test Only Payment Simulation Group Role
-- =============================================================================
-- NEVER run this script in staging or production environments.
-- Does NOT create login credentials or embed any password.
-- Grants resto_dev_runtime ONLY the production resto_runtime privileges plus
-- narrowly scoped SELECT, INSERT, UPDATE on public.dev_gateway_order so that
-- development payment simulation works without broadening resto_runtime.
--
-- Preconditions:
--   1. resto_runtime exists and has already been validated/provisioned.
--   2. Schema through V32 (or fresh-install-schema.sql) is loaded.
-- =============================================================================

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'resto_runtime') THEN
    RAISE EXCEPTION 'resto_runtime must be provisioned first via backend/ops/bootstrap-roles.sql';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'resto_dev_runtime') THEN
    CREATE ROLE resto_dev_runtime NOLOGIN NOSUPERUSER NOCREATEROLE NOCREATEDB NOREPLICATION NOBYPASSRLS;
  END IF;

  IF EXISTS (
    SELECT 1 FROM pg_roles
    WHERE rolname = 'resto_dev_runtime'
      AND (rolsuper OR rolcreaterole OR rolcreatedb OR rolreplication OR rolbypassrls OR rolcanlogin)
  ) THEN
    RAISE EXCEPTION 'resto_dev_runtime has unsafe attributes; administrator review required';
  END IF;

  IF EXISTS (
    SELECT 1 FROM pg_auth_members m
    JOIN pg_roles r ON r.oid = m.roleid
    WHERE m.member = (SELECT oid FROM pg_roles WHERE rolname = 'resto_dev_runtime')
      AND r.rolname <> 'resto_runtime'
  ) THEN
    RAISE EXCEPTION 'resto_dev_runtime has unexpected inherited memberships; administrator review required';
  END IF;
END $$;

GRANT resto_runtime TO resto_dev_runtime;
GRANT SELECT, INSERT, UPDATE ON TABLE public.dev_gateway_order TO resto_dev_runtime;
REVOKE DELETE, TRUNCATE, REFERENCES, TRIGGER ON TABLE public.dev_gateway_order FROM resto_dev_runtime;
