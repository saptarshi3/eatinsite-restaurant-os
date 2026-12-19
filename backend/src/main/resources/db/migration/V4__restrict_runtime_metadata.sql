-- Runtime accounts must never modify migration ownership/history.
REVOKE ALL ON flyway_schema_history, schema_marker FROM resto_runtime;
