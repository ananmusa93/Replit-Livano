'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Smartphone, CreditCard, Landmark, Truck, CheckSquare, Square, AlertCircle, ChevronDown } from 'lucide-react';
import { Link } from '@/lib/i18n/navigation';
import { useCart } from '@/lib/cart/context';
import { pick, formatPrice } from '@/lib/utils';
import { imageUrl } from '@/lib/storage';
import type { CheckoutFormData, PaymentMethod, PlacedOrder } from '@/lib/cart/types';
import type { Locale } from '@/lib/i18n/routing';
import { useSiteSettings } from '@/components/providers/settings-provider';
import { placeOrderAction } from '@/app/[locale]/checkout/actions';
import { cn } from '@/lib/utils';

interface Props {
  locale: Locale;
}

const PAYMENT_METHODS: { id: PaymentMethod; label: { he: string; en: string }; icon: React.ReactNode }[] = [
  { id: 'cod', label: { he: 'תשלום במזומן/כרטיס בעת המסירה', en: 'Cash on Delivery' }, icon: <Truck size={18} /> },
  { id: 'card', label: { he: 'כרטיס חיוב / אשראי', en: 'Debit / Credit Card' }, icon: <CreditCard size={18} /> },
  { id: 'apple_pay', label: { he: 'Apple Pay', en: 'Apple Pay' }, icon: <Smartphone size={18} /> },
  { id: 'google_pay', label: { he: 'Google Pay', en: 'Google Pay' }, icon: <Landmark size={18} /> },
];

const COUNTRY_CODES = [
  { code: '+972', flag: '🇮🇱', name: 'Israel' },
  { code: '+1', flag: '🇺🇸', name: 'USA' },
  { code: '+44', flag: '🇬🇧', name: 'UK' },
  { code: '+49', flag: '🇩🇪', name: 'Germany' },
  { code: '+33', flag: '🇫🇷', name: 'France' },
];

/** Order number with time + random entropy to avoid same-millisecond collisions. */
function generateOrderNumber() {
  const year = new Date().getFullYear();
  const rand = Math.floor(Math.random() * 1000); // 0–999
  const seq = String((Date.now() + rand) % 100000).padStart(5, '0');
  return `LV-${year}-${seq}`;
}

