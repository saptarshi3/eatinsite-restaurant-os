# Database Migration and SEC-006 Verification

Date: 2026-12-20

## Integrity Guarantee

All 32 historical Flyway migrations (`V1__foundation.sql` through `V32__restrict_runtime_deletion_and_ddl.sql`) remained completely untouched (confirmed by SHA-256 baseline diff: 0 migrations modified). No Flyway repair, database reset, volume removal, or persistent database modification was performed.

## Two Supported Installation Paths

- **Path A (Existing installations at V31 or V32):** Continue using existing `flyway_schema_history`. Additive `V32` runs cleanly under a non-`CREATEROLE` migration owner; databases already at `V32` execute no historical migrations.
- **Path B (New clean installations):** Run idempotent `backend/ops/bootstrap-roles.sql` (DBA), load `backend/ops/fresh-install-schema.sql` (non-`CREATEROLE` migrator, contains zero `CREATE ROLE` statements), baseline Flyway at version `32`, and run `REVOKE ALL ON TABLE public.flyway_schema_history FROM resto_runtime;` (or `backend/ops/runtime-role.sql`). See `backend/ops/DATABASE_PROVISIONING.md`.

## SEC-006 Verification Matrix (Disposable PostgreSQL 16)

| Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|
| Empty DB, no runtime role | Succeeds via bootstrap + baseline | `bootstrap-roles.sql` -> `fresh-install-schema.sql` -> `runtime-role.sql` succeeded | **PASS** |
| Empty DB, role already exists | Succeeds without SQLState `42710` | Idempotent check validated existing `resto_runtime` cleanly | **PASS** |
| Migration identity lacks `CREATEROLE` | Succeeds without extra privilege | `limited_migrator` (`rolsuper=false`, `rolcreaterole=false`) loaded schema + `runtime-role.sql` | **PASS** |
| Existing DB at historical V31 | Upgrade to V32 succeeds | `V32` applied cleanly by non-`CREATEROLE` `limited_migrator` | **PASS** |
| Fresh baseline + Flyway `baselineVersion=32` + `V33` | Future migrations run sequentially | `SecurityRemediationIT`: `migrationsExecuted=1`, `targetSchemaVersion=33` | **PASS** |
| Repeated provisioning | Safe and idempotent | `bootstrap-roles.sql`, `runtime-role.sql`, `dev-runtime-role.sql` each succeeded twice | **PASS** |
| Application runtime role | Cannot administer/create roles | `CREATE ROLE`, `ALTER ROLE`, DDL, `TEMP`, core `DELETE`, `dev_gateway_order` all denied (`42501`) | **PASS** |

## Historical V1-V32 vs Fresh-Install Baseline Equivalence

All 14 catalog and privilege dimensions matched identically:

- `extensions`: 2 entries (identical)
- `tables_views`: 57 entries (identical)
- `columns`: 468 entries (identical)
- `constraints`: 329 entries (identical, normalized PostgreSQL array-cast syntax)
- `indexes`: 136 entries (identical, including GiST exclusion index)
- `sequences`: 1 entry (identical)
- `triggers`: 23 entries (identical)
- `functions`: 9 entries (identical, normalized CRLF/LF, `prosecdef` and `search_path=pg_catalog, pg_temp`)
- `table_privs`: 57 entries (identical)
- `col_privs`: 1 entry (`bill_share.id` UPDATE lock privilege, identical)
- `fn_privs`: 9 entries (identical)
- `seq_privs`: 1 entry (identical)
- `schema_db_privs`: 1 entry (identical)
- `schema_marker_rows`: 1 entry (`version=1`, identical)

## Pre-Fix Reproduction (Historical V2)

- Pre-existing `resto_runtime`: `rc=3`, `ERROR: role "resto_runtime" already exists`
- Non-`CREATEROLE` migrator: `rc=3`, `DETAIL: Only roles with the CREATEROLE attribute may create roles.`
