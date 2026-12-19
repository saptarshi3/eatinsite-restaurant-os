# Implementation plan

Follow the separate phase/subphase checklists linked from PROJECT_CHECKLIST.md. Every subphase requires requirement review, implementation, code review, relevant unit/integration checks, build, fixes and rechecks, documentation/evidence update, then phase review before progression.

Current gate: Phase 0 infrastructure. Install/locate Java 21, Maven 3.9+ and Docker Desktop; validate compose; run backend mvn verify against real Testcontainers services; start PostgreSQL/Redis/MinIO; verify health and create the public/private storage buckets. Dependency versions and image availability must be validated. Do not advance to business modules before this passes.

Then implement Phase 1 in checklist order, keeping tenant-scoped contracts and negative tests beside every module. Publish OpenAPI and Bruno examples as actual endpoints become usable. Add typed adapters to existing stores only after backend contract tests pass. Never activate the demo payment simulation as live behaviour.

Proceed through Phase 2, Phase 3 and final gates. Missing credentials require explicit unavailable/sandbox provider boundaries, never invented payment success. Deployment and financial/privacy policy decisions require actual evidence and recorded policies. Keep feature statuses honest when tooling or providers block verification.
