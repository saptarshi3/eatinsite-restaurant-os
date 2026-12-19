CREATE TABLE push_subscription (
 endpoint_hash CHAR(64) PRIMARY KEY,restaurant_id UUID NOT NULL,user_id UUID NOT NULL,
 endpoint VARCHAR(2048) NOT NULL,p256dh VARCHAR(180) NOT NULL,auth VARCHAR(80) NOT NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 FOREIGN KEY(restaurant_id,user_id) REFERENCES app_user(restaurant_id,id));
GRANT SELECT,INSERT,DELETE ON push_subscription TO resto_runtime;
