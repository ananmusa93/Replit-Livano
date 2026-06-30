'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import { ArrowLeft, Mail, ShoppingBag, Wallet, CalendarClock, Heart, ImageOff } from 'lucide-react';
import { pick, formatPrice, cn } from '@/lib/utils';
import { StoreImage } from '@/components/ui/store-image';
import { Section } from './section';
import { TextField, TextareaField, Toggle } from './form-field';
import {
  orderStatusBadge,
  orderStatusLabel,
  paymentStatusBadge,
  paymentStatusLabel,
} from '@/lib/config/order-statuses';
import { saveCustomerAction } from '@/app/admin/(protected)/customers/actions';
import type { AdminCustomer } from '@/lib/server/admin/customers';
import type { CustomerWishlistItem } from '@/lib/server/admin/wishlists';

/**
 * Admin customer profile (CRM). KPIs + editable contact/notes (email is the
 * immutable key) + order history. Edit controls gated on customers.manage.
 * Displayed in English (admin surface).
 */

function fmtDate(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function CustomerDetail({
  customer,
  canManage,
  wishlist = [],
}: {
  customer: AdminCustomer;
  canManage: boolean;
  wishlist?: CustomerWishlistItem[];
}) {
  const router = useRouter();
  const [saving, start] = useTransition();

  const [name, setName] = useState(customer.name);
  const [phone, setPhone] = useState(customer.phone);
  const [city, setCity] = useState(customer.city);
  const [country, setCountry] = useState(customer.country);
  const [address, setAddress] = useState(customer.address);
  const [notes, setNotes] = useState(customer.notes);
  const [acceptsMarketing, setAcceptsMarketing] = useState(customer.acceptsMarketing);

  const onSave = () => {
    start(async () => {
      const res = await saveCustomerAction({ id: customer.id, name, phone, city, country, address, notes, acceptsMarketing });
      if (res.ok) {
        toast.success('Customer saved.');
        router.refresh();
      } else toast.error(res.error);
    });
  };

  const kpis = [
    { icon: ShoppingBag, label: 'Orders', value: String(customer.stats.orderCount) },
    { icon: Wallet, label: 'Total spent', value: customer.stats.totalSpent > 0 ? formatPrice(customer.stats.totalSpent, 'en') : '—' },
    { icon: CalendarClock, label: 'Last order', value: fmtDate(customer.stats.lastOrderAt) },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href="/admin/customers"
          className="inline-flex items-center gap-1.5 rounded-lg border border-sand-300 px-3 py-2 text-sm text-ink transition-colors hover:bg-sand-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
        >
          <ArrowLeft size={15} /> Customers
        </Link>
        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold text-ink">{customer.name || customer.email}</h1>
          <a href={`mailto:${customer.email}`} className="flex items-center gap-1.5 text-xs text-ink-muted hover:text-clay" dir="ltr">
            <Mail size={12} /> {customer.email}
          </a>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-2xl border border-sand-200 bg-white p-4">
            <div className="flex items-center gap-2 text-ink-muted">
              <k.icon size={15} /> <span className="text-xs font-medium uppercase tracking-wide">{k.label}</span>
            </div>
            <p className="mt-1 text-xl font-bold text-ink" dir="ltr">{k.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-6">
        {/* Order history */}
        <Section title={`Orders (${customer.orders.length})`}>
          {customer.orders.length === 0 ? (
            <p className="text-sm text-ink-muted">No orders yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-sand-200 text-start text-xs uppercase tracking-wide text-ink-muted">
                    <th className="py-2 pe-3 text-start font-medium">Order</th>
                    <th className="py-2 pe-3 text-start font-medium">Status</th>
                    <th className="py-2 pe-3 text-start font-medium">Payment</th>
                    <th className="py-2 pe-3 text-end font-medium">Total</th>
                    <th className="py-2 text-start font-medium">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand-100">
                  {customer.orders.map((o) => (
                    <tr key={o.id} className="hover:bg-sand-50/60">
                      <td className="py-2.5 pe-3">
                        <Link href={`/admin/orders/${o.id}`} className="font-medium text-ink hover:text-clay" dir="ltr">
                          {o.orderNumber || '—'}
                        </Link>
                      </td>
                      <td className="py-2.5 pe-3">
                        <span className={cn('inline-flex rounded-full px-2 py-0.5 text-xs font-medium', orderStatusBadge(o.status))}>
                          {pick(orderStatusLabel(o.status), 'en')}
                        </span>
                      </td>
                      <td className="py-2.5 pe-3">
                        <span className={cn('inline-flex rounded-full px-2 py-0.5 text-xs font-medium', paymentStatusBadge(o.paymentStatus))}>
                          {pick(paymentStatusLabel(o.paymentStatus), 'en')}
                        </span>
                      </td>
                      <td className="py-2.5 pe-3 text-end tabular-nums text-ink" dir="ltr">
                        {o.hasPriceOnRequest && o.total === 0 ? '—' : formatPrice(o.total, 'en')}
                      </td>
                      <td className="py-2.5 whitespace-nowrap text-ink-muted">{fmtDate(o.placedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>

        {wishlist.length > 0 && (
          <Section title={`Wishlist (${wishlist.length})`} description="Products this customer saved.">
            <ul className="divide-y divide-sand-100">
              {wishlist.map((w) => (
                <li key={w.productId}>
                  <Link href={`/admin/catalog/wishlist/${w.productId}`} className="group flex items-center gap-3 py-2">
                    <span className="relative grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-lg border border-sand-200 bg-sand-100 text-ink-muted">
                      {w.imagePath ? <StoreImage path={w.imagePath} alt="" fill context="thumb" className="object-cover" /> : <ImageOff size={14} />}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm text-ink group-hover:text-clay">
                      {pick(w.productName, 'en') || pick(w.productName, 'he')}
                    </span>
                    <Heart size={13} className="shrink-0 fill-clay/20 text-clay" />
                  </Link>
                </li>
              ))}
            </ul>
          </Section>
        )}
        </div>

        {/* Contact + notes (editable) */}
        <div className="lg:sticky lg:top-6 lg:self-start">
          <Section title="Contact & notes" description={canManage ? undefined : 'Read-only.'}>
            <TextField label="Name" value={name} onChange={setName} disabled={!canManage} />
            <TextField label="Phone" dir="ltr" value={phone} onChange={setPhone} disabled={!canManage} />
            <TextField label="City" value={city} onChange={setCity} disabled={!canManage} />
            <TextField label="Country" value={country} onChange={setCountry} disabled={!canManage} />
            <TextField label="Address" value={address} onChange={setAddress} disabled={!canManage} />
            <TextareaField label="Admin notes" value={notes} onChange={setNotes} rows={3} disabled={!canManage} placeholder="Internal CRM notes…" />
            <Toggle label="Accepts marketing" checked={acceptsMarketing} onChange={setAcceptsMarketing} disabled={!canManage} />
            {canManage && (
              <button
                type="button"
                onClick={onSave}
                disabled={saving}
                className="inline-flex items-center justify-center rounded-lg bg-clay px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-clay-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2 disabled:opacity-50"
              >
                Save changes
              </button>
            )}
          </Section>
        </div>
      </div>
    </div>
  );
}
