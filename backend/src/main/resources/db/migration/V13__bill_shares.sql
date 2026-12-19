CREATE TABLE bill_share (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),restaurant_id UUID NOT NULL,bill_id UUID NOT NULL,
 payer_label VARCHAR(60) NOT NULL,mode VARCHAR(10) NOT NULL CHECK(mode IN ('ITEM','AMOUNT')),
 amount_paise BIGINT NOT NULL CHECK(amount_paise>0),tax_paise BIGINT NOT NULL CHECK(tax_paise>=0),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),UNIQUE(restaurant_id,id),UNIQUE(bill_id,payer_label),
 FOREIGN KEY(restaurant_id,bill_id) REFERENCES bill(restaurant_id,id));
ALTER TABLE order_item ADD CONSTRAINT uq_order_item_tenant UNIQUE(restaurant_id,id);
CREATE TABLE bill_share_item (
 restaurant_id UUID NOT NULL,bill_id UUID NOT NULL,share_id UUID NOT NULL,item_id UUID NOT NULL,
 PRIMARY KEY(bill_id,item_id),
 FOREIGN KEY(restaurant_id,bill_id) REFERENCES bill(restaurant_id,id),
 FOREIGN KEY(restaurant_id,share_id) REFERENCES bill_share(restaurant_id,id),
 FOREIGN KEY(restaurant_id,item_id) REFERENCES order_item(restaurant_id,id));
ALTER TABLE payment ADD COLUMN share_id UUID;
ALTER TABLE payment ADD CONSTRAINT fk_payment_share FOREIGN KEY(restaurant_id,share_id) REFERENCES bill_share(restaurant_id,id);
GRANT SELECT,INSERT,DELETE ON bill_share,bill_share_item TO resto_runtime;