export function CheckoutForm({ locale }: Props) {
  const { items, subtotal } = useCart();
  const settings = useSiteSettings();
  const router = useRouter();
  const isRtl = locale === 'he';
  const freeShipping = subtotal >= settings.freeShippingThreshold;
  const shippingCost = freeShipping ? 0 : settings.shippingFee;
  const total = subtotal + shippingCost;
  const hasQuoteItem = items.some((i) => i.priceOnRequest);

  const [form, setForm] = useState<CheckoutFormData>({
    fullName: '',
    email: '',
    phone: '',
    country: isRtl ? 'ישראל' : 'Israel',
    city: '',
    address: '',
    paymentMethod: 'cod',
    agreeToTerms: false,
  });
  const [phoneCode, setPhoneCode] = useState('+972');
  const [errors, setErrors] = useState<Partial<Record<keyof CheckoutFormData, string>>>({});
  const [loading, setLoading] = useState(false);

  const set = (k: keyof CheckoutFormData, v: string | boolean) =>
    setForm((p) => ({ ...p, [k]: v }));

  const validate = (): boolean => {
    const e: Partial<Record<keyof CheckoutFormData, string>> = {};
    if (!form.fullName.trim()) e.fullName = isRtl ? 'שם נדרש' : 'Name is required';
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      e.email = isRtl ? 'כתובת אימייל לא תקינה' : 'Valid email required';
    if (!form.phone.trim() || form.phone.trim().length < 7)
      e.phone = isRtl ? 'מספר טלפון נדרש' : 'Phone number required';
    if (!form.city.trim()) e.city = isRtl ? 'עיר נדרשת' : 'City is required';
    if (!form.address.trim()) e.address = isRtl ? 'כתובת נדרשת' : 'Address is required';
    if (!form.agreeToTerms)
      e.agreeToTerms = isRtl ? 'יש לאשר את תנאי השימוש' : 'You must agree to the terms';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    if (items.length === 0) return;
    setLoading(true);

    try {
      // Persist the order server-side (authoritative pricing + server order number).
      // Resilient: if the write fails, fall back to a local number so the WhatsApp
      // handoff still reaches the team and the sale isn't blocked.
      let orderNumber = generateOrderNumber();
      const placed = await placeOrderAction({
        customer: {
          fullName: form.fullName,
          email: form.email,
          phone: `${phoneCode}${form.phone}`,
          country: form.country,
          city: form.city,
          address: form.address,
        },
        paymentMethod: form.paymentMethod,
        locale,
        items: items.map((it) => ({
          productId: it.productId,
          productSlug: it.productSlug,
          name: it.name,
          image: it.image,
          basePrice: it.basePrice,
          discountType: it.discountType,
          discountValue: it.discountValue,
          quantity: it.quantity,
          unitPrice: it.unitPrice,
          priceOnRequest: it.priceOnRequest,
          configSummary: it.configSummary,
          selections: it.selections,
        })),
      });
      if (placed.ok) orderNumber = placed.orderNumber;
      else console.error('Order persist failed (continuing with WhatsApp):', placed.error);

      // Build WhatsApp message with full order details
      const itemLines = items.map((item) => {
        const priceText = item.priceOnRequest
          ? (isRtl ? 'מחיר לפי בקשה' : 'price on request')
          : formatPrice(item.unitPrice * item.quantity, locale);
        const cfg = item.configSummary ? pick(item.configSummary, locale) : '';
        return `• ${pick(item.name, locale)} × ${item.quantity} — ${priceText}${cfg ? `\n  (${cfg})` : ''}`;
      });

      const paymentLabel = PAYMENT_METHODS.find((m) => m.id === form.paymentMethod)?.label;
      const quoteNote = hasQuoteItem
        ? (isRtl ? '\n* כולל פריט במחיר לפי בקשה (מידה מותאמת)' : '\n* Includes a price-on-request item (custom size)')
        : '';

      const waText = isRtl
        ? `🛍️ הזמנה חדשה מהאתר!\n\nמספר הזמנה: ${orderNumber}\n\n📦 פרטי הלקוח:\nשם: ${form.fullName}\nאימייל: ${form.email}\nטלפון: ${phoneCode}${form.phone}\nעיר: ${form.city}\nכתובת: ${form.address}\n\n🛒 מוצרים:\n${itemLines.join('\n')}\n\n💳 אמצעי תשלום: ${paymentLabel?.he}\n\n📊 סיכום:\nסכום ביניים: ${formatPrice(subtotal, locale)}\nמשלוח: ${freeShipping ? 'חינם' : formatPrice(shippingCost, locale)}\nסה״כ: ${formatPrice(total, locale)}${quoteNote}\n\nתאריך הזמנה: ${new Date().toLocaleDateString('he-IL')}`
        : `🛍️ New order from the website!\n\nOrder #: ${orderNumber}\n\n📦 Customer Details:\nName: ${form.fullName}\nEmail: ${form.email}\nPhone: ${phoneCode}${form.phone}\nCity: ${form.city}\nAddress: ${form.address}\n\n🛒 Items:\n${itemLines.join('\n')}\n\n💳 Payment: ${paymentLabel?.en}\n\n📊 Summary:\nSubtotal: ${formatPrice(subtotal, locale)}\nShipping: ${freeShipping ? 'Free' : formatPrice(shippingCost, locale)}\nTotal: ${formatPrice(total, locale)}${quoteNote}\n\nOrder date: ${new Date().toLocaleDateString('en-IL')}`;

      const waLink = `https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(waText)}`;

      const order: PlacedOrder = {
        orderNumber,
        placedAt: new Date().toISOString(),
        items,
        customer: { ...form, phone: `${phoneCode}${form.phone}` },
        subtotal,
        shipping: shippingCost,
        discount: 0,
        total,
        hasPriceOnRequest: hasQuoteItem,
        whatsappOrderUrl: waLink,
      };

      // Phase 1: persist order to session storage for the confirmation page.
      // (Can throw in private-mode/quota — caught below so the button never sticks.)
      sessionStorage.setItem('livano_order', JSON.stringify(order));

      // Open WhatsApp + navigate to confirmation. The cart is intentionally NOT
      // cleared here — clearing it while still on /checkout trips the page's
      // empty-cart guard (router.replace('/cart')), which races and overrides this
      // navigation. The confirmation page clears the cart after it reads the order.
      // If the popup is blocked (returns null), we still continue: the confirmation
      // page offers a "send order on WhatsApp" button as the recovery path.
      window.open(waLink, '_blank', 'noopener,noreferrer');
      router.push(`/${locale === 'he' ? '' : 'en/'}order-confirmation`);
    } catch (err) {
      console.error('Failed to place order', err);
      toast.error(isRtl ? 'אירעה שגיאה בעת ביצוע ההזמנה. נסו שוב.' : 'Something went wrong placing your order. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const inputClass = (field: keyof CheckoutFormData) =>
    cn(
      'w-full rounded-xl border bg-white px-4 py-3 text-sm text-ink placeholder:text-ink-muted transition-colors focus:outline-none focus:ring-2 focus:ring-clay/30',
      errors[field] ? 'border-red-400 focus:border-red-400' : 'border-sand-300 focus:border-clay',
    );

  // Shared a11y wiring for a field: aria-invalid + aria-describedby → its error.
  const a11y = (field: keyof CheckoutFormData) => ({
    id: field,
    'aria-invalid': errors[field] ? true : undefined,
    'aria-describedby': errors[field] ? `${field}-error` : undefined,
  });

  return (
    <div className="space-y-6">
      {/* ── Customer Info ── */}
      <section className="rounded-2xl border border-sand-200 bg-white p-5 shadow-sm space-y-4">
        <h2 className="font-serif text-lg text-ink flex items-center gap-2">
          <span className="grid h-6 w-6 place-items-center rounded-full bg-clay text-xs font-bold text-white">1</span>
          {isRtl ? 'פרטים אישיים' : 'Personal Details'}
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="fullName" className="text-xs font-medium text-ink-muted">{isRtl ? 'שם מלא' : 'Full Name'} *</label>
            <input
              type="text"
              value={form.fullName}
              onChange={(e) => set('fullName', e.target.value)}
              placeholder={isRtl ? 'ישראל ישראלי' : 'John Smith'}
              className={inputClass('fullName')}
              autoComplete="name"
              {...a11y('fullName')}
            />
            {errors.fullName && <ErrorMsg id="fullName-error" msg={errors.fullName} />}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="email" className="text-xs font-medium text-ink-muted">{isRtl ? 'אימייל' : 'Email'} *</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => set('email', e.target.value)}
              placeholder="your@email.com"
              className={inputClass('email')}
              dir="ltr"
              autoComplete="email"
              {...a11y('email')}
            />
            {errors.email && <ErrorMsg id="email-error" msg={errors.email} />}
          </div>
        </div>

        {/* Phone with country code */}
        <div className="space-y-1.5">
          <label htmlFor="phone" className="text-xs font-medium text-ink-muted">{isRtl ? 'טלפון' : 'Phone'} *</label>
          <div className="flex gap-2">
            <div className="relative">
              <select
                value={phoneCode}
                onChange={(e) => setPhoneCode(e.target.value)}
                aria-label={isRtl ? 'קידומת מדינה' : 'Country code'}
                className="h-full appearance-none rounded-xl border border-sand-300 bg-white py-3 ps-3 pe-8 text-sm text-ink focus:border-clay focus:outline-none focus:ring-2 focus:ring-clay/30"
                dir="ltr"
              >
                {COUNTRY_CODES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.flag} {c.code}
                  </option>
                ))}
              </select>
              <ChevronDown size={14} className="pointer-events-none absolute end-2 top-1/2 -translate-y-1/2 text-ink-muted" />
            </div>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => set('phone', e.target.value.replace(/\D/g, ''))}
              placeholder="050 000 0000"
              className={cn(inputClass('phone'), 'flex-1')}
              dir="ltr"
              autoComplete="tel-national"
              {...a11y('phone')}
            />
          </div>
          {errors.phone && <ErrorMsg id="phone-error" msg={errors.phone} />}
        </div>
      </section>

      {/* ── Delivery Info ── */}
      <section className="rounded-2xl border border-sand-200 bg-white p-5 shadow-sm space-y-4">
        <h2 className="font-serif text-lg text-ink flex items-center gap-2">
          <span className="grid h-6 w-6 place-items-center rounded-full bg-clay text-xs font-bold text-white">2</span>
          {isRtl ? 'פרטי משלוח' : 'Delivery Details'}
        </h2>

        <div className="space-y-1.5">
          <label htmlFor="country" className="text-xs font-medium text-ink-muted">{isRtl ? 'מדינה' : 'Country'}</label>
          <input
            type="text"
            value={form.country}
            onChange={(e) => set('country', e.target.value)}
            className={inputClass('country')}
            autoComplete="country-name"
            {...a11y('country')}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="city" className="text-xs font-medium text-ink-muted">{isRtl ? 'עיר' : 'City'} *</label>
          <input
            type="text"
            value={form.city}
            onChange={(e) => set('city', e.target.value)}
            placeholder={isRtl ? 'תל אביב' : 'Tel Aviv'}
            className={inputClass('city')}
            autoComplete="address-level2"
            {...a11y('city')}
          />
          {errors.city && <ErrorMsg id="city-error" msg={errors.city} />}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="address" className="text-xs font-medium text-ink-muted">
            {isRtl ? 'כתובת מלאה' : 'Full Address'} *
          </label>
          <textarea
            value={form.address}
            onChange={(e) => set('address', e.target.value)}
            rows={3}
            placeholder={isRtl ? 'שכונה, רחוב, מספר בית / דירה, קומה' : 'Neighborhood, street, building / apartment, floor'}
            className={cn(inputClass('address'), 'resize-none')}
            autoComplete="street-address"
            {...a11y('address')}
          />
          {errors.address && <ErrorMsg id="address-error" msg={errors.address} />}
        </div>
      </section>

      {/* ── Payment ── */}
      <section className="rounded-2xl border border-sand-200 bg-white p-5 shadow-sm space-y-4">
        <h2 className="font-serif text-lg text-ink flex items-center gap-2">
          <span className="grid h-6 w-6 place-items-center rounded-full bg-clay text-xs font-bold text-white">3</span>
          {isRtl ? 'אמצעי תשלום' : 'Payment Method'}
        </h2>

        <div className="grid gap-2 sm:grid-cols-2">
          {PAYMENT_METHODS.map((m) => {
            const selected = form.paymentMethod === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => set('paymentMethod', m.id)}
                aria-pressed={selected}
                className={cn(
                  'flex items-center gap-3 rounded-xl border-2 px-4 py-3 text-start transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2',
                  selected
                    ? 'border-clay bg-clay/5 text-clay'
                    : 'border-sand-200 bg-white text-ink hover:border-clay/40',
                )}
              >
                <span className={selected ? 'text-clay' : 'text-ink-muted'}>{m.icon}</span>
                <span className="text-sm font-medium">{isRtl ? m.label.he : m.label.en}</span>
                {selected && (
                  <span className="ms-auto h-2 w-2 rounded-full bg-clay" />
                )}
              </button>
            );
          })}
        </div>

        {/* Card fields — shown only for card payment */}
        {form.paymentMethod === 'card' && (
          <div className="mt-2 space-y-3 rounded-xl border border-clay/20 bg-clay/5 p-4">
            <p className="text-xs font-medium text-clay">
              {isRtl ? 'פרטי כרטיס (הטמעת Stripe / Tranzila בשלב הבא)' : 'Card details (Stripe / Tranzila integration — next phase)'}
            </p>
            <input
              type="text"
              placeholder={isRtl ? 'מספר כרטיס' : 'Card number'}
              className="w-full rounded-xl border border-sand-300 bg-white px-4 py-2.5 text-sm focus:border-clay focus:outline-none focus:ring-2 focus:ring-clay/20"
              dir="ltr"
              disabled
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                placeholder={isRtl ? 'MM / YY' : 'MM / YY'}
                className="rounded-xl border border-sand-300 bg-white px-4 py-2.5 text-sm focus:border-clay focus:outline-none focus:ring-2 focus:ring-clay/20"
                dir="ltr"
                disabled
              />
              <input
                type="text"
                placeholder="CVV"
                className="rounded-xl border border-sand-300 bg-white px-4 py-2.5 text-sm focus:border-clay focus:outline-none focus:ring-2 focus:ring-clay/20"
                dir="ltr"
                disabled
              />
            </div>
            <p className="text-xs text-ink-muted">
              {isRtl ? '* שילוב מעבד התשלומים יתווסף בשלב הבא.' : '* Payment processor integration coming soon.'}
            </p>
          </div>
        )}

        {(form.paymentMethod === 'apple_pay' || form.paymentMethod === 'google_pay') && (
          <div className="rounded-xl border border-clay/20 bg-clay/5 p-4 text-center">
            <p className="text-sm text-ink-muted">
              {isRtl
                ? `${form.paymentMethod === 'apple_pay' ? 'Apple Pay' : 'Google Pay'} יוטמע בשלב הבא עם מעבד התשלומים.`
                : `${form.paymentMethod === 'apple_pay' ? 'Apple Pay' : 'Google Pay'} will be integrated in the next phase with the payment processor.`}
            </p>
          </div>
        )}
      </section>

      {/* ── Order Review ── */}
      <section className="rounded-2xl border border-sand-200 bg-white p-5 shadow-sm space-y-4">
        <h2 className="font-serif text-lg text-ink flex items-center gap-2">
          <span className="grid h-6 w-6 place-items-center rounded-full bg-clay text-xs font-bold text-white">4</span>
          {isRtl ? 'סקירת הזמנה' : 'Order Review'}
        </h2>

        <div className="space-y-3">
          {items.map((item) => {
            const cfg = item.configSummary ? pick(item.configSummary, locale) : '';
            return (
              <div key={item.cartId} className="flex gap-3 rounded-xl bg-sand-50 p-3">
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-sand-200">
                  <img
                    src={imageUrl(item.image)}
                    alt={pick(item.name, locale)}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex min-w-0 flex-1 flex-col justify-center gap-0.5">
                  <p className="text-sm font-medium text-ink line-clamp-1">{pick(item.name, locale)}</p>
                  {cfg && (
                    <p className="text-xs text-ink-muted line-clamp-1">{cfg}</p>
                  )}
                  <p className="text-xs text-ink-muted">
                    {isRtl ? 'כמות:' : 'Qty:'} {item.quantity}
                  </p>
                </div>
                <p className="shrink-0 text-sm font-semibold text-clay">
                  {item.priceOnRequest
                    ? (isRtl ? 'לפי בקשה' : 'On request')
                    : formatPrice(item.unitPrice * item.quantity, locale)}
                </p>
              </div>
            );
          })}
        </div>

        {/* Totals */}
        <div className="space-y-2 border-t border-sand-200 pt-3">
          <div className="flex justify-between text-sm">
            <span className="text-ink-muted">{isRtl ? 'סכום ביניים' : 'Subtotal'}</span>
            <span>{formatPrice(subtotal, locale)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-ink-muted">{isRtl ? 'משלוח' : 'Shipping'}</span>
            <span className={freeShipping ? 'text-emerald-600 font-medium' : ''}>
              {freeShipping ? (isRtl ? 'חינם' : 'Free') : formatPrice(shippingCost, locale)}
            </span>
          </div>
          <div className="flex justify-between font-bold text-ink">
            <span>{isRtl ? 'סה״כ לתשלום' : 'Total'}</span>
            <span className="text-clay text-lg">{formatPrice(total, locale)}</span>
          </div>
          {hasQuoteItem && (
            <p className="rounded-xl bg-clay/5 px-3 py-2 text-xs text-ink-muted">
              {isRtl
                ? 'כולל פריט במחיר לפי בקשה (מידה מותאמת) — הסכום הסופי יימסר לאחר אישור הצוות.'
                : 'Includes a price-on-request item (custom size) — final amount confirmed by our team.'}
            </p>
          )}
        </div>
      </section>

      {/* ── Terms + Submit ── */}
      <div className="space-y-4">
        {/* Terms checkbox — icon button (the a11y control) + sibling label/link (valid HTML, no nested interactive) */}
        <div className="flex w-full items-start gap-3 rounded-xl border border-sand-200 bg-white p-4">
          <button
            type="button"
            role="checkbox"
            aria-checked={form.agreeToTerms}
            aria-label={isRtl ? 'אישור תנאי השימוש' : 'Agree to the terms'}
            aria-describedby={errors.agreeToTerms ? 'agreeToTerms-error' : undefined}
            onClick={() => set('agreeToTerms', !form.agreeToTerms)}
            className="mt-0.5 shrink-0 rounded transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
          >
            {form.agreeToTerms ? (
              <CheckSquare size={18} className="text-clay" />
            ) : (
              <Square size={18} className="text-ink-muted" />
            )}
          </button>
          <p className="text-sm text-ink-muted">
            {isRtl ? 'קראתי ואני מסכים/מסכימה ל' : 'I have read and agree to the '}
            <Link
              href="/terms"
              target="_blank"
              className="font-medium text-clay hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay rounded"
            >
              {isRtl ? 'תקנון ותנאי השימוש' : 'Terms & Conditions'}
            </Link>
          </p>
        </div>
        {errors.agreeToTerms && <ErrorMsg id="agreeToTerms-error" msg={errors.agreeToTerms} />}

        {/* Estimated delivery */}
        <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <Truck size={16} />
          {isRtl
            ? 'זמן ייצור ומשלוח משוער: 10–18 ימי עסקים מאישור ההזמנה'
            : 'Estimated production & delivery: 10–18 business days from order confirmation'}
        </div>

        {/* Place Order CTA */}
        <button
          type="button"
          onClick={handleSubmit}
          disabled={loading || items.length === 0}
          aria-busy={loading}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-clay py-4 text-base font-bold text-white shadow-lg transition-all hover:bg-clay-dark active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
        >
          {loading ? (
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
          ) : null}
          {isRtl ? '✓ בצע הזמנה' : '✓ Place Order'}
        </button>
      </div>
    </div>
  );
}

function ErrorMsg({ msg, id }: { msg: string; id?: string }) {
  return (
    <p id={id} role="alert" className="flex items-center gap-1 text-xs text-red-500">
      <AlertCircle size={12} />
      {msg}
    </p>
  );
}
