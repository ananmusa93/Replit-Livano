-- LivanoHome Storefront — 0014: Product Information Engine
-- ---------------------------------------------------------------------------
-- Finishes the Configurator (v1): per-product information tabs become AUTHORABLE
-- (enable/disable, reorder, bilingual content, optional images), plus a reusable
-- Template library.
--
--   * product_tabs (0005) is extended with the fields the storefront ProductTab
--     needs but couldn't store yet: `bullets` (checklist), `image_path` (a
--     dimensions diagram / warranty illustration), `show_dimensions` (the built-in
--     diagram). The storefront ALREADY reads product_tabs (hydrateDetail) — this
--     just lets the admin author every field. Authored per-product via the product
--     editor's Information tab (delete+reinsert, like the gallery).
--   * product_info_templates — a Layer-1 reusable library (Bed / Sofa / Dining …).
--     Each template carries its default tabs as a jsonb array. Applying a template
--     COPIES its tabs into a product; the product overrides freely and the template
--     is never affected.
--
-- Run AFTER 0013. Reuses set_updated_at(). Fully idempotent. Additive — no behavior
-- change until tabs are authored (the storefront keeps falling back to the seed
-- tabs for un-authored products).
-- ===========================================================================

-- ── 1. Extend product_tabs to the full storefront ProductTab shape ────────
alter table product_tabs add column if not exists bullets jsonb;             -- [{he,en}, ...] checklist
alter table product_tabs add column if not exists image_path text;           -- optional diagram / illustration
alter table product_tabs add column if not exists show_dimensions boolean not null default false; -- built-in SVG diagram

-- ── 2. Product Information Templates (Layer-1 reusable library) ────────────
create table if not exists product_info_templates (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name jsonb not null,                              -- {he,en}
  description jsonb,                                -- {he,en}
  tabs jsonb not null default '[]'::jsonb,          -- [{key,title,body,bullets,image,showDimensions,enabled}, ...] (order = position)
  is_active boolean not null default true,
  position int not null default 0,
  created_by uuid references auth.users(id) on delete set null,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'product_info_templates_slug_format') then
    alter table product_info_templates add constraint product_info_templates_slug_format
      check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$');
  end if;
end $$;

-- ── 3. updated_at trigger ─────────────────────────────────────────────────
drop trigger if exists product_info_templates_set_updated_at on product_info_templates;
create trigger product_info_templates_set_updated_at before update on product_info_templates
  for each row execute function set_updated_at();

-- ── 4. RLS: public read; writes service-role only (matches 0005/0011) ──────
alter table product_info_templates enable row level security;
drop policy if exists "public read product_info_templates" on product_info_templates;
create policy "public read product_info_templates" on product_info_templates for select using (true);

-- ── 5. Grants (belt-and-suspenders, mirrors 0011) ─────────────────────────
grant select on product_info_templates to anon, authenticated;
grant all on product_info_templates to service_role;

-- ── 6. Seed a "Bed Template" (the standard 7 tabs) ────────────────────────
insert into product_info_templates (slug, name, description, tabs, position) values
('bed-template',
 '{"he":"תבנית מיטה","en":"Bed Template"}'::jsonb,
 '{"he":"לשוניות מידע ברירת מחדל למוצרי מיטות.","en":"Default information tabs for bed products."}'::jsonb,
 '[
   {"key":"description","enabled":true,"showDimensions":false,"image":"",
    "title":{"he":"תיאור","en":"Description"},
    "body":{"he":"מיטה מרופדת המשלבת עיצוב נצחי עם נוחות יוצאת דופן. הקימורים הרכים, החומרים האיכותיים והפרטים בעבודת יד הופכים אותה למוקד מושלם בכל חדר שינה מודרני.","en":"An upholstered bed that combines timeless design with exceptional comfort. Its soft curves, premium materials, and handcrafted details make it the perfect centerpiece for any modern bedroom."},
    "bullets":[
      {"he":"ראש מיטה מעוקל ואלגנטי לנוחות מרבית","en":"Elegant curved headboard for ultimate comfort"},
      {"he":"ריפוד איכותי בבד לבחירתך","en":"High-quality upholstery in your chosen fabric"},
      {"he":"מסגרת עץ חזקה לאורך שנים","en":"Sturdy wooden frame for long-lasting durability"},
      {"he":"עבודת יד עם תשומת לב לכל פרט","en":"Handcrafted with attention to every detail"}
    ]},
   {"key":"dimensions","enabled":true,"showDimensions":true,"image":"","bullets":[],
    "title":{"he":"מידות","en":"Dimensions"},
    "body":{"he":"הממדים משתנים בהתאם למידת המזרן הנבחרת. גובה ראש המיטה כ-110 ס״מ, עומק כולל כ-220 ס״מ.","en":"Dimensions vary with the selected mattress size. Headboard height approx. 110 cm, total depth approx. 220 cm."}},
   {"key":"materials","enabled":true,"showDimensions":false,"image":"","bullets":[],
    "title":{"he":"חומרים ובד","en":"Materials & Fabric"},
    "body":{"he":"מסגרת עץ מלא, ריפוד קצף בצפיפות גבוהה, וכיסוי בד לבחירתך מתוך קטלוג הבדים. כל הבדים עמידים וקלים לתחזוקה.","en":"Solid wood frame, high-density foam padding, and your choice of upholstery fabric from the catalog. All fabrics are durable and easy to maintain."}},
   {"key":"care","enabled":true,"showDimensions":false,"image":"","bullets":[],
    "title":{"he":"הוראות תחזוקה","en":"Care Instructions"},
    "body":{"he":"יש לנקות באמצעות מטלית יבשה או מעט לחה. להימנע מחומרי ניקוי חזקים ומחשיפה ישירה וממושכת לשמש.","en":"Clean with a dry or slightly damp cloth. Avoid harsh cleaning agents and prolonged direct sunlight."}},
   {"key":"delivery","enabled":true,"showDimensions":false,"image":"","bullets":[],
    "title":{"he":"משלוח והרכבה","en":"Delivery & Installation"},
    "body":{"he":"זמן ייצור 7–14 ימי עסקים. המשלוח כולל הרכבה מלאה בבית הלקוח על ידי צוות מקצועי.","en":"Production time 7–14 business days. Delivery includes full in-home assembly by a professional team."}},
   {"key":"warranty","enabled":true,"showDimensions":false,"image":"","bullets":[],
    "title":{"he":"אחריות","en":"Warranty"},
    "body":{"he":"אחריות יצרן לשנתיים על המסגרת והתפרים. אחריות אינה מכסה בלאי טבעי או נזק משימוש לא נכון.","en":"2-year manufacturer warranty on the frame and stitching. Warranty excludes natural wear or damage from misuse."}},
   {"key":"additional","enabled":true,"showDimensions":false,"image":"","bullets":[],
    "title":{"he":"מידע נוסף","en":"Additional Information"},
    "body":{"he":"ניתן להזמין במידות מותאמות אישית ובתוספות שונות. צרו קשר עם שירות הלקוחות לכל בקשה מיוחדת.","en":"Custom sizes and add-ons are available. Contact customer service for any special request."}}
 ]'::jsonb,
 0)
on conflict (slug) do nothing;
