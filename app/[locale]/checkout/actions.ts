'use server';

import { placeOrder, type PlaceOrderInput } from '@/lib/server/orders';

/**
 * Public storefront action: persist a checkout into a real order (status 'new').
 * Server-authoritative pricing happens in placeOrder. Returns the generated order
 * number; the client keeps the WhatsApp handoff regardless (a failure here must
 * not block the sale — the caller falls back to a local number).
 */

export type PlaceOrderResult = { ok: true; id: string; orderNumber: string } | { ok: false; error: string };

export async function placeOrderAction(input: PlaceOrderInput): Promise<PlaceOrderResult> {
  try {
    const { id, orderNumber } = await placeOrder(input);
    return { ok: true, id, orderNumber };
  } catch (err) {
    console.error('[placeOrderAction] failed:', err);
    return { ok: false, error: err instanceof Error ? err.message : 'Could not place the order.' };
  }
}
