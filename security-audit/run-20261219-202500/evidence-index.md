# Evidence & Artifact Index — InfinityCorp Resto Audit (`run-20261219-202500`)

**Canonical Findings:** 68 (`SEC-001`–`SEC-068`), reconciled from 94 raw findings across static, DB/infra, frontend, and dynamic streams.  
**Pre-Report Integrity Check:** 879/879 SHA-256 baseline files matched (`0` modified, `0` deleted, `0` extra files outside `security-audit/run-20261219-202500/`).

---

## 1. Finding-to-Evidence Traceability Table (`SEC-001`–`SEC-068`)

| ID | Severity | Status | Source IDs | Static File & Lines | Dynamic Test IDs | PoC Reference |
|---|---|---|---|---|---|---|
| `SEC-001` | High | CONFIRMED | `AUTH-001, DYN-002` | `backend/src/main/java/com/infinitycorp/resto/sessions/service/SessionService.java` (L22-38, 40-48) | AUTH-001-PREHIJACK:FAIL | poc/run_dynamic_nondev.py; poc/run_dynamic_dev.py |
| `SEC-002` | High | CONFIRMED | `BIZ-001, DYN-003` | `backend/src/main/java/com/infinitycorp/resto/sessions/service/SessionService.java` (L50-64) | BIZ-001-FREE-PENDING:FAIL | poc/run_dynamic_nondev.py; poc/run_dynamic_dev.py |
| `SEC-003` | High | CONFIRMED | `BIZ-002, DYN-004` | `backend/src/main/java/com/infinitycorp/resto/menu/service/MenuLocalization.java` (L54-63) | BIZ-002-LOCALE-V2:FAIL, BIZ-002-SUGGEST:PASS | poc/run_dynamic_nondev.py; poc/run_dynamic_dev.py |
| `SEC-004` | High | CONFIRMED | `BIZ-003, AUTH-007, DYN-005` | `backend/src/main/java/com/infinitycorp/resto/staff/service/OnboardingService.java` (L26, 29-37, 39-51) | BIZ-003-OTPINV:FAIL, BIZ-003-PRECAP:FAIL | poc/run_dynamic_nondev.py; poc/run_dynamic_dev.py |
| `SEC-005` | High | CONFIRMED | `BIZ-005, DYN-006` | `backend/src/main/java/com/infinitycorp/resto/partner/ReservationLifecycle.java` (L20-27, 38) | BIZ-005-XPARTNER:FAIL | poc/run_dynamic_nondev.py; poc/run_dynamic_dev.py |
| `SEC-006` | High | CONFIRMED | `INF-001, DYN-007` | `backend/src/main/resources/db/migration/V2__core_schema.sql` (L251) | DB-V2-PREEXIST:FAIL, DB-V2-NONSUPER:FAIL | poc/run_dynamic_nondev.py; poc/run_dynamic_dev.py |
| `SEC-007` | High | CONFIRMED | `INF-002, DYN-008` | `backend/src/main/resources/db/migration/V2__core_schema.sql` (L253-254) | DB-RT-GRANTS:FAIL | poc/run_dynamic_nondev.py; poc/run_dynamic_dev.py |
| `SEC-008` | High | LIKELY | `BIZ-004` | `backend/src/main/java/com/infinitycorp/resto/billing/service/OnlinePayments.java` (L14-22) | Static / review only | — |
| `SEC-009` | High | LIKELY | `BIZ-007` | `backend/src/main/java/com/infinitycorp/resto/orders/service/KitchenService.java` (L14) | Static / review only | — |
| `SEC-010` | High | LIKELY | `FE-001` | `frontend/public/debug-overflow.html (copied to frontend/dist/debug-overflow.html)` (L8-10, 11-33) | Static / review only | — |
| `SEC-011` | Medium | CONFIRMED | `AUTH-002, BIZ-016, DYN-017` | `backend/src/main/java/com/infinitycorp/resto/sessions/service/GuestAuthenticationFilter.java` (L13-17) | AUTH-002-HEARTBEAT:FAIL | poc/run_dynamic_nondev.py; poc/run_dynamic_dev.py |
| `SEC-012` | Medium | CONFIRMED | `AUTH-003, DYN-009` | `backend/src/main/java/com/infinitycorp/resto/auth/service/AuthService.java` (L59-64) | AUTH-003-LOGOUT:FAIL | poc/run_dynamic_nondev.py; poc/run_dynamic_dev.py |
| `SEC-013` | Medium | CONFIRMED | `AUTH-004, BIZ-014, DYN-010` | `backend/src/main/java/com/infinitycorp/resto/sessions/service/QrScanFacade.java` (L8-9) | AUTH-004-JOIN-DOS:FAIL | poc/run_dynamic_nondev.py; poc/run_dynamic_dev.py |
| `SEC-014` | Medium | CONFIRMED | `BIZ-006, DYN-013` | `backend/src/main/java/com/infinitycorp/resto/reports/ReportService.java` (L30) | BIZ-006-CSV:FAIL | poc/run_dynamic_nondev.py; poc/run_dynamic_dev.py |
| `SEC-015` | Medium | CONFIRMED | `BIZ-009, DYN-011` | `backend/src/main/java/com/infinitycorp/resto/orders/service/OrderService.java` (L19-21) | BIZ-009-IDEM:FAIL | poc/run_dynamic_nondev.py; poc/run_dynamic_dev.py |
| `SEC-016` | Medium | CONFIRMED | `BIZ-010, DYN-015` | `backend/src/main/java/com/infinitycorp/resto/loyalty/LoyaltyPolicy.java` (L15-21, 31-36) | BIZ-010-LOY-EXP:FAIL, BIZ-010-SETTLE:FAIL | poc/run_dynamic_nondev.py; poc/run_dynamic_dev.py |
| `SEC-017` | Medium | CONFIRMED [PRODUCT GAP] | `BIZ-011, DYN-012` | `backend/src/main/java/com/infinitycorp/resto/billing/service/BillingService.java` (L32-35) | BIZ-011-DISCOUNT:FAIL | poc/run_dynamic_nondev.py; poc/run_dynamic_dev.py |
| `SEC-018` | Medium | CONFIRMED | `BIZ-012, DYN-016` | `backend/src/main/java/com/infinitycorp/resto/billing/service/OnlinePayments.java` (L25-45) | BIZ-012-OVERWRITE:FAIL | poc/run_dynamic_nondev.py; poc/run_dynamic_dev.py |
| `SEC-019` | Medium | CONFIRMED | `BIZ-013, DYN-014` | `backend/src/main/java/com/infinitycorp/resto/billing/service/ReceiptPdf.java` (L10-20) | BIZ-013-PDF-EMOJI:FAIL | poc/run_dynamic_nondev.py; poc/run_dynamic_dev.py |
| `SEC-020` | Medium | CONFIRMED | `DYN-001` | `frontend/package.json; frontend/package-lock.json` (LdevDependencies (vite, vitest)) | Static / review only | — |
| `SEC-021` | Medium | CONFIRMED | `DYN-001` | `frontend/package.json; frontend/package-lock.json` (Ldependencies.react-router-dom) | SCA-NPM-AUDIT:FAIL | poc/run_dynamic_nondev.py; poc/run_dynamic_dev.py |
| `SEC-022` | Medium | CONFIRMED | `INF-003, FE-002, DYN-020` | `backend/src/main/java/com/infinitycorp/resto/config/SecurityConfig.java; frontend/index.html` (LSecurityConfig.java:24-75; frontend/index.html:1-14) | HDR-01:PARTIAL | poc/run_dynamic_nondev.py; poc/run_dynamic_dev.py |
| `SEC-023` | Medium | LIKELY | `AUTH-005` | `backend/src/main/java/com/infinitycorp/resto/auth/service/PasswordLinks.java` (L15-23, 29-33) | Static / review only | — |
| `SEC-024` | Medium | LIKELY | `AUTH-006, INF-011` | `backend/src/main/java/com/infinitycorp/resto/auth/service/StaffMfa.java` (L33-36) | Static / review only | — |
| `SEC-025` | Medium | LIKELY | `AUTH-008` | `backend/src/main/java/com/infinitycorp/resto/realtime/SocketAuth.java` (L21-39) | Static / review only | — |
| `SEC-026` | Medium | LIKELY | `BIZ-008` | `backend/src/main/java/com/infinitycorp/resto/billing/service/OnlinePayments.java` (L24) | Static / review only | — |
| `SEC-027` | Medium | LIKELY | `BIZ-015` | `backend/src/main/resources/application.yml` (L32-33) | Static / review only | — |
| `SEC-028` | Medium | LIKELY | `BIZ-017` | `backend/src/main/java/com/infinitycorp/resto/staff/service/TurnstileCaptcha.java; backend/src/main/resources/application.yml` (LTurnstileCaptcha.java:6-13; application.yml:7-11) | Static / review only | — |
| `SEC-029` | Medium | LIKELY | `FE-004` | `frontend/src/layouts/OwnerLayout.tsx, frontend/src/pages/auth/DemoGate.tsx, frontend/src/api/client.ts` (LOwnerLayout.tsx:447-450; DemoGate.tsx:9; client.ts:330) | Static / review only | — |
| `SEC-030` | Medium | LIKELY | `INF-005` | `backend/src/main/resources/db/migration/V2__core_schema.sql` (L199-209) | Static / review only | — |
| `SEC-031` | Medium | LIKELY | `INF-006` | `backend/src/main/resources/db/migration/V2__core_schema.sql` (L171-186) | Static / review only | — |
| `SEC-032` | Medium | LIKELY | `INF-007` | `backend/src/main/java/com/infinitycorp/resto/common/StorageService.java` (L25-32) | Static / review only | — |
| `SEC-033` | Medium | LIKELY | `INF-008` | `backend/src/main/java/com/infinitycorp/resto/common/StorageService.java` (L19-24) | Static / review only | — |
| `SEC-034` | Medium | LIKELY | `INF-010` | `backend/src/main/java/com/infinitycorp/resto/sessions/service/GuestTokens.java` (L11) | Static / review only | — |
| `SEC-035` | Medium | LIKELY | `INF-013` | `backend/src/main/java/com/infinitycorp/resto/common/AuditService.java` (L10-25) | Static / review only | — |
| `SEC-036` | Medium | POTENTIAL | `BIZ-018` | `backend/src/main/java/com/infinitycorp/resto/billing/service/PaymentReconciliation.java` (L9-14) | Static / review only | — |
| `SEC-037` | Medium | POTENTIAL | `FE-003` | `frontend/src/features/live/LiveTools.tsx, frontend/src/features/live/LiveDining.tsx` (LLiveTools.tsx:13,17; LiveDining.tsx:1409-1415) | Static / review only | — |
| `SEC-038` | Medium | POTENTIAL | `FE-005` | `frontend/src/pages/auth/Login.tsx, frontend/src/pages/waiter/WaiterOnboarding.tsx, frontend/src/features/live/LiveTools.tsx` (LLogin.tsx:13; WaiterOnboarding.tsx:29; LiveTools.tsx:14; App.tsx:66-68) | Static / review only | — |
| `SEC-039` | Medium | POTENTIAL | `FE-006` | `frontend/src/features/live/LiveDining.tsx` (L66, 141-146, 152-160) | Static / review only | — |
| `SEC-040` | Medium | POTENTIAL | `INF-004` | `backend/src/main/resources/db/migration/V26__loyalty_account_lock.sql` (L3-11) | DB-SECDEF:PASS | poc/run_dynamic_nondev.py; poc/run_dynamic_dev.py |
| `SEC-041` | Medium | POTENTIAL | `INF-012` | `backend/pom.xml` (L9-10) | Static / review only | — |
| `SEC-042` | Medium | POTENTIAL [PRODUCT GAP] | `INF-014, AUTH-014` | `backend/src/main/resources/application-dev.yml` (L1-11) | AUTH-MFA-01:PASS | poc/run_dynamic_nondev.py; poc/run_dynamic_dev.py |
| `SEC-043` | Low | CONFIRMED | `AUTH-009` | `backend/src/main/java/com/infinitycorp/resto/tables/service/TableService.java` (L25) | AUTH-009-QR-ROT:PARTIAL | poc/run_dynamic_nondev.py; poc/run_dynamic_dev.py |
| `SEC-044` | Low | CONFIRMED | `BIZ-020, DYN-019, FE-011` | `backend/src/main/java/com/infinitycorp/resto/billing/gateway/ConfiguredGateway.java; backend/src/main/java/com/infinitycorp/resto/billing/api/OnlinePaymentController.java; frontend/src/features/phase2/GuestPayment.tsx` (LConfiguredGateway.java:38; OnlinePaymentController.java:16; GuestPayment.tsx:11) | BIZ-020-SIM-FLIP:FAIL | poc/run_dynamic_nondev.py; poc/run_dynamic_dev.py |
| `SEC-045` | Low | CONFIRMED [PRODUCT GAP] | `BIZ-021, DYN-018` | `backend/src/main/java/com/infinitycorp/resto/orders/service/OrderService.java` (L46-54, 71-75) | BIZ-021-CANCEL:FAIL | poc/run_dynamic_nondev.py; poc/run_dynamic_dev.py |
| `SEC-046` | Low | LIKELY [PRODUCT GAP] | `AUTH-010` | `backend/src/main/java/com/infinitycorp/resto/auth/service/StaffJwt.java` (L14-16) | Static / review only | — |
| `SEC-047` | Low | LIKELY | `AUTH-012` | `backend/src/main/java/com/infinitycorp/resto/billing/service/BillingService.java` (L29, 39, 41, 42, 50, 51, 52, 65, 73) | IDOR-10:PARTIAL | poc/run_dynamic_nondev.py; poc/run_dynamic_dev.py |
| `SEC-048` | Low | LIKELY | `AUTH-013, INF-009` | `backend/src/main/java/com/infinitycorp/resto/config/SecurityConfig.java` (L37-43) | PATH-NORM-01:PASS, PATH-NORM-02:PASS, PATH-NORM-03:PASS, PATH-NORM-04:PASS, PATH-NORM-05:PASS | poc/run_dynamic_nondev.py; poc/run_dynamic_dev.py |
| `SEC-049` | Low | LIKELY | `BIZ-019` | `backend/src/main/java/com/infinitycorp/resto/billing/service/RefundService.java` (L30) | Static / review only | — |
| `SEC-050` | Low | LIKELY | `BIZ-022` | `backend/src/main/java/com/infinitycorp/resto/realtime/PushDelivery.java` (L17-34) | Static / review only | — |
| `SEC-051` | Low | LIKELY [PRODUCT GAP] | `BIZ-023` | `backend/src/main/java/com/infinitycorp/resto/partner/Reservations.java` (L36-46) | Static / review only | — |
| `SEC-052` | Low | LIKELY | `BIZ-024` | `backend/src/main/java/com/infinitycorp/resto/reports/ReportController.java` (L10) | Static / review only | — |
| `SEC-053` | Low | LIKELY | `FE-007` | `frontend/src/features/phase2/GuestPayment.tsx, frontend/src/pages/waiter/WaiterOnboarding.tsx, frontend/src/index.css` (LGuestPayment.tsx:5; WaiterOnboarding.tsx:57; index.css:1) | Static / review only | — |
| `SEC-054` | Low | LIKELY | `FE-008` | `frontend/src/pages/waiter/WaiterOnboarding.tsx, frontend/src/data/seed.ts, frontend/dist/assets/index-BfAp6W8C.js` (LWaiterOnboarding.tsx:157; seed.ts:26-27) | Static / review only | — |
| `SEC-055` | Low | LIKELY | `FE-009` | `frontend/src/features/phase2/realtime.tsx, PushOptIn.tsx, ReportsLive.tsx, LiveTools.tsx, WaiterOnboarding.tsx, Menu.tsx` (Lrealtime.tsx:16,20; PushOptIn.tsx:5; ReportsLive.tsx:8; LiveTools.tsx:21; WaiterOnboarding.tsx:53,233; Menu.tsx:251) | Static / review only | — |
| `SEC-056` | Low | LIKELY | `INF-015` | `backend/src/main/resources/db/migration/V2__core_schema.sql` (L11) | Static / review only | — |
| `SEC-057` | Low | LIKELY | `INF-016` | `backend/src/main/resources/db/migration/V2__core_schema.sql` (L45-198) | Static / review only | — |
| `SEC-058` | Low | LIKELY | `INF-017, INF-023` | `docker-compose.dev.yml` (L1-49) | Static / review only | — |
| `SEC-059` | Low | LIKELY | `INF-018` | `backend/src/main/java/com/infinitycorp/resto/staff/service/OnboardingService.java` (L28, 32) | Static / review only | — |
| `SEC-060` | Low | LIKELY | `INF-019` | `backend/src/main/java/com/infinitycorp/resto/common/StorageService.java` (L33-49) | Static / review only | — |
| `SEC-061` | Low | LIKELY | `INF-020` | `backend/src/main/java/com/infinitycorp/resto/common/ApiExceptionHandler.java` (L23-27) | Static / review only | — |
| `SEC-062` | Low | POTENTIAL [PRODUCT GAP] | `AUTH-011` | `backend/src/main/java/com/infinitycorp/resto/config/SecurityConfig.java` (L58) | Static / review only | — |
| `SEC-063` | Informational | CONFIRMED | `IDOR-10` | `backend/src/main/java/com/infinitycorp/resto/billing/service/FinancialHistory.java` (L24-25) | Static / review only | — |
| `SEC-064` | Informational | LIKELY | `AUTH-015` | `backend/src/main/java/com/infinitycorp/resto/config/WebSocketConfig.java` (L17-19) | Static / review only | — |
| `SEC-065` | Informational | LIKELY [PRODUCT GAP] | `BIZ-025` | `backend/src/main/java/com/infinitycorp/resto/service/service/CustomerHelpService.java` (L10-13) | Static / review only | — |
| `SEC-066` | Informational | LIKELY | `INF-021` | `backend/src/main/resources/db/migration/V2__core_schema.sql` (L211-244) | Static / review only | — |
| `SEC-067` | Informational | LIKELY [PRODUCT GAP] | `INF-022` | `backend/src/main/java/com/infinitycorp/resto/billing/service/FinancialHistory.java` (L14) | Static / review only | — |
| `SEC-068` | Informational | POTENTIAL | `FE-010` | `frontend/src/components/common/LiveSession.tsx, frontend/src/api/client.ts` (LLiveSession.tsx:25-49; client.ts:33,48,342) | Static / review only | — |

