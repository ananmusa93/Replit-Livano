import 'server-only';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { isOrderStatus, isPaymentStatus, type OrderStatus, type PaymentStatus } from '@/lib/config/order-statuses';
import type { DiscountType, LocalizedText } from '@/lib/utils';
import type { PaymentMethod } from '@/lib/cart/types';
import type { Selections } from '@/lib/configurator/types';

/**
 * Admin Orders data layer. Service-role client (orders are RLS-private) — WHO may
 * call these is gated by capability checks in the Server Actions / pages
 * (orders.view / orders.manage), NOT by DB policies. Read-only on the snapshot;
 * the admin changes status / payment / internal note only.
 */

const empty: LocalizedText = { he: '', en: '' };

function asLocalized(v: unknown): LocalizedText {
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return { he: typeof o.he === 'string' ? o.he : '', en: typeof o.en === 'string' ? o.en : '' };
  }
  return { ...empty };
}

// ── List ────────────────────────────────────────────────────────────────────

export type AdminOrderListRow = {
  id: string;
  orderNumber: string;
  status: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  paymentMethod: string;
  paymentStatus: string;
  total: number;
  currency: string;
  itemCount: number;
  hasPriceOnRequest: boolean;
  placedAt: string;
};

export type OrderSort = 'placed' | 'total' | 'status' | 'number';
const SORT_COLUMNS: Record<OrderSort, string> = {
  placed: 'placed_at',
  total: 'total',
  status: 'status',
  number: 'order_number',
};

export type ListOrdersParams = {
  q?: string;
  status?: string;
  sort?: OrderSort;
  dir?: 'asc' | 'desc';
  page?: number;
  pageSize?: number;
};

export type OrderListResult = { rows: AdminOrderListRow[]; total: number };

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;
const LIST_COLUMNS =
  'id, order_number, status, customer_name, customer_email, customer_phone, payment_method, payment_status, total, currency, has_price_on_request, placed_at';

export async function listOrdersAdmin(params: ListOrdersParams = {}): Promise<OrderListResult> {
  const admin = getSupabaseAdmin();

  const sortKey: OrderSort = params.sort && params.sort in SORT_COLUMNS ? params.sort : 'placed';
  const ascending = params.dir === 'asc';
  const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(params.pageSize ?? DEFAULT_PAGE_SIZE)));

  const q = params.q?.trim().replace(/[%_,()*]/g, ' ').trim();
  const orFilter = q
    ? `order_number.ilike.*${q}*,customer_name.ilike.*${q}*,customer_email.ilike.*${q}*,customer_phone.ilike.*${q}*`
    : null;
  const status = params.status && isOrderStatus(params.status) ? params.status : null;

  const applyFilters = (query: any) => {
    let qy = query;
    if (status) qy = qy.eq('status', status);
    if (orFilter) qy = qy.or(orFilter);
    return qy;
  };

  const { count, error: countError } = await applyFilters(
    admin.from('orders').select('id', { count: 'exact', head: true }),
  );
  if (countError) {
    console.error('[listOrdersAdmin] count failed:', countError);
    return { rows: [], total: 0 };
  }
  const total = count ?? 0;
  if (total === 0) return { rows: [], total: 0 };

  const maxPage = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(1, Math.floor(params.page ?? 1)), maxPage);
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const { data, error } = await applyFilters(admin.from('orders').select(LIST_COLUMNS))
    .order(SORT_COLUMNS[sortKey], { ascending })
    .order('placed_at', { ascending: false })
    .range(from, to);

  if (error || !data) {
    console.error('[listOrdersAdmin] fetch failed:', error);
    return { rows: [], total };
  }

  // Per-page item counts (batched).
  const ids = data.map((r: Record<string, any>) => r.id as string);
  const counts = new Map<string, number>();
  if (ids.length) {
    const { data: itemRows } = await admin.from('order_items').select('order_id').in('order_id', ids);
    for (const r of itemRows ?? []) counts.set(r.order_id as string, (counts.get(r.order_id as string) ?? 0) + 1);
  }

  const rows: AdminOrderListRow[] = data.map((r: Record<string, any>) => ({
    id: r.id as string,
    orderNumber: (r.order_number as string) ?? '',
    status: (r.status as string) ?? 'new',
    customerName: (r.customer_name as string) ?? '',
    customerEmail: (r.customer_email as string) ?? '',
    customerPhone: (r.customer_phone as string) ?? '',
    paymentMethod: (r.payment_method as string) ?? 'cod',
    paymentStatus: (r.payment_status as string) ?? 'pending',
    total: Number(r.total ?? 0),
    currency: (r.currency as string) ?? 'ILS',
    itemCount: counts.get(r.id as string) ?? 0,
    hasPriceOnRequest: !!r.has_price_on_request,
    placedAt: (r.placed_at as string) ?? '',
  }));

  return { rows, total };
}

