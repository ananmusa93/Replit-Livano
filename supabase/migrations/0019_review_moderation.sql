-- LivanoHome Storefront — 0019: review moderation status + media
-- ---------------------------------------------------------------------------
-- Upgrades the review moderation model to a 3-state status (pending / approved /
-- rejected) and adds editable media (pictures + video) the admin can attach.
--
--   * status — the moderation queue state. Backfilled from is_visible (true →
--     approved, else pending). is_visible is kept in sync (approved ⇔ true) so the
--     storefront public read (is_visible=true) is unchanged — NOTHING is public
--     until the admin approves it.
--   * media  — jsonb array [{type:'image'|'video', url}]; url is a storage path or
--     absolute URL (resolved by imageUrl()). Authored in the admin review editor.
--
-- Run AFTER 0018. Additive + idempotent.
-- ===========================================================================

alter table product_reviews add column if not exists status text not null default 'pending';
alter table product_reviews add column if not exists media jsonb not null default '[]'::jsonb;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'product_reviews_status_check') then
    alter table product_reviews add constraint product_reviews_status_check
      check (status in ('pending', 'approved', 'rejected'));
  end if;
end $$;

-- Backfill status from the existing is_visible flag (one-time; idempotent — only
-- rows still at the 'pending' default are touched).
update product_reviews set status = 'approved' where is_visible = true and status = 'pending';

create index if not exists product_reviews_status_idx on product_reviews (status);
