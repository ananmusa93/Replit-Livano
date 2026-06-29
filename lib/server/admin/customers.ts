import 'server-only';
import { getSupabaseAdmin } from '@/lib/supabase/admin';

/**
 * Admin Customers data layer (CRM). Service-role client (customers + orders are
 * RLS-private) — WHO may call these is gated by capability checks in the Server
 * Actions / pages (customers.view / customers.manage). Order aggregates (count /
 * spent / last) are batched per page; the profile pulls the customer's orders.
 */

// ── List ──────────────────────────────────────────────────────────────────

export type AdminCustomerListRow = {
  id: string;
  email: string;
  name: string;
  phone: string;
  city: string;
  orderCount: number;
  totalSpent: number;
  lastOrderAt: string | null;
  createdAt: string;
};

export type CustomerSort = 'name' | 'email' | 'created';
const SORT_COLUMNS: Record<CustomerSort, string> = {
  name: 'name',
  email: 'email',
  created: 'created_at',
};

export type ListCustomersParams = {
  q?: string;
  sort?: CustomerSort;
  dir?: 'asc' | 'desc';
  page?: number;
  pageSize?: number;
};

export type CustomerListResult = { rows: AdminCustomerListRow[]; total: number };

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

type OrderAgg = { count: number; spent: number; last: string | null };

/** Batched per-customer order aggregates (count / total spent / last order). */
async function loadOrderAggregates(
  admin: ReturnType<typeof getSupabaseAdmin>,
  ids: string[],
): Promise<Map<string, OrderAgg>> {
  const map = new Map<string, OrderAgg>();
  if (ids.length === 0) return map;
  const { data } = await admin.from('orders').select('customer_id, total, placed_at').in('customer_id', ids);
  for (const r of data ?? []) {
    const cid = r.customer_id as string | null;
    if (!cid) continue;
    const agg = map.get(cid) ?? { count: 0, spent: 0, last: null };
    agg.count += 1;
    agg.spent += Number(r.total ?? 0);
    const placed = r.placed_at as string | null;
    if (placed && (!agg.last || placed > agg.last)) agg.last = placed;
    map.set(cid, agg);
  }
  return map;
}

export async function listCustomersAdmin(params: ListCustomersParams = {}): Promise<CustomerListResult> {
  const admin = getSupabaseAdmin();

  const sortKey: CustomerSort = params.sort && params.sort in SORT_COLUMNS ? params.sort : 'created';
  const ascending = params.dir === 'asc';
  const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(params.pageSize ?? DEFAULT_PAGE_SIZE)));

  const q = params.q?.trim().replace(/[%_,()*]/g, ' ').trim();
  const orFilter = q ? `name.ilike.*${q}*,email.ilike.*${q}*,phone.ilike.*${q}*` : null;

  const applyFilters = (query: any) => (orFilter ? query.or(orFilter) : query);

  const { count, error: countError } = await applyFilters(
    admin.from('customers').select('id', { count: 'exact', head: true }),
  );
  if (countError) {
    console.error('[listCustomersAdmin] count failed:', countError);
    return { rows: [], total: 0 };
  }
  const total = count ?? 0;
  if (total === 0) return { rows: [], total: 0 };

  const maxPage = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(1, Math.floor(params.page ?? 1)), maxPage);
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const { data, error } = await applyFilters(
    admin.from('customers').select('id, email, name, phone, city, created_at'),
  )
    .order(SORT_COLUMNS[sortKey], { ascending, nullsFirst: false })
    .order('created_at', { ascending: false })
    .range(from, to);

  if (error || !data) {
    console.error('[listCustomersAdmin] fetch failed:', error);
    return { rows: [], total };
  }

  const aggregates = await loadOrderAggregates(admin, data.map((r: Record<string, any>) => r.id as string));

  const rows: AdminCustomerListRow[] = data.map((r: Record<string, any>) => {
    const agg = aggregates.get(r.id as string);
    return {
      id: r.id as string,
      email: (r.email as string) ?? '',
      name: (r.name as string) ?? '',
      phone: (r.phone as string) ?? '',
      city: (r.city as string) ?? '',
      orderCount: agg?.count ?? 0,
      totalSpent: agg?.spent ?? 0,
      lastOrderAt: agg?.last ?? null,
      createdAt: (r.created_at as string) ?? '',
    };
  });

  return { rows, total };
}

// ── Profile ───────────────────────────────────────────────────────────────

export type CustomerOrderRow = {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  total: number;
  currency: string;
  hasPriceOnRequest: boolean;
  placedAt: string;
};

export type AdminCustomer = {
  id: string;
  email: string;
  name: string;
  phone: string;
  city: string;
  country: string;
  address: string;
  notes: string;
  acceptsMarketing: boolean;
  createdAt: string;
  updatedAt: string;
  orders: CustomerOrderRow[];
  stats: { orderCount: number; totalSpent: number; lastOrderAt: string | null };
};

export async function getCustomerForAdmin(id: string): Promise<AdminCustomer | null> {
  const admin = getSupabaseAdmin();
  const { data: c, error } = await admin.from('customers').select('*').eq('id', id).maybeSingle();
  if (error || !c) return null;

  const { data: orderRows } = await admin
    .from('orders')
    .select('id, order_number, status, payment_status, total, currency, has_price_on_request, placed_at')
    .eq('customer_id', id)
    .order('placed_at', { ascending: false });

  const orders: CustomerOrderRow[] = (orderRows ?? []).map((r: Record<string, any>) => ({
    id: r.id as string,
    orderNumber: (r.order_number as string) ?? '',
    status: (r.status as string) ?? 'new',
    paymentStatus: (r.payment_status as string) ?? 'pending',
    total: Number(r.total ?? 0),
    currency: (r.currency as string) ?? 'ILS',
    hasPriceOnRequest: !!r.has_price_on_request,
    placedAt: (r.placed_at as string) ?? '',
  }));

  const totalSpent = orders.reduce((s, o) => s + o.total, 0);
  const lastOrderAt = orders[0]?.placedAt ?? null;

  return {
    id: c.id as string,
    email: (c.email as string) ?? '',
    name: (c.name as string) ?? '',
    phone: (c.phone as string) ?? '',
    city: (c.city as string) ?? '',
    country: (c.country as string) ?? '',
    address: (c.address as string) ?? '',
    notes: (c.notes as string) ?? '',
    acceptsMarketing: !!c.accepts_marketing,
    createdAt: (c.created_at as string) ?? '',
    updatedAt: (c.updated_at as string) ?? '',
    orders,
    stats: { orderCount: orders.length, totalSpent, lastOrderAt },
  };
}

// ── Save (contact + notes; email is the immutable key) ──────────────────────

export interface SaveCustomerInput {
  id: string;
  name?: string;
  phone?: string;
  city?: string;
  country?: string;
  address?: string;
  notes?: string;
  acceptsMarketing?: boolean;
}

export async function saveCustomer(input: SaveCustomerInput): Promise<void> {
  if (!input.id) throw new Error('Missing customer id.');
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('customers')
    .update({
      name: input.name?.trim() || null,
      phone: input.phone?.trim() || null,
      city: input.city?.trim() || null,
      country: input.country?.trim() || null,
      address: input.address?.trim() || null,
      notes: input.notes?.trim() || null,
      accepts_marketing: !!input.acceptsMarketing,
    })
    .eq('id', input.id)
    .select('id')
    .maybeSingle();
  if (error) throw new Error(error.message || 'Could not save the customer.');
  if (!data) throw new Error('Customer not found.');
}
