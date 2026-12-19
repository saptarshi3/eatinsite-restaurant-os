ALTER TABLE service_request ADD COLUMN message VARCHAR(200);
ALTER TABLE service_request ADD COLUMN last_assigned_at TIMESTAMPTZ;
