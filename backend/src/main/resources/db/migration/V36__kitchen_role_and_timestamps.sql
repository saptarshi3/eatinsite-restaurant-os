-- InfinityCorp O.3: Dedicated KITCHEN role and genuine item-level preparation timestamps
-- Additive migration; preserves all existing users, roles, orders, and historical data.

DO $$
DECLARE
  v_constraint TEXT;
BEGIN
  FOR v_constraint IN
    SELECT c.conname
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    WHERE t.relname = 'app_user'
      AND c.contype = 'c'
      AND pg_get_constraintdef(c.oid) ILIKE '%role%'
      AND pg_get_constraintdef(c.oid) ILIKE '%WAITER%'
  LOOP
    EXECUTE format('ALTER TABLE app_user DROP CONSTRAINT %I', v_constraint);
  END LOOP;
END $$;

ALTER TABLE app_user
  ADD CONSTRAINT app_user_role_check
  CHECK (role IN ('OWNER', 'MANAGER', 'CASHIER', 'WAITER', 'KITCHEN'));

-- Persisted item-level preparation lifecycle timestamps (NULL for historical rows; never fabricated)
ALTER TABLE order_item
  ADD COLUMN IF NOT EXISTS accepted_at  TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS preparing_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS ready_at     TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS served_at    TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS ix_order_item_rest_status
  ON order_item (restaurant_id, status);
