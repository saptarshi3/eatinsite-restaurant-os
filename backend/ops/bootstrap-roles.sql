-- =============================================================================
-- Idempotent DBA Role Provisioning (Production Runtime Group Role)
-- =============================================================================
-- Run as a role with CREATEROLE (DBA/provisioning identity) BEFORE loading
-- backend/ops/fresh-install-schema.sql or running migrations.
-- Does NOT create login credentials or embed any password.
-- Refuses unsafe attributes or inherited memberships on an existing role
-- instead of silently altering role identity.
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
