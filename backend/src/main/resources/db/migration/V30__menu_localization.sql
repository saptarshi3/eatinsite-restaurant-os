CREATE TABLE menu_locale (
 restaurant_id UUID NOT NULL REFERENCES restaurant(id),locale VARCHAR(35) NOT NULL,enabled BOOLEAN NOT NULL DEFAULT true,
 PRIMARY KEY(restaurant_id,locale)
);
CREATE TABLE menu_locale_policy (
 restaurant_id UUID PRIMARY KEY REFERENCES restaurant(id),default_locale VARCHAR(35),
 FOREIGN KEY(restaurant_id,default_locale) REFERENCES menu_locale(restaurant_id,locale)
);
CREATE TABLE menu_category_translation (
 restaurant_id UUID NOT NULL,category_id UUID NOT NULL,locale VARCHAR(35) NOT NULL,
 name VARCHAR(80) NOT NULL CHECK(length(btrim(name))>0),PRIMARY KEY(restaurant_id,category_id,locale),
 FOREIGN KEY(restaurant_id,category_id) REFERENCES menu_category(restaurant_id,id),
 FOREIGN KEY(restaurant_id,locale) REFERENCES menu_locale(restaurant_id,locale)
);
CREATE TABLE menu_item_translation (
 restaurant_id UUID NOT NULL,item_id UUID NOT NULL,locale VARCHAR(35) NOT NULL,
 name VARCHAR(120) CHECK(length(btrim(name))>0),description VARCHAR(1000) CHECK(length(btrim(description))>0),
 allergens VARCHAR(200) CHECK(length(btrim(allergens))>0),
 CHECK(name IS NOT NULL OR description IS NOT NULL OR allergens IS NOT NULL),PRIMARY KEY(restaurant_id,item_id,locale),
 FOREIGN KEY(restaurant_id,item_id) REFERENCES menu_item(restaurant_id,id),
 FOREIGN KEY(restaurant_id,locale) REFERENCES menu_locale(restaurant_id,locale)
);
GRANT SELECT,INSERT,UPDATE ON menu_locale,menu_locale_policy TO resto_runtime;
GRANT SELECT,INSERT,UPDATE,DELETE ON menu_category_translation,menu_item_translation TO resto_runtime;
