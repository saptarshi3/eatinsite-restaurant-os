CREATE TABLE staff_shift (
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),restaurant_id UUID NOT NULL,waiter_id UUID NOT NULL,
 started_at TIMESTAMPTZ NOT NULL DEFAULT now(),ended_at TIMESTAMPTZ,started_by UUID NOT NULL,ended_by UUID,
 FOREIGN KEY(restaurant_id,waiter_id) REFERENCES app_user(restaurant_id,id),
 FOREIGN KEY(restaurant_id,started_by) REFERENCES app_user(restaurant_id,id),
 FOREIGN KEY(restaurant_id,ended_by) REFERENCES app_user(restaurant_id,id),
 CHECK(ended_at IS NULL OR ended_at>=started_at));
CREATE UNIQUE INDEX uq_active_shift ON staff_shift(waiter_id) WHERE ended_at IS NULL;
GRANT SELECT,INSERT,UPDATE ON staff_shift TO resto_runtime;
