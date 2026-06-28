-- LivanoHome Storefront — 0013: Configurator Engine — seed libraries + backfill
-- ---------------------------------------------------------------------------
-- Phase-2 cutover data. Seeds the global libraries (Layer 1) with the EXACT
-- values of the in-repo bed template (lib/data/products-detail-seed.ts
-- defaultBedGroups + the 5 fabric catalogs + the 2 add-ons), using stable slugs
-- and stable colour ids ('<catalog-slug>-<code>', matching the seed's buildColors),
-- then backfills every product's `configurator` jsonb to reference them.
--
-- Result: the storefront loader (lib/server/configurator-loader.ts) rebuilds the
-- SAME ConfiguratorGroups from the DB that the seed produced — a zero-visual-change
-- cutover. The loader still falls back to the in-repo seed for any product whose
-- configurator is null or unresolved, so this migration is safe before/after the
-- code deploys, and before/after re-running.
--
-- Run AFTER 0012. Idempotent: libraries insert ON CONFLICT (slug) DO NOTHING (never
-- clobbers later admin edits); the backfill only touches products with a NULL
-- configurator. Reversible: delete the seeded rows + set the backfilled
-- configurator back to NULL.
-- ===========================================================================

-- ── 1. Size engine (the bed dimension engine) ─────────────────────────────
insert into size_engines (slug, name, description, config, position) values
('bed-size-engine',
 '{"he":"מנוע מידות מיטה","en":"Bed Size Engine"}'::jsonb,
 '{"he":"מידות רוחב ואורך מזרן עם תמחור לפי מידה.","en":"Mattress width & length with per-size pricing."}'::jsonb,
 '{
   "widthLabel": {"he":"רוחב המזרן","en":"Mattress Width"},
   "lengthLabel": {"he":"אורך המזרן","en":"Mattress Length"},
   "selectedLabel": {"he":"מידה נבחרת","en":"Selected Size"},
   "widths": [
     {"cm":120,"priceDelta":0,"default":false},
     {"cm":140,"priceDelta":600,"default":false},
     {"cm":160,"priceDelta":1100,"default":false},
     {"cm":180,"priceDelta":1600,"default":false},
     {"cm":200,"priceDelta":2100,"default":false}
   ],
   "lengths": [
     {"cm":190,"priceDelta":0,"default":false},
     {"cm":200,"priceDelta":0,"default":false},
     {"cm":210,"priceDelta":200,"default":false}
   ],
   "nameRules": [
     {"maxWidthCm":120,"label":{"he":"יחיד","en":"Single"}},
     {"maxWidthCm":140,"label":{"he":"זוגי","en":"Double"}},
     {"maxWidthCm":160,"label":{"he":"קווין","en":"Queen"}},
     {"maxWidthCm":180,"label":{"he":"קינג","en":"King"}},
     {"maxWidthCm":999,"label":{"he":"סופר קינג","en":"Super King"}}
   ],
   "allowOther": true
 }'::jsonb,
 0)
on conflict (slug) do nothing;

