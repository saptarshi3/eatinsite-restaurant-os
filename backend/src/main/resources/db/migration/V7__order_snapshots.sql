ALTER TABLE order_item ADD COLUMN prices_include_tax BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE order_item DROP CONSTRAINT order_item_status_check;
ALTER TABLE order_item ADD CONSTRAINT order_item_status_check CHECK(status IN ('PLACED','ACCEPTED','PREPARING','READY','SERVED','CANCELLED'));
ALTER TABLE order_item ADD COLUMN cancellation_reason VARCHAR(300);
ALTER TABLE customer_order ADD COLUMN cancellation_reason VARCHAR(300);
ALTER TABLE table_session ADD COLUMN cart_version BIGINT NOT NULL DEFAULT 0;
