# F.1A recovery — QR session and real menu

## Executive summary

The core F.1A product gate passed against a real Spring Boot instance with isolated PostgreSQL and Redis. An external QR link resolved the intended restaurant and table, occupied-table authentication enforced the join code, and the Antigravity interface displayed the actual restaurant menu with the correct prices and availability. Recovery fixed the online-event WebSocket leak and hardened guest credential acceptance. The complete frontend suite passed 114 tests and the TypeScript/production build succeeded.

**Final F.1A decision: PASS.** The original recovery decision was PARTIAL pending browser evidence. The subsequent final evidence closure on 21 December 2026 completed direct storage and network inspection, observed the closed-session browser feedback, and retained all three requested screenshots. Deployment approval and F.1B are outside this milestone.

## Starting state and repository protection

- Workspace `C:\Users\sapta\Desktop\infinitycorp`.
- Branch `codex/frontend-integration`, HEAD `527b0c5ac19a834ec8cdea1ec33c94ed98e34d81`, as expected. The main reference was `db4cd9a066b0ec2a9d29b34af0613cc1a54a904d`.
- Existing F.0 migration was uncommitted, including substantial React replacement and legacy frontend deletions. Existing F.1A work already implemented QR route resolution, guest-session and menu adapters, live read-only navigation, and a disposable proxy target. Recovery retained this implementation.
- The unrelated deletion of the root architecture handbook and untracked handoff/test result documents were preserved. No staged files. No commit, push, merge or reset.
- Final scoped Git diff for `backend/`, `docker-compose.dev.yml`, `.env.example`, `reference.md` and `project-outputs/` was empty. All 32 historical migration files matched the baseline and remained present. The frontend dependency lock remained at the pinned Antigravity baseline. Existing `.env` was left untouched.

## Files changed during recovery

Paths below are relative to `frontend/src/features/qr-ordering/`.

| File | Recovery change |
|---|---|
| `hooks/useOnlineStatus.ts` | Restrict reconnect to explicit mock mode while preserving online/offline state updates. |
| `hooks/useOnlineStatus.test.ts` | New tests for live no-reconnect and explicit mock reconnect. |
| `hooks/useVisibilityHeartbeat.ts` | Enforce mock-only activation inside the hook. |
| `lib/wsManager.ts` | Guard the connection entry point against live QR use. |
| `api/client.ts` | Reject missing/malformed guest credentials before scoped API requests; remove heartbeat from the live allowlist. |
| `api/liveContract.ts` | Validate the issued compact credential envelope and reject invalid scan/join success responses. |
| `api/endpoints.ts` | Only reuse an issued credential for the matching printed table token. |
| `api/liveContract.test.ts` | Expand actual API contract, isolation, expiry, no-fallback, and menu mapping regressions. |
| `store/sessionStore.ts` | Guard live session application and credential updates; clear invalid session state. |
| `store/sessionStore.test.ts` | Adapt session fixture to structurally valid synthetic credentials; retain storage and reset assertions. |

Reports changed in recovery are `docs/frontend-migration/F1A_IMPLEMENTATION_REPORT.md` and this file. The rest of the F.0/F.1A worktree predates recovery. Sanitized verification output is available locally under ignored `tmp/` as listed below.

## Realtime reconnect defect

The unconditionally mounted online-status hook attempted to reconnect in live mode on the browser `online` event. The regression test reproduced the behavior before the fix. After the change, the online status still changes but the live reconnect call is suppressed. Explicit mock mode retains the intended behavior. The hook, visibility heartbeat, `AppShell` call site, manager connection entry point and live API allowlist now enforce the scope consistently. Native STOMP integration is deferred.

## Backend contract and guest lifecycle

The adapter was reviewed against the checked-out OpenAPI and session/menu controller, service, filter and DTO implementation. The existing request contracts are preserved.

| Operation | Live contract |
|---|---|
| Scan printed table QR | `GET /api/public/t/{token}`, one encoded path segment. Optional issued session credential is only reused for the matching printed QR. |
| Join occupied table | `POST /api/public/t/{token}/join`, JSON body containing `code`. |
| Guest session state | `GET /api/session`, issued `X-Session-Token` header. |
| Guest menu | `GET /api/session/menu`, issued `X-Session-Token` header. |
| Share an authorized table code | `GET /api/session/join-code`, issued `X-Session-Token` header. |