-- ── 2. Fabric catalogs (5) with their colours (jsonb arrays) ──────────────
insert into fabric_catalogs (slug, name, description, tags, full_image, colors, position) values
('asia',
 '{"he":"אסיה","en":"Asia"}'::jsonb,
 '{"he":"בד רך ועמיד עם מרקם טבעי. נוח, נושם וקל לתחזוקה.","en":"Soft and durable fabric with a natural texture. Comfortable, breathable and easy to maintain."}'::jsonb,
 '[{"he":"מגע רך","en":"Soft Touch"},{"he":"עמיד","en":"Durable"},{"he":"קל לניקוי","en":"Easy Clean"}]'::jsonb,
 'https://images.unsplash.com/photo-1620799139507-2a76f79a2f4d?auto=format&fit=crop&w=800&q=80',
 '[
   {"id":"asia-01","code":"01","name":{"he":"לבן שבור","en":"Off White"},"hex":"#efe9df","status":"available","priceDelta":0,"default":false},
   {"id":"asia-02","code":"02","name":{"he":"בז׳","en":"Beige"},"hex":"#d8c4a8","status":"available","priceDelta":0,"default":false},
   {"id":"asia-03","code":"03","name":{"he":"אפור בהיר","en":"Light Grey"},"hex":"#c9c7c2","status":"available","priceDelta":0,"default":false},
   {"id":"asia-04","code":"04","name":{"he":"בז׳ בהיר","en":"Light Beige"},"hex":"#c9b89a","status":"available","priceDelta":0,"default":false},
   {"id":"asia-05","code":"05","name":{"he":"חול","en":"Sand"},"hex":"#a98765","status":"available","priceDelta":0,"default":false},
   {"id":"asia-06","code":"06","name":{"he":"טאופ","en":"Taupe"},"hex":"#8b6f54","status":"available","priceDelta":0,"default":false},
   {"id":"asia-07","code":"07","name":{"he":"טאופ כהה","en":"Dark Taupe"},"hex":"#6a513c","status":"available","priceDelta":0,"default":false},
   {"id":"asia-08","code":"08","name":{"he":"אפור כהה","en":"Dark Grey"},"hex":"#4f4d4b","status":"out_of_stock","priceDelta":0,"default":false},
   {"id":"asia-09","code":"09","name":{"he":"אפור בהיר","en":"Light Grey"},"hex":"#b8b6b1","status":"available","priceDelta":0,"default":false},
   {"id":"asia-10","code":"10","name":{"he":"אפור","en":"Grey"},"hex":"#8a8782","status":"available","priceDelta":0,"default":false},
   {"id":"asia-11","code":"11","name":{"he":"אפור קרח","en":"Ice Grey"},"hex":"#dcdcd8","status":"available","priceDelta":0,"default":false},
   {"id":"asia-12","code":"12","name":{"he":"תכלת","en":"Light Blue"},"hex":"#a9c3cf","status":"available","priceDelta":0,"default":false},
   {"id":"asia-13","code":"13","name":{"he":"חרדל","en":"Mustard"},"hex":"#d6a73a","status":"available","priceDelta":0,"default":false},
   {"id":"asia-14","code":"14","name":{"he":"ורוד","en":"Pink"},"hex":"#e6a8a0","status":"available","priceDelta":0,"default":false},
   {"id":"asia-15","code":"15","name":{"he":"אלמוג","en":"Coral"},"hex":"#d9533a","status":"out_of_stock","priceDelta":0,"default":false},
   {"id":"asia-16","code":"16","name":{"he":"אפור כחלחל","en":"Blue Grey"},"hex":"#5e6f78","status":"available","priceDelta":0,"default":false},
   {"id":"asia-17","code":"17","name":{"he":"טורקיז","en":"Aqua"},"hex":"#2f8e8a","status":"available","priceDelta":0,"default":false},
   {"id":"asia-18","code":"18","name":{"he":"ירוק כהה","en":"Dark Green"},"hex":"#1f3a36","status":"available","priceDelta":0,"default":false}
 ]'::jsonb,
 0),
