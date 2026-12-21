# F.1A — Live QR entry, guest authentication and menu

Approved scope: QR resolution, guest session authentication, memory-only credentials, backend restaurant menu, error handling and preservation of Antigravity UI. Cart, ordering, billing, payments and WebSocket integration are deferred. Backend source, infrastructure and existing data remain outside the change boundary.

## Implementation plan and acceptance checklist

- [ ] Add contract adapter tests for scan outcomes, join request, actual session token, menu mapping (paise, unavailable dishes, dietary data), errors and mock isolation.
- [ ] Adapt the existing QR API and store to use the actual response models and session header, separate printed QR token from the issued guest credential, preserve memory-only state and reject invalid session responses.
- [ ] Route `/t/:token` through the Antigravity entry screen; expose a read-only menu in live mode, preserving existing mock mode for explicit development use. Exclude order/payment/cart/WebSocket calls.
- [ ] Run focused and complete frontend tests, then production build.
- [ ] Verify against disposable PostgreSQL/Redis and existing Spring Boot backend using synthetic restaurant/table/menu fixtures and real backend HTTP calls. Test valid QR, correct table/menu, occupied join requirement, failed join, invalid QR and session rejection. Record actual results and UI evidence if available.

Execution authorized by user. Use current `codex/frontend-integration` working tree and leave unrelated files untouched. No deployment or push.

## Recovery execution and acceptance

The unchecked plan above is retained as the original planning record. The following table records the actual recovery outcome and the final evidence closure. The core live QR entry, guest authentication and database-backed menu gate passed. Recovery was initially PARTIAL pending direct browser inspection, actual expiry feedback and retained screenshots. Those gaps were closed on 21 December 2026. Overall F.1A verification is now **PASS**. No F.1B work began.

| Acceptance criterion | Status | Actual evidence |
|---|---|---|
| Preserve F.0/F.1A changes and backend checkpoint | PASS | Branch `codex/frontend-integration`, HEAD `527b0c5ac19a834ec8cdea1ec33c94ed98e34d81`; empty staged diff; backend, migration and Compose diffs empty. |
| Printed QR resolution and encoded path | PASS | `liveContract.test.ts`; real HTTP resolves F1A Cedar Bistro table 42; browser follows `/t/:token` and displays the corresponding menu. |
| Occupied table and guest authentication | PASS | Real HTTP requires join code and issues no credential before join; missing and incorrect codes rejected; valid synthetic code joins table 43; browser prompt, incorrect-code feedback and valid join observed. |
| Guest credentials separated, memory-only and safe expiry | PASS | `sessionStore.test.ts`, `liveContract.test.ts`; missing/malformed credential refusal, current-session 401 clears state, late 401 preserves newer session; browser reload returns to QR welcome. |
| Correct guest request header and no fallback | PASS | Contract tests assert guest header and failure behavior; direct live HTTP accepts authenticated menu and rejects missing/closed session; invalid QR returns 404. |
| Real restaurant menu, exact price, categories and availability | PASS | Browser and live HTTP show Cedar Soup ₹123.45 available, Mango Dessert ₹249.50 sold out, Pepper Egg ₹185.75 available; tenant-specific fixture and empty-menu/image/category tests. |
| Reconnect exclusion and strict feature allowlist | PASS | `useOnlineStatus.test.ts` proves both live no-reconnect and explicit mock reconnect; `AppShell`, heartbeat hook, API client and manager guards reviewed; cart rejection test passed. |
| Focused tests | PASS | 3 files, 19 passed, 0 failed, 0 errors, 0 skipped. |
| Full frontend suite | PASS | `npm test`, 17 files, 114 passed, 0 failed, 0 errors, 0 skipped. |
| TypeScript and production build | PASS | `npm run build` (`tsc -b && vite build`) succeeded; Vite built in 34.45s. Seven known demo/mock marker scans returned zero hits; production mock-mode guard checked. |
| Browser expiry error | PASS | On 21 December the verified disposable database closed table 42's active session while Brave remained open. The next real menu request returned 401. The browser displayed `Table session ended`, required rescanning and blocked menu access with the expired session. |
| Direct browser storage inspection | PASS | Brave Application panel showed only the theme preference key in Local Storage, empty populated Session Storage and cookie key lists, and no IndexedDB database. Reload returned to the QR welcome page. |
| Direct browser network inspection | PASS | Successful menu GET included `X-Session-Token`, no `Authorization` header; issued credential differed from printed QR. Actual offline-to-online transition and DevTools socket filter yielded 0/29 socket requests, with no cart/order/payment requests observed. |
| Three retained screenshots | PASS | Actual running application screenshots are in `evidence/F1A_QR_ENTRY.png`, `evidence/F1A_LIVE_MENU.png`, `evidence/F1A_EXPIRED_SESSION.png`. PNG format and content visually verified. |
| F.1B and other excluded features | NOT IMPLEMENTED | Live routes/API restricted to F.1A; no backend changes or commits. |

Complete evidence, changed-file inventory, limitations and test log locations are in [F1A_QR_SESSION_MENU_REPORT.md](F1A_QR_SESSION_MENU_REPORT.md).

## Final evidence closure

A fresh, isolated, tmpfs-backed PostgreSQL/Redis environment was established with distinct loopback ports and synthetic F1A restaurant, tables and menu. The unchanged backend started under the restricted `f1a_evidence_app` runtime login and verified its privileges. The previously built production frontend was served as a preview, and the four pending evidence items above were verified in a real Brave private window. The two owned test listeners and labeled disposable containers were stopped and their removal verified. No existing data or environment configuration was modified.

The `npm test` result (114/114, 17 files) from 21 December 2026 at 00:05 local time and production build result from 00:06 local time remain the latest executions. The evidence-only task changed this report, the detailed recovery report, and the three PNG files. No source, lockfile, dependency, or build configuration changes required rerunning tests or build. The previous nine dependency findings remain outstanding.

**Final decision: PASS for F.1A evidence closure.** No commit, push, merge or deployment was made. Stop at F.1A.