The live adapter models successful scan outcomes and join-required/table-busy states from the backend. The printed QR token and issued guest credential have separate in-memory properties. Success requires an issued, structurally valid credential. Cryptographic validation remains the responsibility of the existing backend. The Zustand store has no credential persistence, purges the legacy QR session key from both browser storage mechanisms, and clears credentials on table change/page lifecycle cleanup. A 401 clears the matching active credential and opens expiry feedback. A delayed 401 from an earlier guest cannot clear the replacement session. Credentials are sent through the intended guest header. Theme preferences can still use local storage. No credential values appear in this report.

`App.tsx` redirects `/t/:token` to the existing Antigravity QR entry. Live navigation exposes the menu and home controls. `AppShell`, `GlobalOverlays`, `BottomNav`, `MenuPage`, `useMenuAndCart`, `menuHelpers`, `SessionLockBanner`, `HomePage` and `TableConnectSheet` keep the menu readable while disabling deferred operations. `env.ts` enables mock mode only when explicitly requested in development. Live API failures do not switch to mock data. `vite.config.ts` allows an explicit test proxy target.

## Menu mapping

The Zod adapter validates the actual category and dish DTOs, excludes inactive categories and mismatched category associations, converts integer paise to rupees, maps availability to sold-out state, and preserves backend dietary type, allergen, spice level and preparation fields when supplied. Unsafe or absent image URLs use existing fallback presentation. An empty menu is valid and error responses are surfaced. The restaurant menu query is keyed by the active session, and cart queries are disabled in live mode.

## Verification results

All commands ran from `frontend/`. Output was inspected after execution.

| Command | Passed | Failed | Errors | Skipped | Result |
|---|---:|---:|---:|---:|---|
| Focused Vitest run for `liveContract.test.ts`, `sessionStore.test.ts`, `useOnlineStatus.test.ts` | 19 | 0 | 0 | 0 | PASS, 3 files |
| `npm test` | 114 | 0 | 0 | 0 | PASS, 17 files |
| `npm run build` | — | — | — | — | PASS, `tsc -b && vite build`; Vite 34.45 seconds |

Important passing test cases include `maps a scanned table without confusing the printed code and guest credential`, `requires a join for an occupied session without issuing a guest credential`, `uses the documented join body and maps the resulting session`, `uses X-Session-Token and displays exact rupee prices and availability`, `does not fall back to public or mocked menu data on a live failure`, `clears the rejected session credential and opens expired-session feedback`, `keeps a newer session when an earlier menu request fails late`, `keeps unfinished cart requests outside the live integration slice`, `does not request a live menu with missing or malformed credentials`, and `updates the indicator, without reconnecting in live mode`. The storage regression and explicit mock reconnect test also passed. The full suite emitted a React Router StaticRouter warning in existing staff route guard tests; it did not cause a failure.

The production artifact scan found zero occurrences of seven known demo/mock markers (sample table and join-code strings, sample OTP hints, debug tool and mock-server identifiers) in emitted JavaScript/CSS/HTML. Reviewing the environment guard confirms mock mode is disabled in production. These are bounded artifact checks. A comprehensive dependency or secret audit remains outside scope.

Complete captured command output is in `tmp/f1a-recovery-focused.log`, `tmp/f1a-recovery-tests.log` and `tmp/f1a-recovery-build.log`. No Maven suite was rerun because backend code was outside scope; the existing backend was exercised via real HTTP.

## Disposable database and real HTTP evidence

The PostgreSQL container was uniquely named `f1a-postgres-1220`, with labeled disposable tmpfs storage and loopback port 15439, database `f1a`. Redis ran in `f1a-redis-1220`, also labeled and tmpfs-backed, on loopback port 16389. The Spring Boot instance used loopback port 18182, `Asia/Kolkata`, a separate migration identity and runtime identity `f1a_app`. The application log recorded successful Flyway validation (33 migrations reported) and runtime read/write and audit-denial checks PASS. There are 32 historical SQL migration files in source. Vite used port 15173 and an explicit proxy with mock mode disabled. Persistent development and production databases and Compose volumes were excluded.

