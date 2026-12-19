-- Retain only DELETE operations used by application workflows.
REVOKE DELETE ON ALL TABLES IN SCHEMA public FROM resto_runtime;
GRANT DELETE ON bill_share_item,bill_share,push_subscription,session_loyalty_nomination,
 menu_category_translation,menu_item_translation TO resto_runtime;
REVOKE ALL ON dev_gateway_order FROM resto_runtime;
REVOKE CREATE ON SCHEMA public FROM PUBLIC,resto_runtime;
-- PostgreSQL privileges are additive: a PUBLIC TEMP grant cannot be denied to one member.
-- Schema owners retain the privileges they need for controlled migrations.
DO $$ BEGIN
 EXECUTE format('REVOKE TEMPORARY ON DATABASE %I FROM PUBLIC,resto_runtime',current_database());
 EXECUTE format('GRANT TEMPORARY ON DATABASE %I TO %I',current_database(),current_user);
END $$;
