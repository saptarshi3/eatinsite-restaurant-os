# Database Provisioning and Upgrade Guide

This document defines the two supported PostgreSQL 16 installation paths for `resto` without modifying historical Flyway migrations (`V1`–`V32`).

## Roles and Separation of Duties

| Role | Attributes | Purpose |
|---|---|---|
| `DB_MIGRATION_USER` | `LOGIN`, owns database/schema objects, `NOSUPERUSER`, `NOCREATEROLE` (for fresh baseline and post-V2 upgrades) | Executes schema changes and Flyway migrations |
| `resto_runtime` | `NOLOGIN`, no unsafe privileges, no inherited memberships | Production runtime group role granted least-privilege access only |
| `DB_RUNTIME_USER` | `LOGIN`, member of `resto_runtime` only (no DDL, no `CREATEROLE`) | Application datasource login in non-dev environments |
| `resto_dev_runtime` | `NOLOGIN`, inherits `resto_runtime`, plus `SELECT, INSERT, UPDATE` on `dev_gateway_order` only | **Dev/test only** group role for `dev` payment simulation |
| `DB_DEV_RUNTIME_USER` | `LOGIN`, member of `resto_dev_runtime` only | Optional application datasource login for local/dev profiles |

Never commit database passwords or create hardcoded credentials in SQL scripts. Create login roles and passwords via your secret manager or operator session:

```sql
CREATE ROLE resto_app LOGIN PASSWORD '<secret-from-vault>' NOSUPERUSER NOCREATEROLE NOCREATEDB NOREPLICATION NOBYPASSRLS;
GRANT resto_runtime TO resto_app;
```

For isolated local development payment simulation (`spring.profiles.active=dev`):

```sql
CREATE ROLE resto_dev_app LOGIN PASSWORD '<local-dev-secret>' NOSUPERUSER NOCREATEROLE NOCREATEDB NOREPLICATION NOBYPASSRLS;
GRANT resto_dev_runtime TO resto_dev_app;
```

## Path A — Existing Installations (at V31 or V32)

Existing databases already have historical migrations applied, including `V2__core_schema.sql`. Do **not** edit `V1`–`V32`, do **not** run `flyway repair`, and do **not** reset volumes.

1. Keep existing `flyway_schema_history` and data intact.
2. Run standard Flyway migration (on startup or CLI) as `DB_MIGRATION_USER`:
   - Databases at `V31` apply `V32__restrict_runtime_deletion_and_ddl.sql` (additive).
   - Databases at `V32` are a no-op; no historical migration re-executes.
3. Optionally run `backend/ops/runtime-role.sql` as the schema owner/DBA to reconcile grants idempotently.
4. For production, confirm `DB_RUNTIME_USER` belongs only to `resto_runtime` and cannot access `dev_gateway_order`, delete protected tables, run DDL, create temp tables, or create roles.

## Path B — New Clean Installations (SEC-006 safe path)

Historical `V2__core_schema.sql` contains an unconditional `CREATE ROLE resto_runtime NOLOGIN`, which fails if `resto_runtime` already exists in the cluster (`SQLState 42710`) or if `DB_MIGRATION_USER` lacks `CREATEROLE`. Use this controlled bootstrap procedure instead:

1. **DBA role provisioning (idempotent, requires `CREATEROLE` once per cluster):**
   ```bash
   psql "$ADMIN_DB_URL" -v ON_ERROR_STOP=1 -f backend/ops/bootstrap-roles.sql
   ```
   Ensure the `btree_gist` extension is installed in the target database if `DB_MIGRATION_USER` is not a superuser:
   ```sql
   CREATE EXTENSION IF NOT EXISTS btree_gist WITH SCHEMA public;
   ```
2. **Load authoritative baseline schema as `DB_MIGRATION_USER` (requires NO `CREATEROLE` and NO `SUPERUSER`):**
   ```bash
   psql "$MIGRATION_DB_URL" -v ON_ERROR_STOP=1 -f backend/ops/fresh-install-schema.sql
   ```
3. **Baseline Flyway at version `32` (never re-runs `V1`–`V32`):**
   Set `SPRING_FLYWAY_BASELINE_ON_MIGRATE=true` and `SPRING_FLYWAY_BASELINE_VERSION=32` on first startup (or invoke Flyway `baseline` with `baselineVersion=32` and `baselineDescription=fresh-install-v32`). Future additive migrations (`V33+`) then run sequentially.
4. **Reconcile metadata table grants after Flyway creates `flyway_schema_history`:**
   ```bash
   psql "$MIGRATION_DB_URL" -v ON_ERROR_STOP=1 -f backend/ops/runtime-role.sql
   ```
   (Skip `bootstrap-roles.sql` inside step 4 if `DB_MIGRATION_USER` lacks `CREATEROLE` — or simply run `REVOKE ALL ON TABLE public.flyway_schema_history FROM resto_runtime;` as `DB_MIGRATION_USER`.)
5. **Dev/test environments only:** Run `backend/ops/dev-runtime-role.sql` as DBA to provision `resto_dev_runtime` with narrow `SELECT, INSERT, UPDATE` on `dev_gateway_order`. **Never** run `dev-runtime-role.sql` in production.

## Production Safety Notes

- `ConfiguredGateway` refuses `app.payments.provider=dev` and `/simulate` unless the Spring `dev` profile is explicitly active.
- `resto_runtime` has zero privileges on `dev_gateway_order`, `flyway_schema_history`, and `schema_marker`.
- `resto_runtime` has `DELETE` only on: `bill_share`, `bill_share_item`, `push_subscription`, `session_loyalty_nomination`, `menu_category_translation`, `menu_item_translation`.
- `resto_runtime` has `UPDATE(id)` only on `bill_share` (for `SELECT ... FOR UPDATE`).
- `resto_runtime` has zero `UPDATE`/`DELETE`/`TRUNCATE` on `audit_log` and all immutable financial/loyalty history tables.
- When `fresh-install-schema.sql` is updated for future migrations, regenerate it from a freshly migrated disposable PostgreSQL 16 database and verify full catalog + privilege equivalence (tables, constraints, indexes, sequences, views, triggers, `SECURITY DEFINER` functions, and ACLs).
