-- Core schema from guide chapter 7; V1 marker is preserved.
CREATE EXTENSION IF NOT EXISTS btree_gist;   -- needed in phase 3 for reservation overlap
CREATE TABLE restaurant (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(150) NOT NULL,
  gstin VARCHAR(15),
  address TEXT,
  timezone VARCHAR(50) NOT NULL DEFAULT 'Asia/Kolkata',
  service_charge_bp INT NOT NULL DEFAULT 0 CHECK (service_charge_bp BETWEEN 0 AND 3000),
  browsing_idle_minutes INT NOT NULL DEFAULT 10,
  prices_include_tax BOOLEAN NOT NULL DEFAULT FALSE,
  waiter_invite_code VARCHAR(32) UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE app_user (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES restaurant(id),
  role VARCHAR(20) NOT NULL CHECK (role IN ('OWNER','MANAGER','CASHIER','WAITER')),
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  password_hash VARCHAR(120),
  status VARCHAR(20) NOT NULL
    CHECK (status IN ('INVITED','PENDING','ACTIVE','SUSPENDED','REJECTED')),
  token_version INT NOT NULL DEFAULT 0,
  failed_logins INT NOT NULL DEFAULT 0,
  locked_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX uq_user_email ON app_user (lower(email));
CREATE UNIQUE INDEX uq_user_phone ON app_user (phone);
CREATE UNIQUE INDEX uq_one_owner  ON app_user (restaurant_id) WHERE role = 'OWNER';
CREATE TABLE staff_registration (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES app_user(id),
  document_key VARCHAR(300) NOT NULL,
  document_type VARCHAR(60),
  status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
    CHECK (status IN ('PENDING','APPROVED','REJECTED')),
  reviewed_by UUID REFERENCES app_user(id),
  reviewed_at TIMESTAMPTZ,
  reject_reason VARCHAR(300),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE password_token (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES app_user(id),
  token_hash CHAR(64) NOT NULL UNIQUE,
  purpose VARCHAR(10) NOT NULL CHECK (purpose IN ('INVITE','RESET')),
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ
);
CREATE TABLE refresh_token (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES app_user(id),
  family_id UUID NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  revoked BOOLEAN NOT NULL DEFAULT FALSE
);
CREATE INDEX ix_refresh_family ON refresh_token(family_id);
CREATE TABLE dining_table (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES restaurant(id),
  number INT NOT NULL,
  capacity INT NOT NULL CHECK (capacity BETWEEN 1 AND 50),
  section VARCHAR(40),
  qr_token VARCHAR(64) NOT NULL UNIQUE,
  out_of_service BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (restaurant_id, number)
);
CREATE TABLE waiter_assignment (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES restaurant(id),
  waiter_id UUID NOT NULL REFERENCES app_user(id),
  table_id UUID NOT NULL REFERENCES dining_table(id),
  valid_from TIMESTAMPTZ NOT NULL DEFAULT now(),
  valid_to TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_active_assignment ON waiter_assignment(table_id) WHERE valid_to IS NULL;
CREATE INDEX ix_assignment_waiter ON waiter_assignment(waiter_id) WHERE valid_to IS NULL;
CREATE TABLE table_session (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES restaurant(id),
  table_id UUID NOT NULL REFERENCES dining_table(id),
  status VARCHAR(20) NOT NULL CHECK (status IN
    ('RESERVED','BROWSING','OCCUPIED','PAYMENT_PENDING','NEEDS_CLEANING','CLOSED')),
  source VARCHAR(10) NOT NULL CHECK (source IN ('QR','WAITER')),
  party_size INT,
  join_code VARCHAR(8),
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  occupied_at TIMESTAMPTZ,
  last_activity_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  closed_at TIMESTAMPTZ,
  closed_reason VARCHAR(30),
  version BIGINT NOT NULL DEFAULT 0
);
-- THE rule: at most one open session per table, enforced by the database
CREATE UNIQUE INDEX uq_open_session_per_table ON table_session(table_id) WHERE status <> 'CLOSED';
CREATE INDEX ix_session_restaurant_open ON table_session(restaurant_id) WHERE status <> 'CLOSED';
CREATE TABLE menu_category (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES restaurant(id),
  name VARCHAR(80) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE TABLE menu_item (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES restaurant(id),
  category_id UUID NOT NULL REFERENCES menu_category(id),
  name VARCHAR(120) NOT NULL,
  description TEXT,
  price_paise BIGINT NOT NULL CHECK (price_paise >= 0),
  tax_rate_bp INT NOT NULL DEFAULT 500 CHECK (tax_rate_bp BETWEEN 0 AND 4000),
  veg_type VARCHAR(10) NOT NULL DEFAULT 'VEG' CHECK (veg_type IN ('VEG','NON_VEG','EGG')),
  spice_level SMALLINT NOT NULL DEFAULT 0 CHECK (spice_level BETWEEN 0 AND 3),
  main_nutrient VARCHAR(10) NOT NULL DEFAULT 'NONE'
    CHECK (main_nutrient IN ('PROTEIN','CARBS','BOTH','NONE')),
  allergens VARCHAR(200),
  prep_minutes INT NOT NULL DEFAULT 10 CHECK (prep_minutes BETWEEN 1 AND 180),
  image_key VARCHAR(300),
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ix_menu_item_rest ON menu_item(restaurant_id, category_id);
CREATE TABLE customer_order (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES restaurant(id),
  session_id UUID NOT NULL REFERENCES table_session(id),
  batch_no INT NOT NULL,
  status VARCHAR(12) NOT NULL DEFAULT 'PLACED' CHECK (status IN
    ('PLACED','ACCEPTED','PREPARING','READY','SERVED','CANCELLED')),
  placed_by VARCHAR(10) NOT NULL CHECK (placed_by IN ('CUSTOMER','WAITER')),
  placed_by_user UUID REFERENCES app_user(id),
  idempotency_key VARCHAR(64) NOT NULL,
  placed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  est_ready_at TIMESTAMPTZ,
  UNIQUE (session_id, batch_no),
  UNIQUE (session_id, idempotency_key)
);
CREATE TABLE order_item (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES customer_order(id),
  menu_item_id UUID NOT NULL REFERENCES menu_item(id),
  name_snapshot VARCHAR(120) NOT NULL,
  unit_price_paise BIGINT NOT NULL,
  tax_rate_bp INT NOT NULL,
  qty INT NOT NULL CHECK (qty BETWEEN 1 AND 50),
  status VARCHAR(12) NOT NULL DEFAULT 'PLACED' CHECK (status IN
    ('PLACED','PREPARING','READY','SERVED','CANCELLED')),
  notes VARCHAR(200)
);
CREATE INDEX ix_order_item_order ON order_item(order_id);
CREATE TABLE service_request (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES restaurant(id),
  session_id UUID NOT NULL REFERENCES table_session(id),
  type VARCHAR(12) NOT NULL CHECK (type IN ('CALL_WAITER','BILL')),
  status VARCHAR(14) NOT NULL DEFAULT 'OPEN'
    CHECK (status IN ('OPEN','ACKNOWLEDGED','RESOLVED','ESCALATED')),
  assigned_to UUID REFERENCES app_user(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  acknowledged_at TIMESTAMPTZ,
  resolved_at TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_open_request ON service_request(session_id,
        type) WHERE status IN ('OPEN','ACKNOWLEDGED','ESCALATED');
CREATE TABLE bill (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES restaurant(id),
  session_id UUID NOT NULL UNIQUE REFERENCES table_session(id),
  status VARCHAR(20) NOT NULL DEFAULT 'OPEN'
    CHECK (status IN ('OPEN','PAYMENT_REQUESTED','PAID','VOID','WRITTEN_OFF')),
  subtotal_paise BIGINT NOT NULL DEFAULT 0,
  tax_paise BIGINT NOT NULL DEFAULT 0,
  service_charge_paise BIGINT NOT NULL DEFAULT 0,
  discount_paise BIGINT NOT NULL DEFAULT 0,
  advance_adjustment_paise BIGINT NOT NULL DEFAULT 0,
  round_off_paise BIGINT NOT NULL DEFAULT 0,
  total_paise BIGINT NOT NULL DEFAULT 0,
  invoice_no VARCHAR(30),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  paid_at TIMESTAMPTZ
);
CREATE TABLE payment (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bill_id UUID NOT NULL REFERENCES bill(id),
  method VARCHAR(10) NOT NULL CHECK (method IN ('ONLINE','CASH','CARD','UPI_QR')),
  amount_paise BIGINT NOT NULL CHECK (amount_paise > 0),
  status VARCHAR(10) NOT NULL DEFAULT 'CREATED'
    CHECK (status IN ('CREATED','PENDING','SUCCEEDED','FAILED','REFUNDED')),
  gateway_order_id VARCHAR(80),
  gateway_payment_id VARCHAR(80) UNIQUE,
  recorded_by UUID REFERENCES app_user(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  paid_at TIMESTAMPTZ
);
CREATE TABLE audit_log (
  id BIGSERIAL PRIMARY KEY,
  restaurant_id UUID,
  actor_id UUID,
  action VARCHAR(60) NOT NULL,
  entity VARCHAR(40),
  entity_id VARCHAR(60),
  details JSONB,
  ip VARCHAR(45),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ix_audit_rest_time ON audit_log(restaurant_id, created_at DESC);

-- Tenant IDs are explicit even on child/auth records to prevent cross-tenant links.
ALTER TABLE staff_registration ADD COLUMN restaurant_id UUID NOT NULL REFERENCES restaurant(id);
ALTER TABLE password_token ADD COLUMN restaurant_id UUID NOT NULL REFERENCES restaurant(id);
ALTER TABLE refresh_token ADD COLUMN restaurant_id UUID NOT NULL REFERENCES restaurant(id);
ALTER TABLE order_item ADD COLUMN restaurant_id UUID NOT NULL REFERENCES restaurant(id);
ALTER TABLE payment ADD COLUMN restaurant_id UUID NOT NULL REFERENCES restaurant(id);
ALTER TABLE app_user ADD CONSTRAINT uq_app_user_tenant UNIQUE (restaurant_id,id);
ALTER TABLE dining_table ADD CONSTRAINT uq_dining_table_tenant UNIQUE (restaurant_id,id);
ALTER TABLE menu_category ADD CONSTRAINT uq_menu_category_tenant UNIQUE (restaurant_id,id);
ALTER TABLE table_session ADD CONSTRAINT uq_table_session_tenant UNIQUE (restaurant_id,id);
ALTER TABLE customer_order ADD CONSTRAINT uq_customer_order_tenant UNIQUE (restaurant_id,id);
ALTER TABLE menu_item ADD CONSTRAINT uq_menu_item_tenant UNIQUE (restaurant_id,id);
ALTER TABLE bill ADD CONSTRAINT uq_bill_tenant UNIQUE (restaurant_id,id);
ALTER TABLE staff_registration ADD CONSTRAINT fk_staff_registration_user_id_tenant FOREIGN KEY (restaurant_id,user_id) REFERENCES app_user(restaurant_id,id);
ALTER TABLE staff_registration ADD CONSTRAINT fk_staff_registration_reviewed_by_tenant FOREIGN KEY (restaurant_id,reviewed_by) REFERENCES app_user(restaurant_id,id);
ALTER TABLE password_token ADD CONSTRAINT fk_password_token_user_id_tenant FOREIGN KEY (restaurant_id,user_id) REFERENCES app_user(restaurant_id,id);
ALTER TABLE refresh_token ADD CONSTRAINT fk_refresh_token_user_id_tenant FOREIGN KEY (restaurant_id,user_id) REFERENCES app_user(restaurant_id,id);
ALTER TABLE waiter_assignment ADD CONSTRAINT fk_waiter_assignment_waiter_id_tenant FOREIGN KEY (restaurant_id,waiter_id) REFERENCES app_user(restaurant_id,id);
ALTER TABLE waiter_assignment ADD CONSTRAINT fk_waiter_assignment_table_id_tenant FOREIGN KEY (restaurant_id,table_id) REFERENCES dining_table(restaurant_id,id);
ALTER TABLE table_session ADD CONSTRAINT fk_table_session_table_id_tenant FOREIGN KEY (restaurant_id,table_id) REFERENCES dining_table(restaurant_id,id);
ALTER TABLE menu_item ADD CONSTRAINT fk_menu_item_category_id_tenant FOREIGN KEY (restaurant_id,category_id) REFERENCES menu_category(restaurant_id,id);
ALTER TABLE customer_order ADD CONSTRAINT fk_customer_order_session_id_tenant FOREIGN KEY (restaurant_id,session_id) REFERENCES table_session(restaurant_id,id);
ALTER TABLE customer_order ADD CONSTRAINT fk_customer_order_placed_by_user_tenant FOREIGN KEY (restaurant_id,placed_by_user) REFERENCES app_user(restaurant_id,id);
ALTER TABLE order_item ADD CONSTRAINT fk_order_item_order_id_tenant FOREIGN KEY (restaurant_id,order_id) REFERENCES customer_order(restaurant_id,id);
ALTER TABLE order_item ADD CONSTRAINT fk_order_item_menu_item_id_tenant FOREIGN KEY (restaurant_id,menu_item_id) REFERENCES menu_item(restaurant_id,id);
ALTER TABLE service_request ADD CONSTRAINT fk_service_request_session_id_tenant FOREIGN KEY (restaurant_id,session_id) REFERENCES table_session(restaurant_id,id);
ALTER TABLE service_request ADD CONSTRAINT fk_service_request_assigned_to_tenant FOREIGN KEY (restaurant_id,assigned_to) REFERENCES app_user(restaurant_id,id);
ALTER TABLE bill ADD CONSTRAINT fk_bill_session_id_tenant FOREIGN KEY (restaurant_id,session_id) REFERENCES table_session(restaurant_id,id);
ALTER TABLE payment ADD CONSTRAINT fk_payment_bill_id_tenant FOREIGN KEY (restaurant_id,bill_id) REFERENCES bill(restaurant_id,id);
ALTER TABLE payment ADD CONSTRAINT fk_payment_recorded_by_tenant FOREIGN KEY (restaurant_id,recorded_by) REFERENCES app_user(restaurant_id,id);
ALTER TABLE bill ADD COLUMN version BIGINT NOT NULL DEFAULT 0;
ALTER TABLE restaurant ADD CHECK (browsing_idle_minutes > 0);
ALTER TABLE order_item ADD CHECK (unit_price_paise >= 0 AND tax_rate_bp BETWEEN 0 AND 4000);
ALTER TABLE customer_order ADD CHECK (batch_no > 0);
-- An owner role is a provisioning invariant, not the runtime application login.
CREATE ROLE resto_runtime NOLOGIN;
GRANT USAGE ON SCHEMA public TO resto_runtime;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO resto_runtime;
REVOKE UPDATE, DELETE, TRUNCATE ON audit_log FROM resto_runtime;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO resto_runtime;