('buckley',
 '{"he":"באקלי","en":"Buckley"}'::jsonb,
 '{"he":"קטיפה איכותית עם ברק עשיר ומגע רך. מראה יוקרתי ועמידות גבוהה.","en":"Premium velvet with a rich sheen and soft hand-feel. Luxurious appearance with great durability."}'::jsonb,
 '[{"he":"קטיפה","en":"Velvet"},{"he":"פרימיום","en":"Premium"},{"he":"דוחה כתמים","en":"Stain Resist"}]'::jsonb,
 'https://images.unsplash.com/photo-1567225557594-88d73e55f2cb?auto=format&fit=crop&w=800&q=80',
 '[
   {"id":"buckley-01","code":"01","name":{"he":"שנהב","en":"Ivory"},"hex":"#e8d9c4","status":"available","priceDelta":0,"default":false},
   {"id":"buckley-02","code":"02","name":{"he":"בז׳","en":"Beige"},"hex":"#c69a74","status":"available","priceDelta":0,"default":false},
   {"id":"buckley-03","code":"03","name":{"he":"טאופ","en":"Taupe"},"hex":"#7a5439","status":"available","priceDelta":0,"default":false},
   {"id":"buckley-04","code":"04","name":{"he":"אפור","en":"Grey"},"hex":"#6f6862","status":"available","priceDelta":0,"default":false},
   {"id":"buckley-05","code":"05","name":{"he":"ירוק זית","en":"Olive Green"},"hex":"#4a4a2a","status":"available","priceDelta":0,"default":false},
   {"id":"buckley-06","code":"06","name":{"he":"פחם","en":"Charcoal"},"hex":"#3a3330","status":"out_of_stock","priceDelta":0,"default":false}
 ]'::jsonb,
 1),
('royal-velvet',
 '{"he":"קטיפה מלכותית","en":"Royal Velvet"}'::jsonb,
 '{"he":"קטיפה עמוקת מוך בגימור מלכותי. רכה ומושלמת לפריטים בולטים.","en":"Deep-pile velvet with a regal finish. Soft, plush and perfect for statement pieces."}'::jsonb,
 '[{"he":"רך ועשיר","en":"Plush"},{"he":"מגע רך","en":"Soft Touch"},{"he":"יוקרה","en":"Luxury"}]'::jsonb,
 'https://images.unsplash.com/photo-1616627561950-9f746e330187?auto=format&fit=crop&w=800&q=80',
 '[
   {"id":"royal-velvet-01","code":"01","name":{"he":"שמפניה","en":"Champagne"},"hex":"#d8c39a","status":"available","priceDelta":0,"default":false},
   {"id":"royal-velvet-02","code":"02","name":{"he":"ורד","en":"Rose"},"hex":"#b97a7a","status":"available","priceDelta":0,"default":false},
   {"id":"royal-velvet-03","code":"03","name":{"he":"אמרלד","en":"Emerald"},"hex":"#1f5a48","status":"available","priceDelta":0,"default":false},
   {"id":"royal-velvet-04","code":"04","name":{"he":"נייבי","en":"Navy"},"hex":"#1f2c4a","status":"available","priceDelta":0,"default":false},
   {"id":"royal-velvet-05","code":"05","name":{"he":"בורדו","en":"Burgundy"},"hex":"#5a1f2a","status":"available","priceDelta":0,"default":false}
 ]'::jsonb,
 2),
('linen-style',
 '{"he":"סגנון פשתן","en":"Linen Style"}'::jsonb,
 '{"he":"מראה פשתן טבעי. נושם, קליל ונצחי.","en":"Natural linen-look weave. Breathable, casual and timeless."}'::jsonb,
 '[{"he":"נושם","en":"Breathable"},{"he":"טבעי","en":"Natural"},{"he":"מגע רך","en":"Soft Touch"}]'::jsonb,
 'https://images.unsplash.com/photo-1604147706283-d7119b5b822c?auto=format&fit=crop&w=800&q=80',
 '[
   {"id":"linen-style-01","code":"01","name":{"he":"טבעי","en":"Natural"},"hex":"#d9cdb6","status":"available","priceDelta":0,"default":false},
   {"id":"linen-style-02","code":"02","name":{"he":"אבן","en":"Stone"},"hex":"#a89f8b","status":"available","priceDelta":0,"default":false},
   {"id":"linen-style-03","code":"03","name":{"he":"צפחה","en":"Slate"},"hex":"#6c7079","status":"available","priceDelta":0,"default":false},
   {"id":"linen-style-04","code":"04","name":{"he":"אינדיגו","en":"Indigo"},"hex":"#3a4a66","status":"available","priceDelta":0,"default":false}
 ]'::jsonb,
 3),