The original boot attempt had a PostgreSQL timezone error. The recovery boot with the appropriate timezone succeeded. A direct synthetic menu insert initially returned previously cached results. The fixture restaurant's menu version was advanced using the existing versioning convention, and live retrieval subsequently returned all three expected items.

| Live scenario | Observed result |
|---|---|
| Valid table QR | Correct Cedar Bistro table 42, guest credential issued and distinct from printed token. |
| Occupied table | Join required, no credential issued. |
| Missing/incorrect join code | Rejected, HTTP 400. |
| Correct synthetic join code | Joined table 43. |
| Authenticated menu | Actual PostgreSQL records below, two available and one unavailable. |
| Tenant separation | The separate synthetic restaurant's dish did not appear. |
| Invalid printed QR | HTTP 404. |
| Menu with missing guest credential | HTTP 401. |
| Closed synthetic guest session | HTTP 401. |

Sanitized menu evidence, omitting authentication material:

| Dish | Backend paise | Display price | Available | Dietary/other data |
|---|---:|---:|---|---|
| F1A Cedar Soup | 12345 | ₹123.45 | Yes | VEG, 10 min |
| F1A Mango Dessert | 24950 | ₹249.50 | No | VEG, 10 min |
| F1A Pepper Egg | 18575 | ₹185.75 | Yes | EGG, spice 2, egg and milk allergens, 14 min |

Sanitized HTTP output is preserved in `tmp/f1a-recovery-http.log` and `tmp/f1a-recovery-http-retest.log`. Startup/identity verification is in `tmp/f1a-backend-kolkata.log`. All synthetic records existed solely in the disposable database. Cleanup stopped only the two identified test listeners and the two labeled disposable containers. A subsequent inventory found zero F.1A listeners and containers; the existing RustFS container remained running. No project Docker volumes were removed.

## Browser evidence

The in-app browser exercised the live UI. A valid external `/t/:token` link redirected through the entry screen and displayed `F1A Cedar Bistro · 42`. The recovered live menu displayed the three dishes in the table above, including exact rupee prices, the sold-out state and the egg dish's dietary/spice/preparation data. Add buttons were disabled for live browsing and the read-only message and Home/Menu navigation were visible. The earlier end-to-end browser run also observed the occupied table join prompt, incorrect join code feedback, successful join to table 43 and invalid QR error (`Unable to open table` / `Table not found`). Reload returned the user to the QR welcome screen, consistent with memory-only credentials.

During the initial recovery, direct storage and request-header inspection was unavailable through the in-app browser automation interface. A screenshot attempt did not yield a retained artifact, and the original browser tab was unavailable after the synthetic session closed. The direct HTTP closure test and expiry-modal state unit test passed at that time. These supplemental evidence gaps were subsequently closed in the real Brave browser as documented below.

## Security observations and remaining limitations

- Live client code and contract tests enforce the guest header, credential shape, scope allowlist, no fallback, session replacement safety and mock-only reconnect. The final closure additionally obtained direct browser evidence of the guest request header, storage keys, reload behavior and online-event socket exclusion.
- Existing production dependency audit reported nine vulnerabilities (four moderate, two high, three critical). The lockfile was preserved and a new dependency audit/remediation was outside scope.
- Payment, cart, ordering, billing, backend WebSocket/STOMP, camera scanning and later-phase integration remain deferred. The production release gate remains open.

## Final acceptance checklist

| Criterion | Result |
|---|---|
| Repository and backend preservation | PASS |
| Live QR/table resolution | PASS |
| Occupied-table join authentication and negative codes | PASS |
| Guest credential handling, storage regression and stale 401 protection | PASS |
| Live authenticated PostgreSQL-backed menu and exact pricing/availability | PASS |
| Tenant separation, invalid QR and closed guest session HTTP rejection | PASS |
| Live WebSocket reconnect suppression and explicit mock reconnect behavior | PASS |
| Live no-fallback and feature allowlist contract tests | PASS |
| Complete frontend tests, TypeScript and production artifact build | PASS |
| Live browser menu, join and invalid QR behavior | PASS |
| Direct browser storage inspection | PASS |
| Direct browser network-header and reconnect inspection | PASS |
| Actual closed-session browser expiry feedback | PASS |
| Three retained real screenshots | PASS |
| Deferred functionality | NOT IMPLEMENTED |

