'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, ShoppingBag, MessageCircle, Download, Phone, Package } from 'lucide-react';
import { useLocale } from 'next-intl';
import { Link } from '@/lib/i18n/navigation';
import { pick, formatPrice } from '@/lib/utils';
import { imageUrl } from '@/lib/storage';
import { useCart } from '@/lib/cart/context';
import { useSiteSettings } from '@/components/providers/settings-provider';
import type { PlacedOrder } from '@/lib/cart/types';
import type { Locale } from '@/lib/i18n/routing';

export default function OrderConfirmationPage() {
  const locale = useLocale() as Locale;
  const isRtl = locale === 'he';
  const { clearCart } = useCart();
  const settings = useSiteSettings();
  const [order, setOrder] = useState<PlacedOrder | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      const raw = sessionStorage.getItem('livano_order');
      if (raw) {
        setOrder(JSON.parse(raw) as PlacedOrder);
        // Order placed successfully — empty the cart now. This is deferred from
        // the checkout page so clearing the cart can't race the navigation here.
        clearCart();
      }
    } catch {
      // Ignore
    }
  }, [clearCart]);

  const orderDate = order
    ? new Date(order.placedAt).toLocaleDateString(isRtl ? 'he-IL' : 'en-IL', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : '';

  const estimatedDelivery = order
    ? new Date(new Date(order.placedAt).getTime() + 15 * 24 * 60 * 60 * 1000).toLocaleDateString(
        isRtl ? 'he-IL' : 'en-IL',
        { day: 'numeric', month: 'long', year: 'numeric' },
      )
    : '';

  const waTrackText = order
    ? (isRtl
        ? `שלום! אני רוצה לברר את סטטוס הזמנה מספר ${order.orderNumber}. תודה!`
        : `Hi! I'd like to check the status of order #${order.orderNumber}. Thank you!`)
    : '';
  const waTrackLink = `https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(waTrackText)}`;

  const handlePrint = () => window.print();

  return (
    <div className="min-h-screen bg-sand-50 pb-20">
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        {!mounted ? (
          <div className="space-y-4">
            {[1, 2, 3].map((n) => <div key={n} className="h-32 animate-pulse rounded-2xl bg-sand-200" />)}
          </div>
        ) : !order ? (
          /* ── No order found (direct visit / reload after session cleared) ── */
          <div className="flex flex-col items-center gap-6 rounded-2xl border border-sand-200 bg-white py-20 text-center shadow-sm">
            <div className="grid h-20 w-20 place-items-center rounded-full bg-sand-200 text-clay">
              <Package size={36} />
            </div>
            <div className="space-y-2 px-6">
              <h1 className="font-serif text-2xl text-ink">
                {isRtl ? 'לא נמצאה הזמנה' : 'No order found'}
              </h1>
              <p className="max-w-md text-ink-muted">
                {isRtl
                  ? 'נראה שאין הזמנה אחרונה להצגה. אם ביצעת הזמנה זה עתה ולא קיבלת אישור, צרו איתנו קשר ונשמח לעזור.'
                  : "We couldn't find a recent order to display. If you just placed an order and didn't get a confirmation, please contact us and we'll be glad to help."}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 px-6">
              <Link
                href="/shop"
                className="flex items-center gap-2 rounded-full bg-clay px-7 py-3 font-semibold text-white shadow-md transition-all hover:bg-clay-dark active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
              >
                <ShoppingBag size={18} />
                {isRtl ? 'חזרה לחנות' : 'Back to Shop'}
              </Link>
              <a
                href={`https://wa.me/${settings.whatsapp}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 rounded-full border border-sand-300 px-7 py-3 font-medium text-ink transition-colors hover:border-clay hover:text-clay focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
              >
                <MessageCircle size={18} />
                {isRtl ? 'צור קשר בוואטסאפ' : 'Contact via WhatsApp'}
              </a>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* ── Success card ── */}
            <div className="rounded-2xl border border-emerald-200 bg-white p-8 text-center shadow-sm space-y-4">
              <div className="flex justify-center">
                <div className="relative">
                  <div className="h-20 w-20 rounded-full bg-emerald-100 flex items-center justify-center">
                    <CheckCircle2 size={44} className="text-emerald-600" />
                  </div>
                  <span className="absolute -end-1 -top-1 text-2xl">🎉</span>
                </div>
              </div>

              <div className="space-y-2">
                <h1 className="font-serif text-2xl text-ink sm:text-3xl">
                  {isRtl ? 'ההזמנה בוצעה בהצלחה!' : 'Order Placed Successfully!'}
                </h1>
                <p className="text-ink-muted">
                  {isRtl
                    ? 'תודה על הזמנתך. קיבלנו אותה ונתחיל בהכנתה בהקדם.'
                    : "Thank you for your order. We've received it and will begin processing shortly."}
                </p>
              </div>

              {order && (
                <div className="inline-flex items-center gap-2 rounded-full bg-sand-50 border border-sand-200 px-5 py-2.5">
                  <Package size={16} className="text-clay" />
                  <span className="text-sm font-semibold text-ink">{isRtl ? 'מספר הזמנה:' : 'Order #'}</span>
                  <span className="text-sm font-bold text-clay">{order.orderNumber}</span>
                </div>
              )}
            </div>

            {/* ── Order details ── */}
            {order && (
              <div className="rounded-2xl border border-sand-200 bg-white p-5 shadow-sm space-y-5">
                <h2 className="font-serif text-lg text-ink">{isRtl ? 'פרטי ההזמנה' : 'Order Details'}</h2>

                {/* Meta */}
                <div className="grid grid-cols-2 gap-3 rounded-xl bg-sand-50 p-4 text-sm">
                  <div>
                    <p className="text-xs text-ink-muted mb-0.5">{isRtl ? 'תאריך הזמנה' : 'Order Date'}</p>
                    <p className="font-medium text-ink">{orderDate}</p>
                  </div>
                  <div>
                    <p className="text-xs text-ink-muted mb-0.5">{isRtl ? 'משלוח משוער' : 'Est. Delivery'}</p>
                    <p className="font-medium text-ink">{estimatedDelivery}</p>
                  </div>
                  <div>
                    <p className="text-xs text-ink-muted mb-0.5">{isRtl ? 'שם' : 'Name'}</p>
                    <p className="font-medium text-ink">{order.customer.fullName}</p>
                  </div>
                  <div>
                    <p className="text-xs text-ink-muted mb-0.5">{isRtl ? 'כתובת' : 'Address'}</p>
                    <p className="font-medium text-ink line-clamp-2">{order.customer.city}, {order.customer.address}</p>
                  </div>
                </div>

                {/* Items */}
                <div className="space-y-3">
                  {order.items.map((item) => {
                    const cfg = item.configSummary ? pick(item.configSummary, locale) : '';
                    return (
                      <div key={item.cartId} className="flex gap-3 rounded-xl border border-sand-200 p-3">
                        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-sand-100">
                          <img
                            src={imageUrl(item.image)}
                            alt={pick(item.name, locale)}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="flex min-w-0 flex-1 flex-col justify-center gap-0.5">
                          <p className="text-sm font-semibold text-ink line-clamp-1">{pick(item.name, locale)}</p>
                          {cfg && (
                            <p className="text-xs text-ink-muted line-clamp-1">{cfg}</p>
                          )}
                          <p className="text-xs text-ink-muted">
                            {isRtl ? 'כמות:' : 'Qty:'} {item.quantity}
                          </p>
                        </div>
                        <p className="shrink-0 text-sm font-bold text-clay">
                          {item.priceOnRequest
                            ? (isRtl ? 'לפי בקשה' : 'On request')
                            : formatPrice(item.unitPrice * item.quantity, locale)}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {/* Price summary */}
                <div className="space-y-2 border-t border-sand-200 pt-3 text-sm">
                  <div className="flex justify-between text-ink-muted">
                    <span>{isRtl ? 'סכום ביניים' : 'Subtotal'}</span>
                    <span>{formatPrice(order.subtotal, locale)}</span>
                  </div>
                  <div className="flex justify-between text-ink-muted">
                    <span>{isRtl ? 'משלוח' : 'Shipping'}</span>
                    <span className={order.shipping === 0 ? 'text-emerald-600 font-medium' : ''}>
                      {order.shipping === 0 ? (isRtl ? 'חינם' : 'Free') : formatPrice(order.shipping, locale)}
                    </span>
                  </div>
                  <div className="flex justify-between font-bold text-ink pt-1">
                    <span>{isRtl ? 'סה״כ' : 'Total'}</span>
                    <span className="text-clay text-base">{formatPrice(order.total, locale)}</span>
                  </div>
                  {order.hasPriceOnRequest && (
                    <p className="rounded-xl bg-clay/5 px-3 py-2 text-xs text-ink-muted">
                      {isRtl
                        ? 'ההזמנה כוללת פריט במחיר לפי בקשה (מידה מותאמת) — הסכום הסופי יימסר לאחר אישור הצוות.'
                        : 'This order includes a price-on-request item (custom size) — the final amount will be confirmed by our team.'}
                    </p>
                  )}
                </div>

                {/* Send order on WhatsApp — recovery if the popup was blocked at checkout */}
                {order.whatsappOrderUrl && (
                  <a
                    href={order.whatsappOrderUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-[#25D366] py-3 font-semibold text-white transition-all hover:bg-[#1ebe5d] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25D366] focus-visible:ring-offset-2"
                  >
                    <MessageCircle size={18} />
                    {isRtl ? 'שלח פרטי הזמנה בוואטסאפ' : 'Send order details on WhatsApp'}
                  </a>
                )}
              </div>
            )}

            {/* ── Next steps ── */}
            <div className="rounded-2xl border border-sand-200 bg-white p-5 shadow-sm space-y-3">
              <h2 className="font-serif text-lg text-ink">{isRtl ? 'הצעדים הבאים' : 'What happens next?'}</h2>
              <div className="space-y-3">
                {[
                  {
                    step: '1',
                    he: 'נשלח אליכם אישור הזמנה בוואטסאפ תוך שעה.',
                    en: "You'll receive an order confirmation on WhatsApp within an hour.",
                  },
                  {
                    step: '2',
                    he: 'הייצור מתחיל לאחר אישורכם — 7–14 ימי עסקים.',
                    en: 'Production starts after your confirmation — 7–14 business days.',
                  },
                  {
                    step: '3',
                    he: 'נתאם אתכם מועד משלוח והרכבה בבית.',
                    en: "We'll schedule delivery and in-home assembly with you.",
                  },
                ].map(({ step, he, en }) => (
                  <div key={step} className="flex items-start gap-3">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-clay/10 text-xs font-bold text-clay">
                      {step}
                    </span>
                    <p className="text-sm text-ink-muted">{isRtl ? he : en}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* ── Actions ── */}
            <div className="grid gap-3 sm:grid-cols-2">
              <Link
                href="/shop"
                className="flex items-center justify-center gap-2 rounded-full border border-sand-300 py-3 font-medium text-ink transition-colors hover:border-clay hover:text-clay focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
              >
                <ShoppingBag size={18} />
                {isRtl ? 'המשך בקנייה' : 'Continue Shopping'}
              </Link>

              <a
                href={waTrackLink}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 rounded-full bg-[#25D366] py-3 font-semibold text-white transition-all hover:bg-[#1ebe5d] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25D366] focus-visible:ring-offset-2"
              >
                <MessageCircle size={18} />
                {isRtl ? 'מעקב הזמנה בוואטסאפ' : 'Track via WhatsApp'}
              </a>

              <a
                href={`mailto:${settings.email}`}
                className="flex items-center justify-center gap-2 rounded-full border border-sand-300 py-3 font-medium text-ink transition-colors hover:border-clay hover:text-clay focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
              >
                <Phone size={18} />
                {isRtl ? 'צור קשר עם שירות לקוחות' : 'Contact Support'}
              </a>

              <button
                onClick={handlePrint}
                className="flex items-center justify-center gap-2 rounded-full border border-sand-300 py-3 font-medium text-ink transition-colors hover:border-clay hover:text-clay focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
              >
                <Download size={18} />
                {isRtl ? 'הדפס / שמור חשבונית' : 'Print / Save Invoice'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
