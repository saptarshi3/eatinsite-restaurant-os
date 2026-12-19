-- Development-only fixtures. No active credentials or password material.
INSERT INTO restaurant(id,name) VALUES ('00000000-0000-0000-0000-000000000001','Development restaurant') ON CONFLICT DO NOTHING;
INSERT INTO app_user(restaurant_id,role,full_name,email,phone,status)
SELECT '00000000-0000-0000-0000-000000000001','OWNER','Invited owner','owner@example.invalid','+910000000001','INVITED'
WHERE NOT EXISTS (SELECT 1 FROM app_user WHERE restaurant_id='00000000-0000-0000-0000-000000000001' AND role='OWNER');
INSERT INTO dining_table(restaurant_id,number,capacity,qr_token)
SELECT '00000000-0000-0000-0000-000000000001',n,4,replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','') FROM generate_series(1,10) n ON CONFLICT DO NOTHING;
INSERT INTO menu_category(restaurant_id,name,sort_order)
SELECT '00000000-0000-0000-0000-000000000001','Category '||n,n FROM generate_series(1,3) n
WHERE NOT EXISTS(SELECT 1 FROM menu_category WHERE restaurant_id='00000000-0000-0000-0000-000000000001' AND name='Category '||n);
INSERT INTO menu_item(restaurant_id,category_id,name,price_paise)
SELECT c.restaurant_id,c.id,'Development dish '||n,10000 FROM menu_category c CROSS JOIN generate_series(1,5) n
WHERE c.restaurant_id='00000000-0000-0000-0000-000000000001'
AND NOT EXISTS(SELECT 1 FROM menu_item m WHERE m.category_id=c.id AND m.name='Development dish '||n);