**Decision: PASS for F.1A, including the final browser evidence closure.** Stop at F.1A. Do not advance to F.1B automatically.

## Final evidence closure (21 December 2026)

This work was evidence-only. The existing production build from the earlier recovery was served unchanged, and no application source, backend functionality, dependency, migration, Compose configuration, existing database, or environment file was modified. The same branch and HEAD were verified, with no staged changes. The package lockfile SHA-256 was unchanged (`94CF05658A74B844B5A085C4FFB46D90EEF96585A7BA9507D8A5C84AD1039DAC`).

### Fresh isolated environment

| Resource | Observed configuration |
|---|---|
| PostgreSQL | `f1a-evidence-pg-1221`, PostgreSQL 16, database `f1a_evidence`, dedicated loopback port 15449, tmpfs-backed `/var/lib/postgresql/data`, labeled `infinitycorp.f1a=evidence-closure` |
| Redis | `f1a-evidence-redis-1221`, Redis 7, dedicated loopback port 16399, tmpfs-backed `/data`, persistence disabled, same isolation label |
| Spring Boot | Dedicated loopback port 18192, timezone `Asia/Kolkata`, separate generated migration and runtime identities, restricted actual runtime `f1a_evidence_app` |
| Frontend | Existing production `dist`, Vite preview on dedicated loopback port 15183, explicit backend proxy; mocks disabled |
| Test fixtures | F1A Evidence Bistro, table 42 free and table 43 occupied, one category and three dishes. Only synthetic rows in the disposable database. |

Container identities, tmpfs mounts and loopback port bindings were verified before fixture data was inserted. Spring Boot startup log (`tmp/f1a-evidence-backend.log`) recorded successful Flyway validation of 32 migrations and actual runtime read/write and audit-denial checks PASS. No existing development or production database was accessed. The two verified disposable containers and the two owned test listeners were stopped after evidence collection. Final inventory showed zero closure containers and zero closure listeners; the existing RustFS container remained running.

### A. Direct browser storage verification — PASS

Used a new Brave private browser window, the real external synthetic QR link, and the authenticated table-42 menu. The browser's Application panel directly inspected storage for the dedicated test origin.

| Storage type | Observed key names / result |
|---|---|
| Local Storage | `table-qr-theme` after choosing a distinct appearance setting. No legacy QR credential key or issued credential observed. |
| Session Storage | No populated key rows. |
| IndexedDB | DevTools reported `No IndexedDB detected`. |
| Cookies | No populated cookie-name rows in the origin's cookie table. |

Only key names were recorded, and no guest credential values were retained. Changing the theme independently created the preference key. Reload of the authenticated `/qr/menu` redirected to `/qr`, displaying `Scan your table QR code` with the previous menu unavailable. The selected dark appearance was still reflected when a later occupied-table QR was opened; a subsequent light appearance change worked while authenticated. The guest session did not survive reload.

### B. Direct browser network verification — PASS

The Brave Network panel recorded the application-origin requests during external QR resolution, menu browsing and an actual browser offline-to-online transition. The successful `GET /api/session/menu` request was inspected directly in its Request headers panel. The captured header name and comparisons were processed in memory with the credential value omitted.

| Actual observation | Result |
|---|---|
| `GET /api/public/t/[redacted]` | 200, correct synthetic table resolution. |
| First menu request | Canceled during page initialization. The subsequent menu GET completed successfully. |
| Successful `GET /api/session/menu` | 200 OK; `X-Session-Token` present, `Authorization` absent, no Bearer authentication observed in that request. |
| Credential separation | Issued header value had a compact three-part credential shape and differed from the printed QR token, compared in memory only. |
| Fresh unauthenticated staff refresh | `/api/auth/refresh` returned 401 during app initialization. The guest QR/menu flow completed successfully independently. |
| Cart, order, payment and bill traffic | Zero matching application API requests in the recorded live browsing/reconnect sequence. |
| Offline to online | DevTools network emulation displayed the app's offline message, returned to no throttling, and triggered a menu refetch. |
| Socket traffic | DevTools Socket filter displayed `0 / 29 requests` after restoring connectivity. No SockJS request observed in the recorded sequence. |

