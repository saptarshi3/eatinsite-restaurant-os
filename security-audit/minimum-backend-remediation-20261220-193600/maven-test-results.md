# Maven Verification Results

Date: 2026-12-20

## Summary

| Profile | Command | Unit (Surefire) | Integration (Failsafe) | Total | Failures | Errors | Skipped | Status |
|---|---|---:|---:|---:|---:|---:|---:|---|
| Default | `mvn -B verify` | 7 | 125 | 132 | 0 | 0 | 0 | **PASS** |
| Dev | `mvn -B verify '-Dspring.profiles.active=dev'` | 7 | 125 | 132 | 0 | 0 | 0 | **PASS** |

Note: Before remediation, `PhaseTwoIT.runtimeRoleCanLockPayerAndSettleWithoutAdministrativePrivileges` errored in both profiles with `ERROR: permission denied for table dev_gateway_order`. Both profiles now pass with zero failures, zero errors, and zero skipped tests using disposable Testcontainers PostgreSQL 16 and Redis 7.

## Default Profile Breakdown

| Suite | Tests | Failures | Errors | Skipped | Time (s) |
|---|---:|---:|---:|---:|---:|
| `com.infinitycorp.resto.BillingMathTest` | 1 | 0 | 0 | 0 | 0.26 |
| `com.infinitycorp.resto.CorrelationTest` | 1 | 0 | 0 | 0 | 0.23 |
| `com.infinitycorp.resto.ErrorContractTest` | 1 | 0 | 0 | 0 | 2.98 |
| `com.infinitycorp.resto.FoundationTest` | 2 | 0 | 0 | 0 | 0.09 |
| `com.infinitycorp.resto.PaymentConfigurationTest` | 1 | 0 | 0 | 0 | 1.89 |
| `com.infinitycorp.resto.UploadTest` | 1 | 0 | 0 | 0 | 1.31 |
| **surefire-reports TOTAL** | **7** | **0** | **0** | **0** | - |
| `com.infinitycorp.resto.InfrastructureIT` | 22 | 0 | 0 | 0 | 39.6 |
| `com.infinitycorp.resto.LoyaltyIdentityIT` | 10 | 0 | 0 | 0 | 13.3 |
| `com.infinitycorp.resto.LoyaltyIT` | 9 | 0 | 0 | 0 | 15.64 |
| `com.infinitycorp.resto.LoyaltyLifecycleIT` | 29 | 0 | 0 | 0 | 32.96 |
| `com.infinitycorp.resto.PartnerReservationsIT` | 32 | 0 | 0 | 0 | 36.65 |
| `com.infinitycorp.resto.PhaseTwoIT` | 6 | 0 | 0 | 0 | 14.19 |
| `com.infinitycorp.resto.SecurityRemediationIT` | 6 | 0 | 0 | 0 | 8.24 |
| `com.infinitycorp.resto.SessionSecurityIT` | 2 | 0 | 0 | 0 | 7.92 |
| `com.infinitycorp.resto.TenantMenuIT` | 9 | 0 | 0 | 0 | 11.71 |
| **failsafe-reports TOTAL** | **125** | **0** | **0** | **0** | - |

## Dev Profile Breakdown

| Suite | Tests | Failures | Errors | Skipped | Time (s) |
|---|---:|---:|---:|---:|---:|
| `com.infinitycorp.resto.BillingMathTest` | 1 | 0 | 0 | 0 | 0.26 |
| `com.infinitycorp.resto.CorrelationTest` | 1 | 0 | 0 | 0 | 0.23 |
| `com.infinitycorp.resto.ErrorContractTest` | 1 | 0 | 0 | 0 | 2.98 |
| `com.infinitycorp.resto.FoundationTest` | 2 | 0 | 0 | 0 | 0.09 |
| `com.infinitycorp.resto.PaymentConfigurationTest` | 1 | 0 | 0 | 0 | 1.89 |
| `com.infinitycorp.resto.UploadTest` | 1 | 0 | 0 | 0 | 1.31 |
| **surefire-reports TOTAL** | **7** | **0** | **0** | **0** | - |
| `com.infinitycorp.resto.InfrastructureIT` | 22 | 0 | 0 | 0 | 41.31 |
| `com.infinitycorp.resto.LoyaltyIdentityIT` | 10 | 0 | 0 | 0 | 13.96 |
| `com.infinitycorp.resto.LoyaltyIT` | 9 | 0 | 0 | 0 | 13.61 |
| `com.infinitycorp.resto.LoyaltyLifecycleIT` | 29 | 0 | 0 | 0 | 31.24 |
| `com.infinitycorp.resto.PartnerReservationsIT` | 32 | 0 | 0 | 0 | 35.85 |
| `com.infinitycorp.resto.PhaseTwoIT` | 6 | 0 | 0 | 0 | 14.9 |
| `com.infinitycorp.resto.SecurityRemediationIT` | 6 | 0 | 0 | 0 | 8.03 |
| `com.infinitycorp.resto.SessionSecurityIT` | 2 | 0 | 0 | 0 | 7.0 |
| `com.infinitycorp.resto.TenantMenuIT` | 9 | 0 | 0 | 0 | 8.42 |
| **failsafe-reports TOTAL** | **125** | **0** | **0** | **0** | - |

Sanitized logs: [maven-default-summary.log](evidence/maven-default-summary.log), [maven-dev-summary.log](evidence/maven-dev-summary.log).
