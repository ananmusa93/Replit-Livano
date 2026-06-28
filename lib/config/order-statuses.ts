import type { LocalizedText } from '@/lib/utils';
import type { PaymentMethod } from '@/lib/cart/types';

/**
 * Order lifecycle config — the single source of truth for order statuses,
 * payment statuses and payment-method labels (Orders module). Config-driven:
 * change a label/color or add a status with one entry here; nothing else changes.
 * The lifecycle is the custom-furniture (made-to-order) flow.
 */

export type OrderStatus =
  | 'new'
  | 'confirmed'
  | 'in_production'
  | 'ready_for_delivery'
  | 'out_for_delivery'
  | 'delivered'
  | 'completed'
  | 'cancelled';

export interface OrderStatusDef {
  value: OrderStatus;
  label: LocalizedText;
  /** Tailwind badge classes (bg + text). */
  badge: string;
}

export const ORDER_STATUSES: OrderStatusDef[] = [
  { value: 'new', label: { he: 'חדש', en: 'New' }, badge: 'bg-sky-50 text-sky-700' },
  { value: 'confirmed', label: { he: 'מאושר', en: 'Confirmed' }, badge: 'bg-blue-50 text-blue-700' },
  { value: 'in_production', label: { he: 'בייצור', en: 'In production' }, badge: 'bg-amber-50 text-amber-700' },
  { value: 'ready_for_delivery', label: { he: 'מוכן למשלוח', en: 'Ready for delivery' }, badge: 'bg-indigo-50 text-indigo-700' },
  { value: 'out_for_delivery', label: { he: 'יצא למשלוח', en: 'Out for delivery' }, badge: 'bg-purple-50 text-purple-700' },
  { value: 'delivered', label: { he: 'נמסר', en: 'Delivered' }, badge: 'bg-teal-50 text-teal-700' },
  { value: 'completed', label: { he: 'הושלם', en: 'Completed' }, badge: 'bg-emerald-50 text-emerald-700' },
  { value: 'cancelled', label: { he: 'בוטל', en: 'Cancelled' }, badge: 'bg-red-50 text-red-700' },
];

/** The ordered lifecycle stages (excludes the terminal `cancelled`). */
export const ORDER_STATUS_FLOW: OrderStatus[] = [
  'new',
  'confirmed',
  'in_production',
  'ready_for_delivery',
  'out_for_delivery',
  'delivered',
  'completed',
];

export const DEFAULT_ORDER_STATUS: OrderStatus = 'new';

const STATUS_MAP = new Map(ORDER_STATUSES.map((s) => [s.value, s]));

export function isOrderStatus(v: unknown): v is OrderStatus {
  return typeof v === 'string' && STATUS_MAP.has(v as OrderStatus);
}
export function orderStatusDef(v: string): OrderStatusDef | undefined {
  return STATUS_MAP.get(v as OrderStatus);
}
export function orderStatusLabel(v: string): LocalizedText {
  return STATUS_MAP.get(v as OrderStatus)?.label ?? { he: v, en: v };
}
export function orderStatusBadge(v: string): string {
  return STATUS_MAP.get(v as OrderStatus)?.badge ?? 'bg-sand-100 text-ink-muted';
}

/* ── Payment status ──────────────────────────────────────────────────────── */
export type PaymentStatus = 'pending' | 'paid' | 'refunded';

export interface PaymentStatusDef {
  value: PaymentStatus;
  label: LocalizedText;
  badge: string;
}

export const PAYMENT_STATUSES: PaymentStatusDef[] = [
  { value: 'pending', label: { he: 'ממתין לתשלום', en: 'Pending' }, badge: 'bg-amber-50 text-amber-700' },
  { value: 'paid', label: { he: 'שולם', en: 'Paid' }, badge: 'bg-emerald-50 text-emerald-700' },
  { value: 'refunded', label: { he: 'הוחזר', en: 'Refunded' }, badge: 'bg-slate-100 text-slate-600' },
];

const PAYMENT_STATUS_MAP = new Map(PAYMENT_STATUSES.map((s) => [s.value, s]));

export function isPaymentStatus(v: unknown): v is PaymentStatus {
  return typeof v === 'string' && PAYMENT_STATUS_MAP.has(v as PaymentStatus);
}
export function paymentStatusLabel(v: string): LocalizedText {
  return PAYMENT_STATUS_MAP.get(v as PaymentStatus)?.label ?? { he: v, en: v };
}
export function paymentStatusBadge(v: string): string {
  return PAYMENT_STATUS_MAP.get(v as PaymentStatus)?.badge ?? 'bg-sand-100 text-ink-muted';
}

/* ── Payment methods (labels for display; no gateway) ────────────────────── */
export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, LocalizedText> = {
  cod: { he: 'תשלום במזומן/כרטיס בעת המסירה', en: 'Cash on delivery' },
  card: { he: 'כרטיס אשראי / חיוב', en: 'Credit / Debit card' },
  apple_pay: { he: 'Apple Pay', en: 'Apple Pay' },
  google_pay: { he: 'Google Pay', en: 'Google Pay' },
};

export function paymentMethodLabel(v: string): LocalizedText {
  return PAYMENT_METHOD_LABELS[v as PaymentMethod] ?? { he: v, en: v };
}

export function isPaymentMethod(v: unknown): v is PaymentMethod {
  return typeof v === 'string' && v in PAYMENT_METHOD_LABELS;
}
