CREATE TABLE invoice_archive (
 receipt_token VARCHAR(64) PRIMARY KEY, restaurant_id UUID NOT NULL REFERENCES restaurant(id),
 bill_id UUID NOT NULL, invoice_no VARCHAR(30) NOT NULL, document JSONB NOT NULL,
 payment_snapshot JSONB NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 FOREIGN KEY(restaurant_id,bill_id) REFERENCES bill(restaurant_id,id));
CREATE TABLE bill_revision (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(), restaurant_id UUID NOT NULL REFERENCES restaurant(id),
 bill_id UUID NOT NULL, opened_by UUID NOT NULL, reason VARCHAR(300) NOT NULL CHECK(length(trim(reason))>0),
 status VARCHAR(30) NOT NULL DEFAULT 'OPEN' CHECK(status IN ('OPEN','REVIEWED_NO_CHANGE','ACCOUNTING_REVIEW_REQUIRED')),
 original_total_paise BIGINT NOT NULL, original_received_paise BIGINT NOT NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),closed_at TIMESTAMPTZ,
 FOREIGN KEY(restaurant_id,bill_id) REFERENCES bill(restaurant_id,id),
 FOREIGN KEY(restaurant_id,opened_by) REFERENCES app_user(restaurant_id,id), UNIQUE(restaurant_id,id));
CREATE UNIQUE INDEX uq_open_revision ON bill_revision(bill_id) WHERE status='OPEN';
CREATE TABLE revision_entry (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),restaurant_id UUID NOT NULL,revision_id UUID NOT NULL,
 proposed_delta_paise BIGINT NOT NULL,reason VARCHAR(300) NOT NULL CHECK(length(trim(reason))>0),
 actor_id UUID NOT NULL,created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 FOREIGN KEY(restaurant_id,revision_id) REFERENCES bill_revision(restaurant_id,id),
 FOREIGN KEY(restaurant_id,actor_id) REFERENCES app_user(restaurant_id,id));
CREATE FUNCTION protect_financial_history() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'Financial history is immutable'; END $$;
CREATE TRIGGER immutable_invoice_archive BEFORE UPDATE OR DELETE OR TRUNCATE ON invoice_archive FOR EACH STATEMENT EXECUTE FUNCTION protect_financial_history();
CREATE TRIGGER immutable_revision_entry BEFORE UPDATE OR DELETE OR TRUNCATE ON revision_entry FOR EACH STATEMENT EXECUTE FUNCTION protect_financial_history();
GRANT SELECT,INSERT ON invoice_archive,revision_entry TO resto_runtime;
GRANT SELECT,INSERT,UPDATE ON bill_revision TO resto_runtime;
