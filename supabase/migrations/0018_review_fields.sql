-- LivanoHome Storefront — 0018: review submission fields
-- ---------------------------------------------------------------------------
-- Makes storefront review submission real. The 0005 `product_reviews` table has
-- author/rating/body/is_visible; this adds the optional contact fields the public
-- review form collects (email kept private; city shown on the review card).
--
-- Submission flow: the storefront posts via a SERVER ACTION using the service-role
-- client and inserts is_visible=FALSE (pending moderation) — the admin Reviews
-- module approves/hides/deletes. Public read (0005 RLS) only returns is_visible=true.
--
-- Run AFTER 0017. Additive + idempotent.
-- ===========================================================================

alter table product_reviews add column if not exists email text;  -- private (contact)
alter table product_reviews add column if not exists city text;   -- shown on the review card

-- Faster moderation queue + product detail reads.
create index if not exists product_reviews_visible_idx on product_reviews (is_visible);
