# Security remediation implementation checkpoint

Assignment IN PROGRESS. Backend handoff PARTIAL. Frontend integration FAIL. Production readiness NOT CERTIFIED.

## Baseline and controlled implementation plan

Branch main has no commit (HEAD is unborn). All repository roots were untracked before work. Preserve current work with evidence/baseline-hashes.json, covering source, historical V1-V31 migrations, frontend, original audit and previous reports. Read the complete 76-page audit text and original PoC README; disposable PostgreSQL/Redis only. Persistent services and .env were not accessed for state-changing tests.

Implement batches in requested order: session/payment integrity; abuse limits/cache/partner ownership; reviewed fresh-install baseline and restricted grants; targeted frontend and headers; complete regressions, original PoCs and final evidence. The other 53 findings remain deferred, including SEC-008/009 and SEC-011 through SEC-020.

## Current implementation

SEC-001: actual seating closes the earlier empty BROWSING/RESERVED session as retained history and creates a fresh session ID and join code. Existing HTTP session checks and WebSocket checks reject the closed visit. Existing OCCUPIED sessions and sessions with orders cannot be replaced by seating. This deliberately changes guest-session identity at staff seating; legitimate diners must join the fresh visit. No migration required. Original PoC and full HTTP/concurrency/isolation matrix remain pending.

SEC-002: TableReleasePayments is the shared release eligibility service called by SessionService.free. It blocks CREATED/PENDING payments, captured-unallocated money, unresolved refunds, and successful/refunded payments outside paid cleaning. BillingService.writeOff delegates payment eligibility to the same release path while independently rejecting paid write-off. Session and bill locks retain serialization with checkout/capture paths. Full concurrency and endpoint PoCs remain pending.

No finding is closed. No full Maven profiles, frontend verification, provider operations, production deployment or original PoC retests have been completed in this run.
