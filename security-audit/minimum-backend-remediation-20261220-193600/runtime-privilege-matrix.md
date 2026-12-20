# Runtime Privilege Matrix (SEC-007)

Date: 2026-12-20

Measured directly on disposable PostgreSQL 16 database `audit_app_dev` after loading `fresh-install-schema.sql`, `runtime-role.sql`, and (dev-only) `dev-runtime-role.sql`.

| Database Operation | Migration Role (`audit_migrator`) | Production Runtime (`resto_runtime`) | Development Runtime (`resto_dev_runtime`) |
|---|---|---|---|
| SELECT required application tables | ALLOWED | ALLOWED | ALLOWED |
| INSERT required application rows | ALLOWED | ALLOWED | ALLOWED |
| UPDATE permitted operational rows | ALLOWED | ALLOWED | ALLOWED |
| UPDATE bill_share(id) lock | ALLOWED | ALLOWED | ALLOWED |
| DELETE protected history (restaurant) | ALLOWED | DENIED (ERROR:  permission denied for table restaurant) | DENIED (ERROR:  permission denied for table restaurant) |
| DELETE protected history (bill) | ALLOWED | DENIED (ERROR:  permission denied for table bill) | DENIED (ERROR:  permission denied for table bill) |
| DELETE protected history (payment) | ALLOWED | DENIED (ERROR:  permission denied for table payment) | DENIED (ERROR:  permission denied for table payment) |
| DELETE allowed operational (bill_share) | ALLOWED | ALLOWED | ALLOWED |
| UPDATE audit_log (immutable) | ALLOWED | DENIED (ERROR:  permission denied for table audit_log) | DENIED (ERROR:  permission denied for table audit_log) |
| DELETE audit_log (immutable) | ALLOWED | DENIED (ERROR:  permission denied for table audit_log) | DENIED (ERROR:  permission denied for table audit_log) |
| UPDATE loyalty_transaction (immutable) | DENIED (ERROR:  Loyalty ledger is immutable) | DENIED (ERROR:  permission denied for table loyalty_transaction) | DENIED (ERROR:  permission denied for table loyalty_transaction) |
| DELETE loyalty_transaction (immutable) | DENIED (ERROR:  Loyalty ledger is immutable) | DENIED (ERROR:  permission denied for table loyalty_transaction) | DENIED (ERROR:  permission denied for table loyalty_transaction) |
| INSERT loyalty_clawback_recovery (trigger-only) | ALLOWED | DENIED (has_table_privilege=false) | DENIED (has_table_privilege=false) |
| DDL (CREATE TABLE in public) | ALLOWED | DENIED (ERROR:  permission denied for schema public) | DENIED (ERROR:  permission denied for schema public) |
| CREATE TEMP TABLE | ALLOWED | DENIED (ERROR:  permission denied to create temporary tables in database "audit_app_dev") | DENIED (ERROR:  permission denied to create temporary tables in database "audit_app_dev") |
| Role creation (CREATE ROLE) | DENIED (ERROR:  permission denied to create role) | DENIED (ERROR:  permission denied to create role) | DENIED (ERROR:  permission denied to create role) |
| dev_gateway_order SELECT | ALLOWED | DENIED (ERROR:  permission denied for table dev_gateway_order) | ALLOWED |
| dev_gateway_order INSERT/UPDATE | ALLOWED | DENIED (ERROR:  permission denied for table dev_gateway_order) | ALLOWED |
| dev_gateway_order DELETE | ALLOWED | DENIED (ERROR:  permission denied for table dev_gateway_order) | DENIED (ERROR:  permission denied for table dev_gateway_order) |
| flyway_schema_history SELECT | ALLOWED | DENIED (ERROR:  permission denied for table flyway_schema_history) | DENIED (ERROR:  permission denied for table flyway_schema_history) |

## Separation Guarantees

- `resto_runtime` and `resto_dev_runtime` are both `NOLOGIN`, `NOSUPERUSER`, `NOCREATEROLE`, `NOCREATEDB`, `NOREPLICATION`, `NOBYPASSRLS`.
- `resto_runtime` has zero inherited memberships and zero access to `dev_gateway_order`, `flyway_schema_history`, or `schema_marker`.
- `resto_dev_runtime` inherits only `resto_runtime` and adds strictly `SELECT, INSERT, UPDATE` on `public.dev_gateway_order` (no `DELETE`, `TRUNCATE`, `DDL`, or `CREATEROLE`).
- `ConfiguredGateway` refuses `app.payments.provider=dev` and `/simulate` unless the Spring `dev` profile is active.
- No passwords or login credentials are committed in any SQL provisioning script.

Raw evidence: [sec007-privilege-matrix.json](evidence/sec007-privilege-matrix.json).
