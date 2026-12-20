# Minimum Backend Security Remediation and Verification Report

**Assessment Date:** 20 December 2026  
**Repository:** `C:\Users\sapta\Desktop\infinitycorp`  
**Branch / Commit:** `main` @ `db4cd9a066b0ec2a9d29b34af0613cc1a54a904d`

## Acceptance Gate Verdict

| Gate | Scope | Verdict |
|---|---|---|
| **Gate A** | SEC-006 matrix, SEC-007 least-privilege matrix, `PhaseTwoIT` regression, default & dev `mvn -B verify` | **PASS** |
| **Gate B** | SEC-001 through SEC-005 original PoCs, regression tests, and normal workflows | **PASS** |
| **Gate C** | Minimum backend remediation complete prior to F.1 frontend integration | **PASS** |

> **Scope Disclaimer:** This report certifies only the **7 minimum backend blockers** (`SEC-001` through `SEC-007`). The **8 frontend/header findings** from the 15-finding remediation baseline (`SEC-010`, `SEC-021`, `SEC-022`, `SEC-029`, `SEC-037`, `SEC-038`, `SEC-039`, `SEC-054`) were outside this backend-only assignment and were not modified. The **other 53 audit findings** remain deferred unless independently proven resolved. Production readiness is **not** certified.

## Remediation Status: 15-Finding Baseline

| Finding | Area | Status | Notes |
|---|---|---|---|
| SEC-001 | Guest session pre-hijacking | **FIXED AND RETESTED** | Closes browsing session on `seat()`, new session ID & join code, HTTP/WS reject old token. |
| SEC-002 | Pending-payment table release bypass | **FIXED AND RETESTED** | `TableReleasePayments` blocks pending/unallocated/unresolved payments; race & rollback tested. |
| SEC-003 | Redis menu cache cardinality | **FIXED AND RETESTED** | Canonical locale + `itemId` tenant check; 25 valid BCP-47 locales -> 1 menu & 1 suggestion key. |
| SEC-004 | OTP/CAPTCHA & registration abuse | **FIXED AND RETESTED** | Pre-IP & CAPTCHA precede DB lookup/SMS quota; `/api/staff/register` limited pre-multipart. |
| SEC-005 | Cross-partner reservation ownership | **FIXED AND RETESTED** | `partner_key_id` enforced on cancel, confirm-zero-deposit, and deposit-checkout; scopes verified. |
| SEC-006 | Flyway V2 fresh-install role problem | **FIXED AND RETESTED** | Immutable `V1`–`V32` preserved; idempotent `bootstrap-roles.sql` + `fresh-install-schema.sql` + baseline 32 verified. |
| SEC-007 | Overbroad runtime privileges & `PhaseTwoIT` regression | **FIXED AND RETESTED** | `V32` strict `resto_runtime` intact; dev-only `resto_dev_runtime` added; both Maven profiles pass. |
| SEC-010, SEC-021, SEC-022, SEC-029, SEC-037, SEC-038, SEC-039, SEC-054 | Frontend / deployment headers baseline | *Out of scope (no frontend edits)* | Unchanged by this backend-only task. |

## Detailed Summary of the 7 Closed Backend Blockers