('soft-touch',
 '{"he":"מגע רך","en":"Soft Touch"}'::jsonb,
 '{"he":"מיקרופייבר רך במיוחד עם מגע קטיפתי ומשטח קל לניקוי.","en":"Ultra-soft microfibre with a velvety hand-feel and easy-clean surface."}'::jsonb,
 '[{"he":"מגע רך","en":"Soft Touch"},{"he":"קל לניקוי","en":"Easy Clean"},{"he":"ידידותי לחיות מחמד","en":"Pet Friendly"}]'::jsonb,
 'https://images.unsplash.com/photo-1620799139507-2a76f79a2f4d?auto=format&fit=crop&w=800&q=80',
 '[
   {"id":"soft-touch-01","code":"01","name":{"he":"שמנת","en":"Cream"},"hex":"#ecdfc8","status":"available","priceDelta":0,"default":false},
   {"id":"soft-touch-02","code":"02","name":{"he":"מוקה","en":"Mocha"},"hex":"#7a5a44","status":"available","priceDelta":0,"default":false},
   {"id":"soft-touch-03","code":"03","name":{"he":"גרפיט","en":"Graphite"},"hex":"#3d3a38","status":"available","priceDelta":0,"default":false}
 ]'::jsonb,
 4)
on conflict (slug) do nothing;

-- ── 3. Add-ons (storage + mattress) ───────────────────────────────────────
insert into addons (slug, name, description, category, price, price_type, icon, image_path, picker, add_label, change_label, position) values
('storage',
 '{"he":"תא אחסון מתרומם","en":"Lift-up storage box"}'::jsonb,
 '{"he":"אחסון מרווח מתחת למיטה, מושלם לתוספת מקום.","en":"Spacious under-bed storage perfect for extra space."}'::jsonb,
 '{"he":"אחסון","en":"Storage"}'::jsonb,
 500, 'fixed', 'package',
 'https://images.unsplash.com/photo-1558997519-83ea9252edf8?auto=format&fit=crop&w=400&q=80',
 false, null, null, 0),
('mattress',
 '{"he":"נוחות יוקרתית (180 × 200 ס״מ)","en":"Luxe Comfort (180 × 200 cm)"}'::jsonb,
 '{"he":"קפיצים נפרדים | קושי בינוני\nגובה: 28 ס״מ","en":"Pocket Spring | Medium Firm\nHeight: 28 cm"}'::jsonb,
 '{"he":"מזרן","en":"Mattress"}'::jsonb,
 600, 'fixed', 'bed',
 'https://images.unsplash.com/photo-1631049035182-249067d7618e?auto=format&fit=crop&w=400&q=80',
 true,
 '{"he":"הוסף מזרן","en":"Add Mattress"}'::jsonb,
 '{"he":"החלף מזרן","en":"Change Mattress"}'::jsonb,
 1)
on conflict (slug) do nothing;

-- ── 4. Backfill products.configurator (only products with none yet) ────────
-- References exactly the seeded bed libraries (in their seed order), so the DB
-- loader rebuilds the identical default bed configurator. Future non-bed products
-- get re-authored from the product Configurator tab (Phase 3).
update products p
set configurator = jsonb_build_object(
  'size',    jsonb_build_object('enabled', true, 'engineId', se.id::text),
  'fabric',  jsonb_build_object('enabled', true, 'catalogIds', fc.ids),
  'addons',  jsonb_build_object('enabled', true, 'addonIds', ad.ids),
  'notes',   jsonb_build_object('enabled', true),
  'details', jsonb_build_object('enabled', true)
)
from
  (select id from size_engines where slug = 'bed-size-engine' limit 1) se,
  (select coalesce(jsonb_agg(id::text order by position), '[]'::jsonb) as ids
     from fabric_catalogs
     where slug in ('asia','buckley','royal-velvet','linen-style','soft-touch')) fc,
  (select coalesce(jsonb_agg(id::text order by position), '[]'::jsonb) as ids
     from addons
     where slug in ('storage','mattress')) ad
where p.configurator is null;
