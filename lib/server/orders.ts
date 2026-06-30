import 'server-only';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { getSiteSettings } from '@/lib/server/settings';
import { linkWishlistToCustomer, readDeviceIdFromCookie } from '@/lib/server/wishlist';
import { isPaymentMethod } from '@/lib/config/order-statuses';
import type { DiscountType, LocalizedText } from '@/lib/utils';
import type { PaymentMethod } from '@/lib/cart/types';
import type { Selections } from '@/lib/configurator/types';

/**
 * Order capture (storefront → DB). Runs server-side with the SERVICE-ROLE client
 * (orders are RLS-private; no anon insert policy). The server is AUTHORITATIVE for
 * money: it recomputes line totals, subtotal and shipping (from Settings) — the
 * client's totals are never trusted. Returns the server-generated order number.
 *
 * v1 trusts the per-unit price snapshot from the cart (which the configurator
 * computed); full server-side re-pricing from product + selections is a later
 * hardening step. Note: this is an unauthenticated public action — abuse
 * (rate-limiting / spam protection) is a follow-up.
 */

export interface PlaceOrderItemInput {
  productId?: string;
  productSlug?: string;
  name: LocalizedText;
  image?: string;
  basePrice?: number;
  discountType?: DiscountType | null;
  discountValue?: number | null;
  quantity: number;
  unitPrice: number;
  priceOnRequest?: boolean;
  configSummary?: LocalizedText;
  selections?: Selections;
}

export interface PlaceOrderInput {
  customer: {
    fullName: string;
    email: string;
    phone: string;
    country?: string;
    city: string;
    address: string;
    note?: string;
  };
  paymentMethod: PaymentMethod | string;
  locale: string;
  items: PlaceOrderItemInput[];
}

const empty: LocalizedText = { he: '', en: '' };

function lt(v: unknown): LocalizedText {
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return { he: typeof o.he === 'string' ? o.he : '', en: typeof o.en === 'string' ? o.en : '' };
  }
  return { ...empty };
}
function money(n: unknown): number {
  const v = typeof n === 'number' ? n : Number(n);
  return Number.isFinite(v) && v > 0 ? Math.round(v * 100) / 100 : 0;
}
function qty(n: unknown): number {
  const v = Math.floor(typeof n === 'number' ? n : Number(n));
  return Number.isFinite(v) && v > 0 ? Math.min(v, 999) : 1;
}

export async function placeOrder(input: PlaceOrderInput): Promise<{ id: string; orderNumber: string }> {
  const c = input.customer;
  if (!c?.fullName?.trim() || !c?.email?.trim() || !c?.phone?.trim() || !c?.city?.trim() || !c?.address?.trim()) {
    throw new Error('Missing required customer details.');
  }
  if (!Array.isArray(input.items) || input.items.length === 0) {
    throw new Error('The cart is empty.');
  }
  if (input.items.length > 100) throw new Error('Too many items.');

  // Server-authoritative line items + subtotal.
  const items = input.items.map((it, i) => {
    const quantity = qty(it.quantity);
    const priceOnRequest = !!it.priceOnRequest;
    const unitPrice = priceOnRequest ? 0 : money(it.unitPrice);
    const lineTotal = priceOnRequest ? 0 : Math.round(unitPrice * quantity * 100) / 100;
    return {
      product_id: it.productId ? String(it.productId) : null,
      product_slug: it.productSlug ? String(it.productSlug) : null,
      name: lt(it.name),
      image: it.image ? String(it.image) : null,
      base_price: it.basePrice != null ? money(it.basePrice) : null,
      discount_type: it.discountType ?? null,
      discount_value: it.discountValue != null ? money(it.discountValue) : null,
      quantity,
      unit_price: unitPrice,
      line_total: lineTotal,
      price_on_request: priceOnRequest,
      config_summary: it.configSummary ? lt(it.configSummary) : null,
      selections: it.selections ?? null,
      position: i,
    };
  });

  const subtotal = Math.round(items.reduce((s, it) => s + it.line_total, 0) * 100) / 100;

  // Shipping is recomputed from Settings (never trusted from the client).
  const settings = await getSiteSettings();
  const freeShipping = subtotal >= settings.freeShippingThreshold;
  const shipping = subtotal > 0 && !freeShipping ? money(settings.shippingFee) : 0;
  const total = Math.round((subtotal + shipping) * 100) / 100;
  const hasPriceOnRequest = items.some((it) => it.price_on_request);
  const paymentMethod = isPaymentMethod(input.paymentMethod) ? input.paymentMethod : 'cod';
  const locale = input.locale === 'en' ? 'en' : 'he';

  const admin = getSupabaseAdmin();

  // Upsert the customer entity (keyed by lowercased email) so every order links to
  // an accumulating customer record. Best-effort: a failure here must not block the
  // order — it just leaves customer_id null (reconcilable from the email).
  let customerId: string | null = null;
  try {
    const emailKey = c.email.trim().toLowerCase();
    const { data: cust } = await admin
      .from('customers')
      .upsert(
        {
          email: emailKey,
          name: c.fullName.trim(),
          phone: c.phone.trim(),
          city: c.city.trim(),
          country: c.country?.trim() || null,
          address: c.address.trim(),
        },
        { onConflict: 'email' },
      )
      .select('id')
      .single();
    customerId = (cust?.id as string) ?? null;
    // Link the device's anonymous wishlist to this now-identified customer. The
    // device id is the server-set HttpOnly cookie (not client input) so it cannot
    // be forged to claim another visitor's wishlist.
    if (customerId) {
      const deviceId = readDeviceIdFromCookie();
      if (deviceId) await linkWishlistToCustomer(deviceId, customerId);
    }
  } catch (err) {
    console.error('[placeOrder] customer upsert/wishlist link failed (continuing):', err);
  }

  const { data: order, error } = await admin
    .from('orders')
    .insert({
      status: 'new',
      customer_id: customerId,
      customer_name: c.fullName.trim(),
      customer_email: c.email.trim(),
      customer_phone: c.phone.trim(),
      customer_country: c.country?.trim() || null,
      customer_city: c.city.trim(),
      customer_address: c.address.trim(),
      customer_note: c.note?.trim() || null,
      locale,
      payment_method: paymentMethod,
      payment_status: 'pending',
      subtotal,
      shipping,
      discount: 0,
      total,
      currency: 'ILS',
      has_price_on_request: hasPriceOnRequest,
    })
    .select('id, order_number')
    .single();

  if (error || !order) {
    throw new Error(error?.message || 'Could not place the order.');
  }

  const orderId = order.id as string;
  const { error: itemsError } = await admin
    .from('order_items')
    .insert(items.map((it) => ({ ...it, order_id: orderId })));

  if (itemsError) {
    // Best-effort rollback so we don't persist an order with no items. If the
    // rollback ITSELF fails (e.g. the same transient condition), log it loudly so
    // the orphan header can be reconciled — never swallow it silently. (Full
    // atomicity via a transactional RPC is a future hardening if volume grows.)
    const { error: rollbackError } = await admin.from('orders').delete().eq('id', orderId);
    if (rollbackError) {
      console.error(
        `[placeOrder] items insert failed AND rollback failed for ${order.order_number} (${orderId}) — an orphan order header may exist:`,
        rollbackError.message,
      );
    }
    throw new Error(itemsError.message || 'Could not save the order items.');
  }

  return { id: orderId, orderNumber: order.order_number as string };
}