- **SEC-001:** Verified `SessionService.seat()` closes `BROWSING`/`RESERVED` sessions as `SEATING_REPLACED` and issues a fresh session ID and rotated join code; `GuestAuthenticationFilter` and `SocketAuth` reject closed credentials. Verified by `AUTH-001-PREHIJACK` PoC, targeted post-seat HTTP check, `SessionSecurityIT`, and `SecurityRemediationIT.sec001ConcurrentScanAndSeatNeverLeavesOldTokenActive`.
- **SEC-002:** Verified `SessionService.free()` delegates to `TableReleasePayments.requireReconciled()`. Verified by `BIZ-001-FREE-PENDING` PoC (`free=409`, `bill=PAID`, `pay=SUCCEEDED:false`), `SessionSecurityIT`, and `SecurityRemediationIT.sec002TableFreeSerializesWithPaymentsAndWebhooks`.
- **SEC-003:** Verified `MenuLocalization` and `MenuRecommendations` canonicalize locales and reject foreign/invalid `itemId` (`404`) before Redis access. Verified with 25 valid BCP-47 tags producing `locKeys=1` (`TTL 21598s`) and `sugKeys=1` (`TTL 58s`), plus `TenantMenuIT` and `SecurityRemediationIT`.
- **SEC-004:** Verified `OnboardingService` (`otp-pre-ip` + CAPTCHA before DB lookup and SMS quotas), `RegistrationAbuseFilter` (`POST /api/staff/register` limited pre-multipart using `remoteAddr`), and `RegistrationMultipartLimits` (`maxPartCount=8`). Verified by `BIZ-003-PRECAP` (`4bad=[400,400,400,400]`, `validAfter=202`), targeted floods (`otp_429=5`, `reg_429=2`), and `SecurityRemediationIT`.
- **SEC-005:** Verified `ReservationLifecycle` and `ReservationDepositCheckout` lock active `partner_key` `FOR SHARE`, require `HOLD_CREATE`, and enforce `partner_key_id` ownership. Verified by `BIZ-005-EXACT`, targeted non-dev matrix (`cancelA2=404`, `confirmA2=404`, `cancelB1=404`, `cancelRO=403`, `confirmA1=200`, `cancelA1=200`), `PartnerReservationsIT`, and `SecurityRemediationIT`.
- **SEC-006:** Preserved `V1`–`V32` untouched. Added `backend/ops/bootstrap-roles.sql`, `backend/ops/fresh-install-schema.sql`, synchronized `backend/ops/runtime-role.sql`, and `backend/ops/DATABASE_PROVISIONING.md`. Verified 6/6 matrix scenarios, exact 14-dimension catalog/ACL equivalence, and Flyway baseline `32` -> sequential `V33`.
- **SEC-007 & Maven Regression:** Root cause of `PhaseTwoIT.runtimeRoleCanLockPayerAndSettleWithoutAdministrativePrivileges` was `V32` revoking `dev_gateway_order` from `resto_runtime` while `PhaseTwoIT` (`@ActiveProfiles("dev")`) invoked `ConfiguredGateway.create()`. Resolved cleanly by keeping `resto_runtime` restricted and adding dev/test-only `backend/ops/dev-runtime-role.sql` (`resto_dev_runtime`). Verified 3-role SQL matrix and both live restricted-login JAR runs (`resto_app` and `resto_dev_app`).

## Maven Verification Summary

- Default (`mvn -B verify`): **7 unit + 125 integration = 132 tests, 0 failures, 0 errors, 0 skipped (BUILD SUCCESS)**
- Dev (`mvn -B verify '-Dspring.profiles.active=dev'`): **7 unit + 125 integration = 132 tests, 0 failures, 0 errors, 0 skipped (BUILD SUCCESS)**

## Remaining Blockers for Production

- None within the 7 minimum backend remediation blockers (`SEC-001`–`SEC-007`).
- Remaining items outside this task: the 8 frontend/header baseline items (`SEC-010`, `SEC-021`, `SEC-022`, `SEC-029`, `SEC-037`, `SEC-038`, `SEC-039`, `SEC-054`), the 53 deferred audit findings, and F.1 frontend integration.

## Supporting Documents

- [finding-status.json](finding-status.json)
- [maven-test-results.md](maven-test-results.md)
- [database-migration-verification.md](database-migration-verification.md)
- [runtime-privilege-matrix.md](runtime-privilege-matrix.md)
- [poc-retest-results.md](poc-retest-results.md)
- [changed-files-manifest.md](changed-files-manifest.md)
- [evidence/](evidence/)