/** Counts per status (for the list summary cards). Small volume → tally in JS. */
export async function getOrderStatusCounts(): Promise<Record<string, number>> {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin.from('orders').select('status');
  if (error || !data) return {};
  const out: Record<string, number> = {};
  for (const r of data) {
    const s = (r.status as string) ?? 'new';
    out[s] = (out[s] ?? 0) + 1;
  }
  return out;
}

// ── Detail ──────────────────────────────────────────────────────────────────

export type AdminOrderItem = {
  id: string;
  productId: string | null;
  productSlug: string | null;
  name: LocalizedText;
  image: string | null;
  basePrice: number | null;
  discountType: DiscountType | null;
  discountValue: number | null;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  priceOnRequest: boolean;
  configSummary: LocalizedText | null;
  selections: Selections | null;
};

export type AdminOrder = {
  id: string;
  orderNumber: string;
  status: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerCountry: string | null;
  customerCity: string;
  customerAddress: string;
  customerNote: string | null;
  locale: string;
  paymentMethod: string;
  paymentStatus: string;
  subtotal: number;
  shipping: number;
  discount: number;
  total: number;
  currency: string;
  hasPriceOnRequest: boolean;
  internalNote: string | null;
  placedAt: string;
  updatedAt: string;
  items: AdminOrderItem[];
};

export async function getOrderForAdmin(id: string): Promise<AdminOrder | null> {
  const admin = getSupabaseAdmin();
  const { data: o, error } = await admin.from('orders').select('*').eq('id', id).maybeSingle();
  if (error || !o) return null;

  const { data: itemRows } = await admin
    .from('order_items')
    .select('*')
    .eq('order_id', id)
    .order('position', { ascending: true });

  const items: AdminOrderItem[] = (itemRows ?? []).map((r: Record<string, any>) => ({
    id: r.id as string,
    productId: (r.product_id as string | null) ?? null,
    productSlug: (r.product_slug as string | null) ?? null,
    name: asLocalized(r.name),
    image: (r.image as string | null) ?? null,
    basePrice: r.base_price != null ? Number(r.base_price) : null,
    discountType: (r.discount_type as DiscountType | null) ?? null,
    discountValue: r.discount_value != null ? Number(r.discount_value) : null,
    quantity: Number(r.quantity ?? 1),
    unitPrice: Number(r.unit_price ?? 0),
    lineTotal: Number(r.line_total ?? 0),
    priceOnRequest: !!r.price_on_request,
    configSummary: r.config_summary ? asLocalized(r.config_summary) : null,
    selections: (r.selections as Selections | null) ?? null,
  }));

  return {
    id: o.id as string,
    orderNumber: (o.order_number as string) ?? '',
    status: (o.status as string) ?? 'new',
    customerName: (o.customer_name as string) ?? '',
    customerEmail: (o.customer_email as string) ?? '',
    customerPhone: (o.customer_phone as string) ?? '',
    customerCountry: (o.customer_country as string | null) ?? null,
    customerCity: (o.customer_city as string) ?? '',
    customerAddress: (o.customer_address as string) ?? '',
    customerNote: (o.customer_note as string | null) ?? null,
    locale: (o.locale as string) ?? 'he',
    paymentMethod: (o.payment_method as string) ?? 'cod',
    paymentStatus: (o.payment_status as string) ?? 'pending',
    subtotal: Number(o.subtotal ?? 0),
    shipping: Number(o.shipping ?? 0),
    discount: Number(o.discount ?? 0),
    total: Number(o.total ?? 0),
    currency: (o.currency as string) ?? 'ILS',
    hasPriceOnRequest: !!o.has_price_on_request,
    internalNote: (o.internal_note as string | null) ?? null,
    placedAt: (o.placed_at as string) ?? '',
    updatedAt: (o.updated_at as string) ?? '',
    items,
  };
}

// ── Mutations ─────────────────────────────────────────────────────────────────

async function patchOrder(id: string, patch: Record<string, unknown>): Promise<void> {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin.from('orders').update(patch).eq('id', id).select('id').maybeSingle();
  if (error) throw new Error(error.message || 'Could not update the order.');
  if (!data) throw new Error('Order not found.');
}

export async function updateOrderStatus(id: string, status: OrderStatus, actorId?: string): Promise<void> {
  if (!isOrderStatus(status)) throw new Error('Invalid order status.');
  await patchOrder(id, { status, updated_by: actorId ?? null });
}

export async function updateOrderPaymentStatus(id: string, paymentStatus: PaymentStatus, actorId?: string): Promise<void> {
  if (!isPaymentStatus(paymentStatus)) throw new Error('Invalid payment status.');
  await patchOrder(id, { payment_status: paymentStatus, updated_by: actorId ?? null });
}

export async function updateOrderInternalNote(id: string, note: string, actorId?: string): Promise<void> {
  await patchOrder(id, { internal_note: note.trim() ? note.trim() : null, updated_by: actorId ?? null });
}
