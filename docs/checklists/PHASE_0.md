# Phase 0 checklist

Each row is a separate subphase gate. Planned paths are not claims that features exist.

| ID | Task | Status | Files | Required tests | Actual evidence | Remaining issue |
| --- | --- | --- | --- | --- | --- | --- |
| 0.1 | Repository/reference audit and architecture | DONE | docs/PROJECT_AUDIT.md; docs/ARCHITECTURE.md | Route/type/store/scanner inspection | Repository/PDF inspection, route/type/store/scanner review and frontend 67 tests/build passed | No remaining audit issue; runtime is a separate gate |
| 0.2 | Infrastructure and application bootstrap | BLOCKED | backend/; docker-compose.dev.yml | mvn verify; compose config; service readiness; MinIO buckets | Files created; execution unavailable | Java, Maven and Docker absent from PATH; runtime gate not passed |
