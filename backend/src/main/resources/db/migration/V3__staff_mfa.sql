-- MFA seeds are authenticated-encrypted; encryption keys remain outside PostgreSQL.
ALTER TABLE app_user ADD COLUMN mfa_secret TEXT;
ALTER TABLE app_user ADD COLUMN mfa_last_step BIGINT NOT NULL DEFAULT -1;
