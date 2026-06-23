'use client';

import { useMemo, useRef, useState } from 'react';
import { Minus, Plus, ShoppingBag, Share2, Check, ArrowRight, ArrowLeft, Headphones, AlertCircle } from 'lucide-react';
import type { OptionGroup, ProductDetail, Selections, SelectionValue } from '@/lib/configurator/types';
import type { Locale } from '@/lib/i18n/routing';
import { computeConfig, initSelections, isGroupComplete, groupSummaryText } from '@/lib/configurator/engine';
import { formatPrice, pick, salePrice } from '@/lib/utils';
import { siteConfig } from '@/lib/config/site';
import { Rating } from '@/components/ui/rating';

import { SectionCard } from './configurator/section-card';
import { GroupBedSize } from './configurator/group-bed-size';
import { GroupFabric } from './configurator/group-fabric';
import { GroupToggleAddon } from './configurator/group-toggle-addon';
import { GroupMattress } from './configurator/group-mattress';
import { GroupSofaPieces } from './configurator/group-sofa-pieces';
import { GroupFrameColor } from './configurator/group-frame-color';
import { GroupNotes } from './configurator/group-notes';
import { MobilePurchaseBar } from './mobile-purchase-bar';

interface Props {
  product: ProductDetail;
  locale: Locale;
}

const ADDON_KINDS = ['addon-toggle', 'addon-mattress'];

