PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_pantry_items` (
	`id` text PRIMARY KEY NOT NULL,
	`name_en` text NOT NULL,
	`name_nl` text NOT NULL,
	`category` text NOT NULL,
	`quantity_milli` integer,
	`unit` text NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`version` integer DEFAULT 0 NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "pantry_values" CHECK("__new_pantry_items"."category" IN ('spices','liquids','baking','other','sauces','oils','dry','canned') AND "__new_pantry_items"."unit" IN ('g','kg','ml','l','pcs','jars','cans','packets','tbsp','cubes','bulbs') AND ("__new_pantry_items"."quantity_milli" IS NULL OR (typeof("__new_pantry_items"."quantity_milli")='integer' AND "__new_pantry_items"."quantity_milli" BETWEEN 0 AND 1000000000)) AND "__new_pantry_items"."version">=0)
);
--> statement-breakpoint
INSERT INTO `__new_pantry_items`("id", "name_en", "name_nl", "category", "quantity_milli", "unit", "notes", "version", "updated_at") SELECT "id", "name_en", "name_nl", "category", "quantity_milli", "unit", '', "version", "updated_at" FROM `pantry_items`;--> statement-breakpoint
DROP TABLE `pantry_items`;--> statement-breakpoint
ALTER TABLE `__new_pantry_items` RENAME TO `pantry_items`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE UNIQUE INDEX `pantry_name_en` ON `pantry_items` (lower("name_en"));
--> statement-breakpoint
-- Replace only untouched checklist placeholders; preserve organizer edits.
DELETE FROM pantry_items WHERE quantity_milli IS NULL AND version=0 AND updated_at=0 AND id IN ('pantry-salt','pantry-black-pepper','pantry-paprika','pantry-smoked-paprika','pantry-cumin','pantry-coriander','pantry-turmeric','pantry-curry','pantry-garam-masala','pantry-chili-flakes','pantry-chili-powder','pantry-cayenne','pantry-cinnamon','pantry-nutmeg','pantry-ginger','pantry-garlic-powder','pantry-onion-powder','pantry-oregano','pantry-basil','pantry-thyme','pantry-rosemary','pantry-bay-leaf','pantry-dill','pantry-parsley','pantry-mint','pantry-cloves','pantry-cardamom','pantry-mustard-seeds','pantry-fennel-seeds','pantry-cumin-seeds','pantry-coriander-seeds','pantry-sesame-seeds','pantry-sumac','pantry-zaatar','pantry-soy-sauce','pantry-tamari','pantry-hot-sauce','pantry-mustard','pantry-maple-syrup','pantry-tahini','pantry-miso','pantry-olive-oil','pantry-sunflower-oil','pantry-sesame-oil','pantry-apple-vinegar','pantry-rice-vinegar','pantry-balsamic','pantry-nutritional-yeast','pantry-stock-powder','pantry-flour','pantry-cornstarch','pantry-sugar','pantry-baking-powder','pantry-rice','pantry-pasta','pantry-couscous','pantry-red-lentils','pantry-oats','pantry-breadcrumbs','pantry-chickpeas','pantry-kidney-beans','pantry-black-beans','pantry-tomatoes','pantry-tomato-paste','pantry-coconut-milk');
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-five-spice','5 spices','Vijfkruidenpoeder','spices',25000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-anise','Anise (ground)','Anijs (gemalen)','spices',30000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-black-pepper','Black pepper (ground)','Zwarte peper (gemalen)','spices',30000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-black-pepper-whole','Black pepper (whole)','Zwarte peper (heel)','spices',80000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-chili-powder','Chili powder','Chilipoeder','spices',20000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-cinnamon','Cinnamon','Kaneel','spices',20000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-coriander','Coriander (ground)','Koriander (gemalen)','spices',30000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-coriander-leaves','Coriander leaves','Korianderblad','spices',5000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-coriander-seeds','Coriander seeds (whole)','Korianderzaad (heel)','spices',20000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-cumin','Cumin (ground)','Komijn (gemalen)','spices',10000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-cumin-seeds','Cumin seeds','Komijnzaad','spices',40000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-furikake','Furikake','Furikake','spices',40000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-garam-masala','Garam masala','Garam masala','spices',20000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-garlic-powder','Garlic powder','Knoflookpoeder','spices',60000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-ginger','Ginger (ground)','Gember (gemalen)','spices',1000,'tbsp','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-curry','Kerrie djawa','Kerrie djawa','spices',15000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-laos','Laos / Thai ginger','Laos / Thaise gember','spices',20000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-mint','Mint','Munt','spices',50000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-nigella','Nigella seeds','Nigellazaad','spices',4000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-nutmeg','Nutmeg','Nootmuskaat','spices',20000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-nutritional-yeast','Nutritional yeast','Edelgistvlokken','spices',40000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-onion-dried','Onion (dried)','Ui (gedroogd)','spices',20000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-smoked-paprika','Paprika (smoked)','Gerookt paprikapoeder','spices',10000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-paprika','Paprika powder','Paprikapoeder','spices',50000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-poppy-seeds','Poppy seeds','Maanzaad','spices',25000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-rosemary','Rosemary','Rozemarijn','spices',30000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-salt','Salt','Zout','spices',1000,'kg','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-sate-mix','Satay marinade mix','Satémarinademix','spices',50000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-sesame-seeds','Sesame seeds','Sesamzaad','spices',25000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-speculaas','Speculaas spices','Speculaaskruiden','spices',5000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-thyme','Thyme','Tijm','spices',25000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-turmeric','Turmeric','Kurkuma','spices',100000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-stock-cubes','Vegetable stock','Groentebouillon','spices',5000,'cubes','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-fennel-ground','Fennel (ground)','Venkel (gemalen)','spices',500,'jars','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-oregano','Oregano','Oregano','spices',500,'jars','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-apple-vinegar','Apple cider vinegar','Appelazijn','liquids',250000,'ml','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-vegan-fish-sauce','Vegan fish sauce','Vegan vissaus','liquids',150000,'ml','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-balsamic','Balsamic vinegar','Balsamicoazijn','liquids',60000,'ml','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-coconut-oil','Coconut oil','Kokosolie','liquids',300000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-agave','Agave syrup','Agavesiroop','liquids',100000,'ml','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-olive-oil','Olive oil (fancy)','Olijfolie (luxe)','liquids',250000,'ml','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-pomegranate','Pomegranate sauce','Granaatappelsaus','liquids',50000,'ml','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-rice-vinegar','Rice vinegar','Rijstazijn','liquids',50000,'ml','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-sesame-oil','Sesame oil','Sesamolie','liquids',300000,'ml','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-soy-sauce','Soy sauce','Sojasaus','liquids',700000,'ml','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-vegan-oyster-sauce','Vegan oyster sauce','Vegan oestersaus','liquids',150000,'ml','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-white-vinegar','White vinegar','Witte azijn','liquids',330000,'ml','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-sunflower-oil','Sunflower oil','Zonnebloemolie','liquids',3000,'l','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-baking-powder','Baking powder','Bakpoeder','baking',60000,'g','4 × 15 g',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-baking-soda','Baking soda','Baksoda','baking',450000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-cocoa','Cocoa powder','Cacaopoeder','baking',100000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-condensed-coconut-milk','Condensed coconut milk','Gecondenseerde kokosmelk','baking',320000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-cornmeal','Cornmeal','Maismeel','baking',100000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-cornstarch','Cornstarch','Maizena','baking',200000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-flour','Flour','Bloem','baking',300000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-glutinous-rice-flour','Glutinous rice flour','Kleefrijstmeel','baking',100000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-klopfix','Klopfix','Klopfix','baking',16000,'g','2 × 8 g',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-light-brown-sugar','Light brown soft sugar','Lichte basterdsuiker','baking',300000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-flaxseed','Flax seed','Lijnzaad','baking',450000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-powdered-sugar','Powdered sugar','Poedersuiker','baking',250000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-self-raising-flour','Self raising flour','Zelfrijzend bakmeel','baking',700000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-vanilla-aroma','Vanilla aroma','Vanillearoma','baking',15000,'ml','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-vanilla-extract','Vanilla extract','Vanille-extract','baking',30000,'ml','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-vanilla-sugar','Vanilla sugar','Vanillesuiker','baking',24000,'g','3 × 8 g',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-yeast','Yeast','Gist','baking',28000,'g','4 × 7 g',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-oats','Rolled oats','Havervlokken','baking',100000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-couscous','Couscous','Couscous','other',200000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-peanut-butter','Peanut butter','Pindakaas','other',100000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-vermicelli','Vermicelli','Vermicelli','other',300000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-walnuts','Walnuts','Walnoten','other',100000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-garlic','Garlic','Knoflook','other',500,'bulbs','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-rice','Basmati rice','Basmatirijst','other',300000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-red-lentils','Red lentils','Rode linzen','other',500000,'g','',0,0) ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO pantry_items (id,name_en,name_nl,category,quantity_milli,unit,notes,version,updated_at) VALUES ('pantry-tomato-paste','Tomato paste','Tomatenpuree','other',140000,'g','',0,0) ON CONFLICT DO NOTHING;

