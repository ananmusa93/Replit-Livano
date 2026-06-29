import 'server-only';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import type { LocalizedText } from '@/lib/utils';

/**
 * Admin Reviews moderation data layer. Service-role client (product_reviews is
 * public-read for is_visible=true; writes are service-role). WHO may call these is
 * gated by `content.manage` in the Server Actions. Customer-submitted reviews land
 * is_visible=false (pending) — the admin approves (visible) / hides / deletes.
 */

const empty: LocalizedText = { he: '', en: '' };

function asLocalized(v: unknown): LocalizedText {
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return { he: typeof o.he === 'string' ? o.he : '', en: typeof o.en === 'string' ? o.en : '' };
  }
  return { ...empty };
}

export type ReviewStatusFilter = 'pending' | 'visible' | 'all';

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
  isVisible: boolean;
  isVerified: boolean;
  createdAt: string;
};

export type ReviewListResult = { rows: AdminReviewRow[]; total: number };

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

export type ListReviewsParams = { status?: ReviewStatusFilter; page?: number; pageSize?: number };

export async function listReviewsAdmin(params: ListReviewsParams = {}): Promise<ReviewListResult> {
  const admin = getSupabaseAdmin();
  const status: ReviewStatusFilter = params.status ?? 'pending';
  const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(params.pageSize ?? DEFAULT_PAGE_SIZE)));

  const applyFilter = (q: any) => (status === 'all' ? q : q.eq('is_visible', status === 'visible'));

  const { count, error: countError } = await applyFilter(
    admin.from('product_reviews').select('id', { count: 'exact', head: true }),
  );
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

  const { data, error } = await applyFilter(
    admin.from('product_reviews').select('id, product_id, author, city, email, rating, body, is_visible, is_verified, created_at'),
  )
    .order('created_at', { ascending: false })
    .range(from, to);

  if (error || !data) {
    console.error('[listReviewsAdmin] fetch failed:', error);
    return { rows: [], total };
  }

  // Batch product name/slug for the page.
  const productIds = Array.from(new Set(data.map((r: Record<string, any>) => r.product_id as string).filter(Boolean)));
  const products = new Map<string, { name: LocalizedText; slug: string }>();
  if (productIds.length) {
    const { data: prods } = await admin.from('products').select('id, name, slug').in('id', productIds);
    for (const p of prods ?? []) products.set(p.id as string, { name: asLocalized(p.name), slug: (p.slug as string) ?? '' });
  }

  const rows: AdminReviewRow[] = data.map((r: Record<string, any>) => {
    const prod = products.get(r.product_id as string);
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
      isVisible: !!r.is_visible,
      isVerified: !!r.is_verified,
      createdAt: (r.created_at as string) ?? '',
    };
  });

  return { rows, total };
}

/** Counts for the status tabs. */
export async function getReviewStatusCounts(): Promise<{ pending: number; visible: number; all: number }> {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin.from('product_reviews').select('is_visible');
  if (error || !data) return { pending: 0, visible: 0, all: 0 };
  let visible = 0;
  for (const r of data) if (r.is_visible) visible += 1;
  return { pending: data.length - visible, visible, all: data.length };
}

export async function setReviewVisible(id: string, isVisible: boolean): Promise<void> {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin.from('product_reviews').update({ is_visible: isVisible }).eq('id', id).select('id').maybeSingle();
  if (error) throw new Error(error.message || 'Could not update the review.');
  if (!data) throw new Error('Review not found.');
}

export async function deleteReview(id: string): Promise<void> {
  const admin = getSupabaseAdmin();
  const { error } = await admin.from('product_reviews').delete().eq('id', id);
  if (error) throw new Error(error.message || 'Could not delete the review.');
}
