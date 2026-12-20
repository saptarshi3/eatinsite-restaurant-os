# Changed Files Manifest

Date: 2026-12-20
Base commit: `db4cd9a066b0ec2a9d29b34af0613cc1a54a904d` (branch `main`)

Pre-existing uncommitted entries preserved untouched: `D SYSTEM_ARCHITECTURE_AND_API_HANDBOOK.pdf`, `?? BACKEND_FRONTEND_INTEGRATION_HANDOFF.md`, `?? testoutput.md`.

| Action | File | SHA-256 (before) | SHA-256 (after) |
|---|---|---|---|
| Modified | `backend/ops/runtime-role.sql` | `c3adce1304803526...` | `e8c2b7e2a16e4484...` |
| Modified | `backend/src/test/java/com/infinitycorp/resto/PhaseTwoIT.java` | `397ff55701e29c91...` | `0fe4943328efa32e...` |
| Added | `backend/ops/bootstrap-roles.sql` | *(new)* | `49eb2dd7de0c3413...` (1370 B) |
| Added | `backend/ops/dev-runtime-role.sql` | *(new)* | `7c94107b6c1302b2...` (2092 B) |
| Added | `backend/ops/fresh-install-schema.sql` | *(new)* | `5ec030cdc0caf656...` (134710 B) |
| Added | `backend/ops/DATABASE_PROVISIONING.md` | *(new)* | `5d6e4ac43bc26058...` (5301 B) |
| Added | `backend/src/test/java/com/infinitycorp/resto/SecurityRemediationIT.java` | *(new)* | `987260021e343d96...` (27579 B) |

## Untouched Boundaries Confirmed

- **0 historical Flyway migrations modified** (`V1__foundation.sql` through `V32__restrict_runtime_deletion_and_ddl.sql`, verified by SHA-256 diff).
- **0 frontend files modified** (no UI, dependency, or lockfile changes).
- **0 original audit reports or PoC scripts modified** (`security-audit/run-20261219-202500/`).
- **0 persistent databases or Docker volumes touched.**
