import 'server-only';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import type { LocalizedText } from '@/lib/utils';
import type { ReviewMedia } from '@/lib/configurator/types';

/**
 * Admin Reviews moderation data layer. Service-role client (writes); WHO may call
 * these is gated by `content.manage` in the Server Actions. 3-state moderation:
 * pending → approved / rejected. `is_visible` is kept in sync (approved ⇔ true) so
 * the storefront public read is unchanged — nothing is public until approved.
 * Admin can also edit the review content + attach media (pictures + video).
 */

const empty: LocalizedText = { he: '', en: '' };

function asLocalized(v: unknown): LocalizedText {
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return { he: typeof o.he === 'string' ? o.he : '', en: typeof o.en === 'string' ? o.en : '' };
  }
  return { ...empty };
}

function asMedia(v: unknown): ReviewMedia[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((m: any) => m && (m.type === 'image' || m.type === 'video') && typeof m.url === 'string' && m.url.trim())
    .map((m: any) => ({ type: m.type as 'image' | 'video', url: (m.url as string).trim() }));
}

export type ReviewStatus = 'pending' | 'approved' | 'rejected';
export type ReviewStatusFilter = ReviewStatus | 'all';

export type AdminReviewRow = {
  id: string;
  productId: string;
  productName: LocalizedText;
  productSlug: string;
  author: string;
  city: string;
  email: string;
  rating: number;
  text: LocalizedText;
  media: ReviewMedia[];
  status: string;
  createdAt: string;
};

export type ReviewListResult = { rows: AdminReviewRow[]; total: number };

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;
const SELECT = 'id, product_id, author, city, email, rating, body, media, status, created_at';

export type ListReviewsParams = { status?: ReviewStatusFilter; page?: number; pageSize?: number };

async function attachProducts(
  admin: ReturnType<typeof getSupabaseAdmin>,
  rows: Record<string, any>[],
): Promise<Map<string, { name: LocalizedText; slug: string }>> {
  const ids = Array.from(new Set(rows.map((r) => r.product_id as string).filter(Boolean)));
  const map = new Map<string, { name: LocalizedText; slug: string }>();
  if (!ids.length) return map;
  const { data } = await admin.from('products').select('id, name, slug').in('id', ids);
  for (const p of data ?? []) map.set(p.id as string, { name: asLocalized(p.name), slug: (p.slug as string) ?? '' });
  return map;
}

function toRow(r: Record<string, any>, prod?: { name: LocalizedText; slug: string }): AdminReviewRow {
  return {
    id: r.id as string,
    productId: (r.product_id as string) ?? '',
    productName: prod?.name ?? { ...empty },
    productSlug: prod?.slug ?? '',
    author: (r.author as string) ?? '',
    city: (r.city as string) ?? '',
    email: (r.email as string) ?? '',
    rating: Number(r.rating ?? 0),
    text: asLocalized(r.body),
    media: asMedia(r.media),
    status: (r.status as string) ?? 'pending',
    createdAt: (r.created_at as string) ?? '',
  };
}

export async function listReviewsAdmin(params: ListReviewsParams = {}): Promise<ReviewListResult> {
  const admin = getSupabaseAdmin();
  const status: ReviewStatusFilter = params.status ?? 'pending';
  const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(params.pageSize ?? DEFAULT_PAGE_SIZE)));
  const applyFilter = (q: any) => (status === 'all' ? q : q.eq('status', status));

  const { count, error: countError } = await applyFilter(admin.from('product_reviews').select('id', { count: 'exact', head: true }));
  if (countError) {
    console.error('[listReviewsAdmin] count failed:', countError);
    return { rows: [], total: 0 };
  }
  const total = count ?? 0;
  if (total === 0) return { rows: [], total: 0 };

  const maxPage = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(1, Math.floor(params.page ?? 1)), maxPage);
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const { data, error } = await applyFilter(admin.from('product_reviews').select(SELECT))
    .order('created_at', { ascending: false })
    .range(from, to);
  if (error || !data) {
    console.error('[listReviewsAdmin] fetch failed:', error);
    return { rows: [], total };
  }

  const products = await attachProducts(admin, data);
  return { rows: data.map((r: Record<string, any>) => toRow(r, products.get(r.product_id as string))), total };
}

export async function getReviewStatusCounts(): Promise<{ pending: number; approved: number; rejected: number; all: number }> {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin.from('product_reviews').select('status');
  if (error || !data) return { pending: 0, approved: 0, rejected: 0, all: 0 };
  const out = { pending: 0, approved: 0, rejected: 0, all: data.length };
  for (const r of data) {
    const s = (r.status as string) ?? 'pending';
    if (s === 'approved') out.approved += 1;
    else if (s === 'rejected') out.rejected += 1;
    else out.pending += 1;
  }
  return out;
}

export async function getReviewForAdmin(id: string): Promise<AdminReviewRow | null> {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin.from('product_reviews').select(SELECT).eq('id', id).maybeSingle();
  if (error || !data) return null;
  const products = await attachProducts(admin, [data]);
  return toRow(data, products.get(data.product_id as string));
}

// ── Mutations ─────────────────────────────────────────────────────────────────

export async function setReviewStatus(id: string, status: ReviewStatus): Promise<void> {
  if (!['pending', 'approved', 'rejected'].includes(status)) throw new Error('Invalid status.');
  const admin = getSupabaseAdmin();
  // is_visible mirrors approved so the storefront public read stays correct.
  const { data, error } = await admin
    .from('product_reviews')
    .update({ status, is_visible: status === 'approved' })
    .eq('id', id)
    .select('id')
    .maybeSingle();
  if (error) throw new Error(error.message || 'Could not update the review.');
  if (!data) throw new Error('Review not found.');
}

export interface UpdateReviewInput {
  author: string;
  city: string;
  rating: number;
  text: LocalizedText;
  media: ReviewMedia[];
}

export async function updateReview(id: string, input: UpdateReviewInput): Promise<void> {
  const admin = getSupabaseAdmin();
  const rating = Math.min(5, Math.max(1, Math.round(Number(input.rating) || 5)));
  const { data, error } = await admin
    .from('product_reviews')
    .update({
      author: input.author?.trim() || 'Anonymous',
      city: input.city?.trim() || null,
      rating,
      body: { he: input.text?.he ?? '', en: input.text?.en ?? '' },
      media: asMedia(input.media),
    })
    .eq('id', id)
    .select('id')
    .maybeSingle();
  if (error) throw new Error(error.message || 'Could not save the review.');
  if (!data) throw new Error('Review not found.');
}

export async function deleteReview(id: string): Promise<void> {
  const admin = getSupabaseAdmin();
  const { error } = await admin.from('product_reviews').delete().eq('id', id);
  if (error) throw new Error(error.message || 'Could not delete the review.');
}
