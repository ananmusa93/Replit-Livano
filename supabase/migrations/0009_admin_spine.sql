-- 0009_admin_spine.sql
-- Admin foundation kit: widen the publish-status domain so entities can be ARCHIVED.
--
-- Context: the admin editors now expose a draft / published / archived lifecycle
-- (PublishControls). `pages` already allows 'archived' (see 0003); `products` and
-- `blog_posts` were constrained to ('draft','published'). This widens those two
-- CHECKs to include 'archived'.
--
-- Scope is deliberately minimal: NO default change, NO new tables, NO data writes.
-- The default stays 'published' (unchanged); existing rows are untouched and
-- remain valid (we only ADD an allowed value).
--
-- Idempotent: drop-if-exists + recreate. Re-running is safe — every run ends with
-- the constraint defined exactly once. Widening can never fail validation because
-- all existing values ('draft','published') are still permitted.
--
-- NOTE: detail_status ('draft','published' — PDP readiness, see 0005) is a
-- separate concept and is intentionally left unchanged (a PDP is not "archived").

-- products.status: draft | published | archived
alter table products drop constraint if exists products_status_check;
alter table products
  add constraint products_status_check
  check (status in ('draft', 'published', 'archived'));

-- blog_posts.status: draft | published | archived
alter table blog_posts drop constraint if exists blog_posts_status_check;
alter table blog_posts
  add constraint blog_posts_status_check
  check (status in ('draft', 'published', 'archived'));
