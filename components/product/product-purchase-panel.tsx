'use client';

import { useMemo, useRef, useState } from 'react';
import { Minus, Plus, ShoppingBag, MessageCircleQuestion, Heart, Share2, Truck, AlertCircle } from 'lucide-react';
import type { ProductDetail, Selections, SelectionValue } from '@/lib/configurator/types';
import type { Locale } from '@/lib/i18n/routing';
import { computeConfig, initSelections } from '@/lib/configurator/engine';
import { formatPrice, pick, salePrice } from '@/lib/utils';
import { Rating } from '@/components/ui/rating';

import { GroupBedSize } from './configurator/group-bed-size';
import { GroupFabric } from './configurator/group-fabric';
import { GroupToggleAddon } from './configurator/group-toggle-addon';
import { GroupMattress } from './configurator/group-mattress';
import { GroupSofaPieces } from './configurator/group-sofa-pieces';
import { GroupFrameColor } from './configurator/group-frame-color';
import { GroupNotes } from './configurator/group-notes';
import { ConfigSummary } from './configurator/config-summary';
import { MobilePurchaseBar } from './mobile-purchase-bar';

interface Props {
  product: ProductDetail;
  locale: Locale;
}

export function ProductPurchasePanel({ product, locale }: Props) {
  const [selections, setSelections] = useState<Selections>(() => initSelections(product));
  const [quantity, setQuantity] = useState(1);
  const [showErrors, setShowErrors] = useState(false);
  const [added, setAdded] = useState(false);
  const purchaseRef = useRef<HTMLDivElement>(null);

  const config = useMemo(
    () => computeConfig(product, selections, quantity, locale),
    [product, selections, quantity, locale],
  );

  const setSel = (groupId: string, v: SelectionValue) =>
    setSelections((prev) => ({ ...prev, [groupId]: v }));

  // Bed-size context for the mattress modal (auto size-match).
  const bedSizeGroup = product.groups.find((g) => g.kind === 'bed-size');
  const bedSizeSel = bedSizeGroup ? selections[bedSizeGroup.id] : undefined;
  const bedWidthId = bedSizeSel?.kind === 'bed-size' ? bedSizeSel.widthId : undefined;
  const bedSizeLabel = useMemo(() => {
    if (bedSizeGroup?.kind !== 'bed-size' || bedSizeSel?.kind !== 'bed-size') return undefined;
    const w = bedSizeGroup.widths.find((x) => x.id === bedSizeSel.widthId);
    const l = bedSizeGroup.lengths.find((x) => x.id === bedSizeSel.lengthId);
    return w && l ? `${w.cm} × ${l.cm} ${locale === 'he' ? 'ס״מ' : 'cm'}` : undefined;
  }, [bedSizeGroup, bedSizeSel, locale]);

  const onSale = Boolean(product.discountPct);
  const baseUnit = salePrice(product.basePrice, product.discountPct);

  const handleAddToCart = () => {
    if (!config.valid) {
      setShowErrors(true);
      purchaseRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    // Cart lands in Phase 3 — for now confirm inline.
    setAdded(true);
    setTimeout(() => setAdded(false), 2500);
  };

  const missingTitles = config.missingRequired
    .map((id) => product.groups.find((g) => g.id === id))
    .filter(Boolean)
    .map((g) => pick(g!.title, locale));

  let step = 0;

  return (
    <div className="flex flex-col gap-5">
      {/* Title / SKU / price / rating */}
      <div>
        <div className="flex items-start justify-between gap-3">
          <div>
            {product.subtitle && (
              <p className="text-sm text-ink-muted">{pick(product.subtitle, locale)}</p>
            )}
            <h1 className="text-2xl md:text-3xl font-bold text-ink" style={{ fontFamily: 'var(--font-frank)' }}>
              {pick(product.name, locale)}
            </h1>
          </div>
          <div className="flex gap-1.5 shrink-0">
            <button aria-label="wishlist" className="grid h-9 w-9 place-items-center rounded-full border border-sand-300 text-ink hover:text-clay hover:border-clay transition-colors">
              <Heart size={16} />
            </button>
            <button aria-label="share" className="grid h-9 w-9 place-items-center rounded-full border border-sand-300 text-ink hover:text-clay hover:border-clay transition-colors">
              <Share2 size={16} />
            </button>
          </div>
        </div>

        <div className="mt-2 flex items-center gap-3">
          <Rating value={product.rating} count={product.reviewCount} />
          <span className="text-xs text-ink-muted">{locale === 'he' ? 'מק״ט' : 'SKU'}: {product.sku}</span>
        </div>

        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-2xl font-bold text-clay">{formatPrice(config.unitPrice, locale)}</span>
          {onSale && (
            <span className="text-base text-ink-muted line-through">{formatPrice(product.basePrice, locale)}</span>
          )}
          {config.unitPrice !== baseUnit && (
            <span className="text-xs text-ink-muted">
              ({locale === 'he' ? 'כולל התאמות' : 'incl. options'})
            </span>
          )}
        </div>
      </div>

      <p className="text-sm leading-relaxed text-ink-light">{pick(product.description, locale)}</p>

      <hr className="border-sand-200" />

      {/* Configurator groups */}
      <div className="flex flex-col gap-6">
        {product.groups.map((group) => {
          step += 1;
          const value = selections[group.id];
          switch (group.kind) {
            case 'bed-size':
              return <GroupBedSize key={group.id} group={group} value={value} onChange={(v) => setSel(group.id, v)} locale={locale} step={step} />;
            case 'fabric':
              return <GroupFabric key={group.id} group={group} value={value} onChange={(v) => setSel(group.id, v)} locale={locale} step={step} />;
            case 'addon-toggle':
              return <GroupToggleAddon key={group.id} group={group} value={value} onChange={(v) => setSel(group.id, v)} locale={locale} step={step} />;
            case 'addon-mattress':
              return <GroupMattress key={group.id} group={group} value={value} onChange={(v) => setSel(group.id, v)} locale={locale} step={step} widthId={bedWidthId} bedSizeLabel={bedSizeLabel} />;
            case 'sofa-pieces':
              return <GroupSofaPieces key={group.id} group={group} value={value} onChange={(v) => setSel(group.id, v)} locale={locale} step={step} />;
            case 'frame-color':
              return <GroupFrameColor key={group.id} group={group} value={value} onChange={(v) => setSel(group.id, v)} locale={locale} step={step} />;
            case 'notes':
              return <GroupNotes key={group.id} group={group} value={value} onChange={(v) => setSel(group.id, v)} locale={locale} step={step} />;
            default:
              return null;
          }
        })}
      </div>

      {/* Live summary */}
      <ConfigSummary config={config} locale={locale} />

      {/* Validation notice */}
      {showErrors && missingTitles.length > 0 && (
        <div className="flex items-start gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>
            {locale === 'he' ? 'יש להשלים: ' : 'Please complete: '}
            {missingTitles.join(locale === 'he' ? '، ' : ', ')}
          </span>
        </div>
      )}

      {/* Purchase section (quantity + actions) */}
      <div ref={purchaseRef} className="flex flex-col gap-3" data-purchase-section>
        <div className="flex items-center gap-4">
          <span className="text-sm font-medium text-ink">{locale === 'he' ? 'כמות' : 'Quantity'}</span>
          <div className="flex items-center gap-1 rounded-full border border-sand-300 p-0.5">
            <button onClick={() => setQuantity((q) => Math.max(1, q - 1))} className="grid h-8 w-8 place-items-center rounded-full text-ink hover:bg-sand-100">
              <Minus size={15} />
            </button>
            <span className="w-8 text-center text-sm font-semibold">{quantity}</span>
            <button onClick={() => setQuantity((q) => q + 1)} className="grid h-8 w-8 place-items-center rounded-full text-ink hover:bg-sand-100">
              <Plus size={15} />
            </button>
          </div>
          <span className="ms-auto text-lg font-bold text-ink">{formatPrice(config.total, locale)}</span>
        </div>

        <button
          onClick={handleAddToCart}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-clay px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-clay-dark"
        >
          <ShoppingBag size={17} />
          {added ? (locale === 'he' ? 'נוסף לסל ✓' : 'Added to cart ✓') : locale === 'he' ? 'הוסף לסל' : 'Add to cart'}
        </button>

        <div className="flex gap-3">
          <button
            onClick={handleAddToCart}
            className="flex-1 rounded-full border border-ink bg-ink px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-ink-light"
          >
            {locale === 'he' ? 'קנה עכשיו' : 'Buy now'}
          </button>
          <button className="flex items-center justify-center gap-2 rounded-full border border-sand-300 px-5 py-3 text-sm font-medium text-ink hover:border-clay hover:text-clay transition-colors">
            <MessageCircleQuestion size={16} />
            {locale === 'he' ? 'בקש הצעת מחיר' : 'Request quote'}
          </button>
        </div>

        {/* Delivery estimate */}
        <div className="flex items-center gap-2 rounded-xl bg-sand-100 px-4 py-3 text-sm text-ink">
          <Truck size={16} className="text-clay shrink-0" />
          <span>
            {locale === 'he'
              ? `זמן אספקה משוער: כ-${product.deliveryDays} ימי עסקים, כולל הרכבה`
              : `Estimated delivery: ~${product.deliveryDays} business days, assembly included`}
          </span>
        </div>
      </div>

      {/* Mobile sticky bar */}
      <MobilePurchaseBar
        total={config.total}
        quantity={quantity}
        setQuantity={setQuantity}
        onAddToCart={handleAddToCart}
        locale={locale}
      />
    </div>
  );
}
