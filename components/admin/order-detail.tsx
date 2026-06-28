'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import { ArrowLeft, ImageOff, Mail, Phone, MapPin } from 'lucide-react';
import { StoreImage } from '@/components/ui/store-image';
import { pick, formatPrice, cn } from '@/lib/utils';
import { Section } from './section';
import { SelectField } from './form-field';
import {
  ORDER_STATUSES,
  PAYMENT_STATUSES,
  orderStatusBadge,
  orderStatusLabel,
  paymentMethodLabel,
} from '@/lib/config/order-statuses';
import {
  updateOrderStatusAction,
  updateOrderPaymentStatusAction,
  updateOrderInternalNoteAction,
} from '@/app/admin/(protected)/orders/actions';
import type { AdminOrder } from '@/lib/server/admin/orders';

/**
 * Admin order detail. The line snapshot is read-only; the admin changes status,
 * payment status and the internal note (all gated on orders.manage — the controls
 * are disabled for view-only roles). Displayed in English (admin surface).
 */

const L = 'en' as const;

function fmtDateTime(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function OrderDetail({ order, canManage }: { order: AdminOrder; canManage: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [note, setNote] = useState(order.internalNote ?? '');

  const runStatus = (status: string) => {
    if (status === order.status) return;
    start(async () => {
      const res = await updateOrderStatusAction(order.id, status);
      if (res.ok) {
        toast.success('Status updated.');
        router.refresh();
      } else toast.error(res.error);
    });
  };

  const runPayment = (paymentStatus: string) => {
    if (paymentStatus === order.paymentStatus) return;
    start(async () => {
      const res = await updateOrderPaymentStatusAction(order.id, paymentStatus);
      if (res.ok) {
        toast.success('Payment status updated.');
        router.refresh();
      } else toast.error(res.error);
    });
  };

  const saveNote = () => {
    start(async () => {
      const res = await updateOrderInternalNoteAction(order.id, note);
      if (res.ok) {
        toast.success('Note saved.');
        router.refresh();
      } else toast.error(res.error);
    });
  };

  const money = (n: number) => formatPrice(n, L);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1.5 rounded-lg border border-sand-300 px-3 py-2 text-sm text-ink transition-colors hover:bg-sand-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
          >
            <ArrowLeft size={15} /> Orders
          </Link>
          <div>
            <h1 className="text-lg font-semibold text-ink" dir="ltr">{order.orderNumber}</h1>
            <p className="text-xs text-ink-muted">{fmtDateTime(order.placedAt)}</p>
          </div>
        </div>
        <span className={cn('inline-flex rounded-full px-3 py-1 text-sm font-medium', orderStatusBadge(order.status))}>
          {pick(orderStatusLabel(order.status), L)}
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        {/* Left: items + customer */}
        <div className="space-y-6">
          <Section title={`Items (${order.items.length})`}>
            <div className="divide-y divide-sand-200">
              {order.items.map((it) => (
                <div key={it.id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="relative grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-lg border border-sand-200 bg-sand-100 text-ink-muted">
                    {it.image ? (
                      <StoreImage path={it.image} alt="" fill context="thumb" className="object-cover" />
                    ) : (
                      <ImageOff size={16} />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-ink">{pick(it.name, L) || pick(it.name, 'he')}</p>
                    {it.configSummary && (pick(it.configSummary, L) || pick(it.configSummary, 'he')) && (
                      <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">{pick(it.configSummary, L) || pick(it.configSummary, 'he')}</p>
                    )}
                    <p className="mt-1 text-xs text-ink-muted">
                      {it.quantity} × {it.priceOnRequest ? <span className="italic">price on request</span> : money(it.unitPrice)}
                    </p>
                  </div>
                  <div className="shrink-0 text-end text-sm font-medium text-ink" dir="ltr">
                    {it.priceOnRequest ? '—' : money(it.lineTotal)}
                  </div>
                </div>
              ))}
            </div>

            {/* Totals */}
            <div className="mt-4 space-y-1.5 border-t border-sand-200 pt-4 text-sm">
              <Row label="Subtotal" value={money(order.subtotal)} />
              <Row label="Shipping" value={order.shipping === 0 ? 'Free' : money(order.shipping)} />
              {order.discount > 0 && <Row label="Discount" value={`- ${money(order.discount)}`} />}
              <div className="flex items-center justify-between border-t border-sand-200 pt-2 text-base font-bold text-ink">
                <span>Total</span>
                <span dir="ltr">{order.hasPriceOnRequest && order.total === 0 ? 'On request' : money(order.total)}</span>
              </div>
              {order.hasPriceOnRequest && (
                <p className="pt-1 text-xs text-ink-muted">Includes a price-on-request item — final total confirmed manually.</p>
              )}
            </div>
          </Section>

          <Section title="Customer">
            <div className="space-y-2 text-sm">
              <p className="font-medium text-ink">{order.customerName}</p>
              <p className="flex items-center gap-2 text-ink-muted" dir="ltr">
                <Mail size={14} /> <a href={`mailto:${order.customerEmail}`} className="hover:text-clay">{order.customerEmail}</a>
              </p>
              <p className="flex items-center gap-2 text-ink-muted" dir="ltr">
                <Phone size={14} /> <a href={`tel:${order.customerPhone}`} className="hover:text-clay">{order.customerPhone}</a>
              </p>
              <p className="flex items-start gap-2 text-ink-muted">
                <MapPin size={14} className="mt-0.5 shrink-0" />
                <span>
                  {order.customerAddress}, {order.customerCity}
                  {order.customerCountry ? `, ${order.customerCountry}` : ''}
                </span>
              </p>
              {order.customerNote && <p className="rounded-lg bg-sand-50 px-3 py-2 text-ink-muted">“{order.customerNote}”</p>}
            </div>
          </Section>
        </div>

        {/* Right: management rail */}
        <div className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <div className="space-y-4 rounded-2xl border border-sand-200 bg-white p-5">
            <h2 className="text-base font-semibold text-ink">Manage</h2>
            <SelectField
              label="Order status"
              value={order.status}
              onChange={runStatus}
              disabled={!canManage || pending}
              options={ORDER_STATUSES.map((s) => ({ value: s.value, label: pick(s.label, L) }))}
            />
            <SelectField
              label="Payment status"
              value={order.paymentStatus}
              onChange={runPayment}
              disabled={!canManage || pending}
              options={PAYMENT_STATUSES.map((s) => ({ value: s.value, label: pick(s.label, L) }))}
            />
            <div className="text-sm">
              <span className="text-ink-muted">Payment method: </span>
              <span className="text-ink">{pick(paymentMethodLabel(order.paymentMethod), L)}</span>
            </div>
          </div>

          <div className="space-y-3 rounded-2xl border border-sand-200 bg-white p-5">
            <h2 className="text-base font-semibold text-ink">Internal note</h2>
            <textarea
              rows={4}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              disabled={!canManage || pending}
              placeholder="Notes for staff (not visible to the customer)…"
              className="w-full rounded-lg border border-sand-300 bg-white px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-clay focus:outline-none focus:ring-1 focus:ring-clay disabled:bg-sand-100"
            />
            {canManage && (
              <button
                type="button"
                onClick={saveNote}
                disabled={pending || note === (order.internalNote ?? '')}
                className="inline-flex items-center justify-center rounded-lg bg-clay px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-clay-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2 disabled:opacity-50"
              >
                Save note
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-ink-muted">
      <span>{label}</span>
      <span className="text-ink" dir="ltr">{value}</span>
    </div>
  );
}
