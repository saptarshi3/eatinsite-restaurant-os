-- Administrative provisioning after schema migrations. Does not create login credentials.
-- Refuse unsafe existing role attributes instead of silently changing role identity.
DO $$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='resto_runtime') THEN
  CREATE ROLE resto_runtime NOLOGIN;
 END IF;
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='resto_runtime' AND
   (rolsuper OR rolcreaterole OR rolcreatedb OR rolreplication OR rolbypassrls OR rolcanlogin)) THEN
  RAISE EXCEPTION 'resto_runtime has unsafe attributes; administrator review required';
 END IF;
 IF EXISTS (SELECT 1 FROM pg_auth_members WHERE member=(SELECT oid FROM pg_roles WHERE rolname='resto_runtime')) THEN
  RAISE EXCEPTION 'resto_runtime has inherited memberships; administrator review required';
 END IF;
END $$;
GRANT USAGE ON SCHEMA public TO resto_runtime;
GRANT SELECT, INSERT, UPDATE ON restaurant,app_user,staff_registration,password_token,refresh_token,dining_table,waiter_assignment,table_session,menu_category,menu_item,customer_order,order_item,service_request,bill,payment TO resto_runtime;
GRANT SELECT, INSERT ON audit_log TO resto_runtime;
REVOKE UPDATE, DELETE, TRUNCATE ON audit_log FROM resto_runtime;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO resto_runtime;

-- Migration bookkeeping belongs only to the migration identity.
REVOKE ALL ON flyway_schema_history, schema_marker FROM resto_runtime;

-- V32 is authoritative for the complete forward privilege remediation.
-- Run normal Flyway migrations first. This provisioning script must not restore old DELETE grants.
REVOKE DELETE ON ALL TABLES IN SCHEMA public FROM resto_runtime;
GRANT DELETE ON bill_share_item,bill_share,push_subscription,session_loyalty_nomination,menu_category_translation,menu_item_translation TO resto_runtime;
REVOKE ALL ON dev_gateway_order FROM resto_runtime;
REVOKE CREATE ON SCHEMA public FROM PUBLIC,resto_runtime;
