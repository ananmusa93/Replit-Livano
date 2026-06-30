import 'server-only';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import type { LocalizedText } from '@/lib/utils';

/**
 * Admin Wishlist insights (read-only). Service-role client (wishlist_items is
 * RLS-private); gated by `customers.view` in the pages (shows customer PII).
 * Two views: anonymous popularity (most-wishlisted products) and, per product,
 * the IDENTIFIED customers who saved it + the anonymous count. Plus a per-customer
 * list for the customer profile. Tallied in JS (modest volume; a SQL view is the
 * scale-up path).
 */

const empty: LocalizedText = { he: '', en: '' };

function asLocalized(v: unknown): LocalizedText {
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return { he: typeof o.he === 'string' ? o.he : '', en: typeof o.en === 'string' ? o.en : '' };
  }
  return { ...empty };
}

export type WishlistProductStat = {
  productId: string;
  productName: LocalizedText;
  slug: string;
  imagePath: string | null;
  totalSaves: number;
  customerCount: number; // distinct identified customers
};

/** Most-wishlisted products (desc), with how many identified customers saved each. */
export async function getWishlistProductStats(): Promise<WishlistProductStat[]> {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin.from('wishlist_items').select('product_id, customer_id, device_id');
  if (error || !data || data.length === 0) return [];

  // `totalSaves` counts DISTINCT savers (a customer counted once across all their
  // devices; each anonymous device once) so the same person saving on phone + laptop
  // doesn't double-count. `customerCount` = distinct identified customers.
  const savers = new Map<string, Set<string>>();
  const customers = new Map<string, Set<string>>();
  for (const r of data) {
    const pid = r.product_id as string;
    if (!pid) continue;
    const saverKey = r.customer_id ? `c:${r.customer_id}` : `d:${r.device_id ?? ''}`;
    let s = savers.get(pid);
    if (!s) savers.set(pid, (s = new Set<string>()));
    s.add(saverKey);
    if (r.customer_id) {
      let c = customers.get(pid);
      if (!c) customers.set(pid, (c = new Set<string>()));
      c.add(r.customer_id as string);
    }
  }

  const ids = Array.from(savers.keys());
  const products = new Map<string, { name: LocalizedText; slug: string; image: string | null }>();
  const { data: prods } = await admin.from('products').select('id, name, slug, image_path').in('id', ids);
  for (const p of prods ?? []) {
    products.set(p.id as string, { name: asLocalized(p.name), slug: (p.slug as string) ?? '', image: (p.image_path as string | null) ?? null });
  }

  return ids
    .map((pid) => {
      const prod = products.get(pid);
      return {
        productId: pid,
        productName: prod?.name ?? { ...empty },
        slug: prod?.slug ?? '',
        imagePath: prod?.image ?? null,
        totalSaves: savers.get(pid)?.size ?? 0,
        customerCount: customers.get(pid)?.size ?? 0,
      };
    })
    .sort((a, b) => b.totalSaves - a.totalSaves);
}

export type WishlistCustomerRow = { customerId: string; name: string; email: string; savedAt: string };
export type WishlistProductDetail = {
  productId: string;
  productName: LocalizedText;
  slug: string;
  totalSaves: number;
  anonymousCount: number;
  customers: WishlistCustomerRow[];
};

/** Per-product: the identified customers who wishlisted it + the anonymous count. */
export async function getWishlistForProduct(productId: string): Promise<WishlistProductDetail | null> {
  const admin = getSupabaseAdmin();
  const { data: prod } = await admin.from('products').select('id, name, slug').eq('id', productId).maybeSingle();
  if (!prod) return null;

  const { data, error } = await admin
    .from('wishlist_items')
    .select('customer_id, device_id, created_at')
    .eq('product_id', productId)
    .order('created_at', { ascending: false });
  if (error) return { productId, productName: asLocalized(prod.name), slug: (prod.slug as string) ?? '', totalSaves: 0, anonymousCount: 0, customers: [] };

  const rows = data ?? [];

  // Distinct identified customers (latest save per customer) + distinct anonymous
  // devices. totalSaves = distinct savers (so cross-device dupes don't inflate it
  // and it agrees with customers + anonymous).
  const firstSeen = new Map<string, string>();
  const anonDevices = new Set<string>();
  for (const r of rows) {
    const cid = r.customer_id as string | null;
    if (cid) {
      if (!firstSeen.has(cid)) firstSeen.set(cid, (r.created_at as string) ?? '');
    } else if (r.device_id) {
      anonDevices.add(r.device_id as string);
    }
  }
  const anonymousCount = anonDevices.size;

  const customers: WishlistCustomerRow[] = [];
  if (firstSeen.size) {
    const { data: custs } = await admin.from('customers').select('id, name, email').in('id', Array.from(firstSeen.keys()));
    for (const c of custs ?? []) {
      customers.push({
        customerId: c.id as string,
        name: (c.name as string) ?? '',
        email: (c.email as string) ?? '',
        savedAt: firstSeen.get(c.id as string) ?? '',
      });
    }
    customers.sort((a, b) => (a.savedAt < b.savedAt ? 1 : -1));
  }

  return {
    productId,
    productName: asLocalized(prod.name),
    slug: (prod.slug as string) ?? '',
    totalSaves: firstSeen.size + anonymousCount,
    anonymousCount,
    customers,
  };
}

export type CustomerWishlistItem = { productId: string; productName: LocalizedText; slug: string; imagePath: string | null; savedAt: string };

/** The products a given customer has wishlisted (for the customer profile). */
export async function getCustomerWishlist(customerId: string): Promise<CustomerWishlistItem[]> {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('wishlist_items')
    .select('product_id, created_at')
    .eq('customer_id', customerId)
    .order('created_at', { ascending: false });
  if (error || !data || data.length === 0) return [];

  // Dedupe by product_id (a customer can have rows from multiple devices for the
  // same product). Rows are newest-first, so the first occurrence is the latest save.
  const seen = new Set<string>();
  const deduped = data.filter((r) => {
    const pid = r.product_id as string;
    if (!pid || seen.has(pid)) return false;
    seen.add(pid);
    return true;
  });

  const ids = Array.from(seen);
  const products = new Map<string, { name: LocalizedText; slug: string; image: string | null }>();
  const { data: prods } = await admin.from('products').select('id, name, slug, image_path').in('id', ids);
  for (const p of prods ?? []) {
    products.set(p.id as string, { name: asLocalized(p.name), slug: (p.slug as string) ?? '', image: (p.image_path as string | null) ?? null });
  }

  return deduped
    .filter((r) => products.has(r.product_id as string))
    .map((r) => {
      const prod = products.get(r.product_id as string)!;
      return {
        productId: r.product_id as string,
        productName: prod.name,
        slug: prod.slug,
        imagePath: prod.image,
        savedAt: (r.created_at as string) ?? '',
      };
    });
}