Raw HAR and header dumps were deliberately omitted to keep the synthetic guest credential out of evidence. The observations above were captured from the actual browser request and response panel and recorded in sanitized form.

### C. Expired-session browser feedback — PASS

1. Authenticated table 42 again after reload and confirmed its real menu was visible.
2. Keeping that exact Brave window open, a scoped fixture operation transitioned the synthetic `BROWSING` session to `CLOSED` in the verified disposable database. PostgreSQL returned `UPDATE 1`.
3. Clicking the actual Search menu control triggered another `GET /api/session/menu`. DevTools recorded the previous 200 response and the new `401 Unauthorized` response.
4. The screen redirected to `/qr` and displayed `Table session ended`, `Your dining session has expired or been closed by the restaurant`, and `Scan Table QR Again`.
5. Clicking the scan-again action returned to the welcome screen. Clicking Menu without rescanning remained at `/qr`, so the expired session no longer provided access to the menu.

This is an actual backend rejection and browser interaction. The earlier regression tests additionally cover active credential cleanup and stale-401 handling.

### D. Retained screenshots — PASS

The three PNG files are actual screenshots of the running production-preview UI captured from the private Brave browser. Browser chrome and extraneous margins were cropped to remove the printed QR URL and other browser details, and the captured JPEG bytes were converted to PNG. No application content was recreated or modified. All three PNGs were opened and visually checked.

| Evidence | Observation |
|---|---|
| [F1A_QR_ENTRY.png](evidence/F1A_QR_ENTRY.png) | Occupied table's real join prompt before any code was entered. |
| [F1A_LIVE_MENU.png](evidence/F1A_LIVE_MENU.png) | Authenticated occupied table 43, all three real dishes, exact prices ₹123.45, ₹185.75 and ₹249.50, sold-out state and read-only controls. Captured at 80% browser zoom to include all dishes. |
| [F1A_EXPIRED_SESSION.png](evidence/F1A_EXPIRED_SESSION.png) | Actual expiry sheet after the synthetic session was closed and a menu request returned 401. |

The first occupied-table fixture contained a digit excluded by the existing backend join-code validator and produced `Validation failed` in the browser. The fixture alone was corrected to a permitted synthetic code and a real join then succeeded, displaying table 43 and its menu. No application validation behavior changed. The earlier browser screenshot save dialog was inaccessible through native automation; the screenshots were ultimately retained directly from the actual browser-window captures. No credential values or authentication headers are visible in the retained images.

### E. Test preservation and final status

The last full frontend suite was executed on 21 December 2026 at 00:05 local time (log `tmp/f1a-recovery-tests.log`, 17 files, 114 passed, 0 failed, 0 skipped). The TypeScript and production build completed on the same date at 00:06 local time (log `tmp/f1a-recovery-build.log`, successful `tsc -b && vite build`). As this closure changed only reports and evidence images, no new `npm test` or `npm run build` run was needed. The actual prior build was used for browser closure verification. Existing dependency-audit findings (nine vulnerabilities) retain their prior unresolved status, and production release is outside this gate.

| Closure acceptance item | Result |
|---|---|
| Browser storage, independent theme and reload | PASS |
| Browser guest header, credential separation and exclusion of cart/order/payment/SockJS/socket traffic | PASS |
| Real closed-session menu HTTP 401, visible feedback and blocked continued access | PASS |
| Three actual retained and reviewed PNG screenshots | PASS |
| Repository, existing dependency lock, historical migrations and data preservation | PASS |
| Overall F.1A evidence closure | **PASS** |

F.1A is complete. No F.1B implementation, backend changes, deployment, commit, push or merge was performed.