---

## 2. Supporting Audit Evidence Summary

- **Flyway Migrations V1–V31 Review:** 31 migrations + `R__demo_seed.sql` + `backend/ops/runtime-role.sql` reviewed line-by-line; fresh-cluster V1–V31, second-DB V2 crash (`42710`), non-superuser V2 failure, runtime immutability, DDL denial, and 7 `SECURITY DEFINER` functions verified dynamically. See `Security_Audit_Report.pdf` Section 15.
- **Redacted Secrets & Credential Hygiene Scan:**
  - Working tree: 416 text files scanned — **0 real secrets** (4 non-secret hits: 1 `otpauth://` URL template, 1 gated placeholder fallback tracked in `SEC-034`, 2 synthetic `*IT.java` test constants).
  - Git history: root repo has 0 commits; `frontend/.git` (2 commits, 23,559 diff lines) — **0 secret hits**.
  - `.env`: inspected key names and lengths only (22 variables; properly gitignored); zero values read or printed.
  - Automated audit-artifact redaction check across 58 generated output files: **0 JWTs, 0 AWS/Razorpay/GitHub keys, 0 PEMs, 0 real secret assignments, 0 unredacted phones/emails**.
- **Endpoint Inventory & Reconciliation:** `141/141` Spring controller endpoints reconciled against OpenAPI specification across 28 controllers (`11` semantic/contract mismatches documented).
- **Dynamic Test Suite:** `103` bounded checks (`76 PASS`, `22 FAIL`, `3 PARTIAL`, `2 NOT TESTED`) executed against isolated loopback containers (`non-dev :18080`, `dev :18081`).
- **Dependency Supply Chain:** `npm audit` against temp frontend copy (`284` dependencies: `56` prod, `229` dev, `50` optional) — `8` vulnerable packages (`3 critical`, `1 high`, `4 moderate`, strictly split into dev-only `SEC-020` vs runtime `SEC-021`); `173` backend JARs in `BOOT-INF/lib` inventoried statically.

---

## 3. PoC Scripts & Deliverable Files

| Path (relative to `security-audit/run-20261219-202500/`) | Purpose |
|---|---|
| `Security_Audit_Report.pdf` | Final 20-section publication-grade audit report |
| `findings.json` | Canonical verified dataset (`SEC-001`–`SEC-068`) |
| `coverage-matrix.csv` | Unified Category A–O + 141 Endpoint coverage CSV |
| `environment-manifest.md` | Environment, Docker lifecycle, tool matrix, git/Docker snapshots |
| `evidence-index.md` | This traceability & redaction summary index |
| `README.md` | Overview, safe rerun guide, disclaimer |
| `poc/run_dynamic_nondev.py` | Loopback-guarded non-dev dynamic suite |
| `poc/run_dynamic_dev.py` | Loopback-guarded dev dynamic suite |
| `poc/README.md` | PoC safety guard & usage guide |