export function ProductPurchasePanel({ product, locale }: Props) {
  const [selections, setSelections] = useState<Selections>(() => initSelections(product));
  const [quantity, setQuantity] = useState(1);
  const [showErrors, setShowErrors] = useState(false);
  const [added, setAdded] = useState(false);
  const purchaseRef = useRef<HTMLDivElement>(null);
  const isRtl = locale === 'he';

  const config = useMemo(
    () => computeConfig(product, selections, quantity, locale),
    [product, selections, quantity, locale],
  );

  const setSel = (groupId: string, v: SelectionValue) =>
    setSelections((prev) => ({ ...prev, [groupId]: v }));

  // Bed-size context for the mattress modal.
  const bedSizeGroup = product.groups.find((g) => g.kind === 'bed-size');
  const bedSizeSel = bedSizeGroup ? selections[bedSizeGroup.id] : undefined;
  const bedWidthId = bedSizeSel?.kind === 'bed-size' ? bedSizeSel.widthId : undefined;
  const bedSizeLabel = bedSizeGroup ? groupSummaryText(bedSizeGroup, selections[bedSizeGroup.id], locale) ?? undefined : undefined;

  const onSale = Boolean(product.discountPct);
  const saveAmount = onSale ? product.basePrice - salePrice(product.basePrice, product.discountPct) : 0;

  // ── Build ordered blocks: structure/fabric = own card; add-ons merged into one card; notes separate.
  const notesGroups = product.groups.filter((g) => g.kind === 'notes');
  const blocks: ({ type: 'single'; group: OptionGroup } | { type: 'addons'; groups: OptionGroup[] })[] = [];
  let addonsBlock: { type: 'addons'; groups: OptionGroup[] } | null = null;
  for (const g of product.groups) {
    if (g.kind === 'notes') continue;
    if (ADDON_KINDS.includes(g.kind)) {
      if (!addonsBlock) { addonsBlock = { type: 'addons', groups: [] }; blocks.push(addonsBlock); }
      addonsBlock.groups.push(g);
    } else {
      blocks.push({ type: 'single', group: g });
    }
  }

  // Progress strip steps (numbered blocks only).
  const stepLabels = blocks.map((b, i) => {
    if (b.type === 'addons') {
      const anySel = b.groups.some((g) => {
        const s = selections[g.id];
        return (s?.kind === 'addon-toggle' && s.on) || (s?.kind === 'addon-mattress' && !!s.typeId);
      });
      return { n: i + 1, label: locale === 'he' ? 'תוספות' : 'Add-ons', done: anySel };
    }
    return {
      n: i + 1,
      label: pick(b.group.title, locale),
      done: isGroupComplete(b.group, selections[b.group.id]),
    };
  });

  const handleAddToCart = () => {
    if (!config.valid) {
      setShowErrors(true);
      purchaseRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setAdded(true);
    setTimeout(() => setAdded(false), 2500);
  };

  const missingTitles = config.missingRequired
    .map((id) => product.groups.find((g) => g.id === id))
    .filter(Boolean)
    .map((g) => pick(g!.title, locale));

  const Arrow = isRtl ? ArrowLeft : ArrowRight;
  const renderGroup = (group: OptionGroup) => {
    const value = selections[group.id];
    switch (group.kind) {
      case 'bed-size': return <GroupBedSize group={group} value={value} onChange={(v) => setSel(group.id, v)} locale={locale} />;
      case 'fabric': return <GroupFabric group={group} value={value} onChange={(v) => setSel(group.id, v)} locale={locale} />;
      case 'sofa-pieces': return <GroupSofaPieces group={group} value={value} onChange={(v) => setSel(group.id, v)} locale={locale} />;
      case 'frame-color': return <GroupFrameColor group={group} value={value} onChange={(v) => setSel(group.id, v)} locale={locale} />;
      case 'addon-toggle': return <GroupToggleAddon group={group} value={value} onChange={(v) => setSel(group.id, v)} locale={locale} />;
      case 'addon-mattress': return <GroupMattress group={group} value={value} onChange={(v) => setSel(group.id, v)} locale={locale} widthId={bedWidthId} bedSizeLabel={bedSizeLabel} />;
      default: return null;
    }
  };

  const waLink = `https://wa.me/${siteConfig.whatsapp}?text=${encodeURIComponent(
    (isRtl ? 'שלום, אני צריך עזרה עם המוצר: ' : 'Hi, I need help with: ') + pick(product.name, locale),
  )}`;

  return (
    <div className="flex flex-col gap-4">
      {/* Progress strip */}
      <div className="flex items-center gap-1 rounded-xl border border-sand-200 bg-white px-3 py-2.5 text-sm">
        {stepLabels.map((s, i) => (
          <div key={s.n} className="flex items-center gap-1">
            {i > 0 && <Arrow size={14} className="mx-1 text-sand-400" />}
            <span className={`grid h-5 w-5 place-items-center rounded-full text-xs font-semibold ${s.done ? 'bg-emerald-500 text-white' : 'bg-sand-200 text-ink'}`}>
              {s.done ? <Check size={12} /> : s.n}
            </span>
            <span className={s.done ? 'font-medium text-ink' : 'text-ink-muted'}>{s.label}</span>
          </div>
        ))}
      </div>

      {/* Title / share / rating / price */}
      <div>
        <div className="flex items-start justify-between gap-3">
          <div>
            {product.subtitle && <p className="text-sm text-ink-muted">{pick(product.subtitle, locale)}</p>}
            <h1 className="text-2xl md:text-3xl font-bold text-ink" style={{ fontFamily: 'var(--font-frank)' }}>
              {pick(product.name, locale)}
            </h1>
          </div>
          <button aria-label="share" className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-sand-300 text-ink hover:text-clay hover:border-clay transition-colors">
            <Share2 size={16} />
          </button>
        </div>

        <div className="mt-2">
          <Rating value={product.rating} count={product.reviewCount} />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-2xl font-bold text-clay">{formatPrice(config.unitPrice, locale)}</span>
          {onSale && <span className="text-base text-ink-muted line-through">{formatPrice(product.basePrice, locale)}</span>}
          {saveAmount > 0 && (
            <span className="rounded-md bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700">
              {locale === 'he' ? `חיסכון ${formatPrice(saveAmount, locale)}` : `You save ${formatPrice(saveAmount, locale)}`}
            </span>
          )}
        </div>
        <p className="mt-2 text-xs text-ink-muted">{locale === 'he' ? 'מק״ט' : 'SKU'}: {product.sku}</p>
      </div>

      {/* Configurator cards */}
      {blocks.map((block, i) => {
        if (block.type === 'addons') {
          return (
            <SectionCard key="addons" step={i + 1} title={locale === 'he' ? 'תוספות' : 'Add-ons'}>
              <div className="divide-y divide-sand-100">
                {block.groups.map((g) => (
                  <div key={g.id} className="py-3 first:pt-0 last:pb-0">{renderGroup(g)}</div>
                ))}
              </div>
            </SectionCard>
          );
        }
        const g = block.group;
        const complete = isGroupComplete(g, selections[g.id]);
        return (
          <SectionCard
            key={g.id}
            step={i + 1}
            title={pick(g.title, locale)}
            required={g.required}
            complete={complete}
            confirmation={complete ? groupSummaryText(g, selections[g.id], locale) : null}
            confirmationLabel={
              g.kind === 'bed-size'
                ? (locale === 'he' ? 'מידה נבחרת' : 'Selected size')
                : g.kind === 'fabric'
                ? (locale === 'he' ? 'בד וצבע נבחרים' : 'Selected fabric & color')
                : (locale === 'he' ? 'נבחר' : 'Selected')
            }
          >
            {renderGroup(g)}
          </SectionCard>
        );
      })}

      {/* Notes */}
      {notesGroups.map((g) => (
        <GroupNotes key={g.id} group={g as any} value={selections[g.id]} onChange={(v) => setSel(g.id, v)} locale={locale} />
      ))}

      {/* Summary box */}
      {config.summary.length > 0 && (
        <div className="rounded-2xl bg-ink p-5 text-white">
          <h3 className="mb-3 text-sm font-semibold">{locale === 'he' ? 'סיכום ההזמנה' : 'Order summary'}</h3>
          <dl className="space-y-2 text-sm">
            {config.summary.map((line) => (
              <div key={line.groupId} className="flex items-start justify-between gap-3">
                <dt className="text-white/60 shrink-0">{line.label}</dt>
                <dd className="text-end font-medium">
                  {line.value}
                  {line.priceDelta ? <span className="text-clay-light"> +{formatPrice(line.priceDelta, locale)}</span> : null}
                </dd>
              </div>
            ))}
          </dl>
          <hr className="my-3 border-white/15" />
          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between text-white/70">
              <span>{locale === 'he' ? 'סכום ביניים' : 'Subtotal'}</span>
              <span>{formatPrice((product.basePrice + (config.unitPrice - salePrice(product.basePrice, product.discountPct))) * quantity, locale)}</span>
            </div>
            {onSale && (
              <div className="flex justify-between text-emerald-300">
                <span>{locale === 'he' ? `הנחה (${product.discountPct}%)` : `Discount (${product.discountPct}%)`}</span>
                <span>-{formatPrice(saveAmount * quantity, locale)}</span>
              </div>
            )}
            <div className="flex justify-between pt-1 text-lg font-bold">
              <span>{locale === 'he' ? 'סה״כ' : 'Total'}</span>
              <span className="text-clay-light">{formatPrice(config.total, locale)}</span>
            </div>
          </div>
        </div>
      )}

      {/* Validation notice */}
      {showErrors && missingTitles.length > 0 && (
        <div className="flex items-start gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{(locale === 'he' ? 'יש להשלים: ' : 'Please complete: ') + missingTitles.join(', ')}</span>
        </div>
      )}

      {/* Customer service bar */}
      <div className="flex items-center gap-3 rounded-xl bg-sand-100 px-4 py-3 text-sm text-ink">
        <Headphones size={18} className="text-clay shrink-0" />
        <span>{locale === 'he' ? 'צוות שירות הלקוחות שלנו ייצור איתך קשר לאישור כל פרטי ההזמנה.' : 'Our customer service team will contact you to confirm all the order configuration.'}</span>
      </div>

      {/* Quantity + Add to cart + Buy now */}
      <div ref={purchaseRef} className="flex flex-col gap-3" data-purchase-section>
        <div className="flex items-stretch gap-3">
          <div className="flex items-center gap-1 rounded-full border border-sand-300 p-0.5">
            <button onClick={() => setQuantity((q) => Math.max(1, q - 1))} className="grid h-9 w-9 place-items-center rounded-full text-ink hover:bg-sand-100"><Minus size={15} /></button>
            <span className="w-8 text-center text-sm font-semibold">{quantity}</span>
            <button onClick={() => setQuantity((q) => q + 1)} className="grid h-9 w-9 place-items-center rounded-full text-ink hover:bg-sand-100"><Plus size={15} /></button>
          </div>
          <button
            onClick={handleAddToCart}
            className="flex flex-1 items-center justify-center gap-2 rounded-full bg-clay px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-clay-dark"
          >
            <ShoppingBag size={16} />
            {added ? (locale === 'he' ? 'נוסף לסל ✓' : 'Added ✓') : locale === 'he' ? 'הוסף לסל' : 'Add to cart'}
          </button>
        </div>
        <button
          onClick={handleAddToCart}
          className="w-full rounded-full border border-ink bg-ink px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-ink-light"
        >
          {locale === 'he' ? 'קנה עכשיו' : 'Buy now'}
        </button>
      </div>

      {/* WhatsApp help button */}
      <a
        href={waLink}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-center gap-2 rounded-full bg-[#25D366] px-6 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90"
      >
        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M17.47 14.38c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.67.15s-.77.96-.94 1.16-.35.22-.64.07a8.1 8.1 0 0 1-2.39-1.47 9 9 0 0 1-1.65-2.06c-.17-.3 0-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.6-.92-2.2-.24-.58-.49-.5-.67-.5l-.57-.01c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.75-.72 2-1.41.24-.7.24-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12 2a10 10 0 0 0-8.6 15.06L2 22l5.06-1.33A10 10 0 1 0 12 2"/></svg>
        {locale === 'he' ? 'צריך עזרה? פנה לשירות הלקוחות שלנו' : 'Need help? Contact our customer service'}
      </a>

      {/* Mobile sticky bar */}
      <MobilePurchaseBar total={config.total} quantity={quantity} setQuantity={setQuantity} onAddToCart={handleAddToCart} locale={locale} />
    </div>
  );
}
