-- Phase 0 marker only. Business schema follows after the infrastructure smoke test.
CREATE TABLE schema_marker (
    version INTEGER PRIMARY KEY,
    installed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
INSERT INTO schema_marker(version) VALUES (1);
