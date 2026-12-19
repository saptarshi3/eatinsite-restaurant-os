-- PostgreSQL SELECT FOR UPDATE requires UPDATE privilege, even when no values change.
-- Limit this grant to one column; runtime allocation amounts remain immutable after insertion.
GRANT UPDATE(id) ON bill_share TO resto_runtime;
