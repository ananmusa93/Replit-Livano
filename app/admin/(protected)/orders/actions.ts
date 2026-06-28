'use server';

import {
  updateOrderStatus,
  updateOrderPaymentStatus,
  updateOrderInternalNote,
} from '@/lib/server/admin/orders';
import { runWrite, revalidateAdmin, type ActionResult } from '@/lib/server/admin/action-helpers';
import { isOrderStatus, isPaymentStatus, type OrderStatus, type PaymentStatus } from '@/lib/config/order-statuses';

/**
 * Server Actions for the Orders admin — gated on `orders.manage` (the service-role
 * data layer bypasses RLS, so authorization lives HERE). The order snapshot is
 * immutable; only status / payment / internal note are mutable.
 */

const LIST = '/admin/orders';

export async function updateOrderStatusAction(id: string, status: string): Promise<ActionResult> {
  return runWrite('orders.manage', async (session) => {
    if (!id) throw new Error('Missing order id.');
    if (!isOrderStatus(status)) throw new Error('Invalid order status.');
    await updateOrderStatus(id, status as OrderStatus, session.id);
    revalidateAdmin(LIST, `${LIST}/${id}`);
    return { id };
  });
}

export async function updateOrderPaymentStatusAction(id: string, paymentStatus: string): Promise<ActionResult> {
  return runWrite('orders.manage', async (session) => {
    if (!id) throw new Error('Missing order id.');
    if (!isPaymentStatus(paymentStatus)) throw new Error('Invalid payment status.');
    await updateOrderPaymentStatus(id, paymentStatus as PaymentStatus, session.id);
    revalidateAdmin(LIST, `${LIST}/${id}`);
    return { id };
  });
}

export async function updateOrderInternalNoteAction(id: string, note: string): Promise<ActionResult> {
  return runWrite('orders.manage', async (session) => {
    if (!id) throw new Error('Missing order id.');
    await updateOrderInternalNote(id, typeof note === 'string' ? note : '', session.id);
    revalidateAdmin(LIST, `${LIST}/${id}`);
    return { id };
  });
}
