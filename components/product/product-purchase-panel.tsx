'use client';

import { useMemo, useRef, useState } from 'react';
import { Minus, Plus, ShoppingBag, Share2, AlertCircle } from 'lucide-react';
import type { OptionGroup, ProductDetail, Selections, SelectionValue } from '@/lib/configurator/types';
import type { Locale } from '@/lib/i18n/routing';
import { computeConfig, initSelections, groupSummaryText } from '@/lib/configurator/engine';
import { formatPrice, pick, salePrice } from '@/lib/utils';
import { siteConfig } from '@/lib/config/site';
import { Rating } from '@/components/ui/rating';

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

  const bedSizeGroup = product.groups.find((g) => g.kind === 'bed-size');
  const bedSizeSel = bedSizeGroup ? selections[bedSizeGroup.id] : undefined;
  const bedWidthId = bedSizeSel?.kind === 'bed-size' ? bedSizeSel.widthId : undefined;
  const bedSizeLabel = bedSizeGroup
    ? groupSummaryText(bedSizeGroup, selections[bedSizeGroup.id], locale) ?? undefined
    : undefined;

  const onSale = Boolean(product.discountPct);
  const saveAmount = onSale ? product.basePrice - salePrice(product.basePrice, product.discountPct) : 0;

  // Build blocks: non-notes groups. Add-ons merged into one block.
  const blocks: ({ type: 'single'; group: OptionGroup } | { type: 'addons'; groups: OptionGroup[] })[] = [];
  let addonsBlock: { type: 'addons'; groups: OptionGroup[] } | null = null;
  for (const g of product.groups) {
    if (ADDON_KINDS.includes(g.kind)) {
      if (!addonsBlock) { addonsBlock = { type: 'addons', groups: [] }; blocks.push(addonsBlock); }
      addonsBlock.groups.push(g);
    } else {
      blocks.push({ type: 'single', group: g });
    }
  }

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

  const renderGroup = (group: OptionGroup, step?: number) => {
    const value = selections[group.id];
    switch (group.kind) {
      case 'bed-size':
        return <GroupBedSize group={group} value={value} onChange={(v) => setSel(group.id, v)} locale={locale} step={step} />;
      case 'fabric':
        return <GroupFabric group={group} value={value} onChange={(v) => setSel(group.id, v)} locale={locale} />;
      case 'sofa-pieces':
        return <GroupSofaPieces group={group} value={value} onChange={(v) => setSel(group.id, v)} locale={locale} />;
      case 'frame-color':
        return <GroupFrameColor group={group} value={value} onChange={(v) => setSel(group.id, v)} locale={locale} />;
      case 'addon-toggle':
        return <GroupToggleAddon group={group} value={value} onChange={(v) => setSel(group.id, v)} locale={locale} />;
      case 'addon-mattress':
        return (
          <GroupMattress
            group={group}
            value={value}
            onChange={(v) => setSel(group.id, v)}
            locale={locale}
            widthId={bedWidthId}
            bedSizeLabel={bedSizeLabel}
          />
        );
      case 'notes':
        return <GroupNotes group={group} value={value} onChange={(v) => setSel(group.id, v)} locale={locale} />;
      default:
        return null;
    }
  };

  const waLink = `https://wa.me/${siteConfig.whatsapp}?text=${encodeURIComponent(
    (isRtl ? 'שלום, אני צריך עזרה עם המוצר: ' : 'Hi, I need help with: ') + pick(product.name, locale),
  )}`;

  return (
    <div className="flex flex-col">
      {/* ── Header: name · share · stars · description · price ── */}
      <div className="pb-5">
        <div className="flex items-start justify-between gap-3">
          <button
            aria-label="share"
            className="mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-full border border-sand-300 text-ink transition-colors hover:border-clay hover:text-clay"
          >
            <Share2 size={16} />
          </button>
          <div className="flex-1 text-end">
            {product.subtitle && (
              <p className="text-sm text-ink-muted">{pick(product.subtitle, locale)}</p>
            )}
            <h1
              className="text-2xl font-bold text-ink md:text-3xl"
              style={{ fontFamily: 'var(--font-frank)' }}
            >
              {pick(product.name, locale)}
            </h1>
          </div>
        </div>

        <div className="mt-2 flex justify-end">
          <Rating value={product.rating} count={product.reviewCount} />
        </div>

        {product.description && (
          <p className="mt-3 text-sm leading-relaxed text-ink-muted">
            {pick(product.description, locale)}
          </p>
        )}

        {/* Price row: strikethrough original · current price */}
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
          {onSale && (
            <span className="text-base text-ink-muted line-through">
              {formatPrice(product.basePrice, locale)}
            </span>
          )}
          <span className="text-2xl font-bold text-clay">{formatPrice(config.unitPrice, locale)}</span>
          {saveAmount > 0 && (
            <span className="rounded-full bg-clay/10 px-2.5 py-0.5 text-xs font-semibold text-clay">
              {locale === 'he'
                ? `חיסכון ${formatPrice(saveAmount, locale)}`
                : `Save ${formatPrice(saveAmount, locale)}`}
            </span>
          )}
        </div>
      </div>

      {/* ── Configuration sections ── */}
      <div className="space-y-4 border-t border-sand-100 pt-4">
        {blocks.map((block, i) => {
          const stepNum = i + 1;

          if (block.type === 'addons') {
            return (
              <div key="addons" className="pt-2">
                <p className="mb-3 text-end text-sm font-bold text-ink">
                  {locale === 'he' ? 'תוספות' : 'Add-ons'}
                </p>
                <div className="divide-y divide-sand-100">
                  {block.groups.map((g) => (
                    <div key={g.id} className="py-3 first:pt-0 last:pb-0">
                      {renderGroup(g)}
                    </div>
                  ))}
                </div>
              </div>
            );
          }

          const g = block.group;
          const isNotes = g.kind === 'notes';

          // bed-size owns its own card + numbered title — no parent wrapper needed
          if (g.kind === 'bed-size') {
            return <div key={g.id}>{renderGroup(g, stepNum)}</div>;
          }

          return (
            <div key={g.id} className="pt-2">
              <p className="mb-3 text-end text-sm font-bold text-ink">
                {pick(g.title, locale)}
                {!isNotes && g.required && <span className="text-clay"> *</span>}
              </p>
              {renderGroup(g)}
            </div>
          );
        })}
      </div>

      {/* ── Validation notice ── */}
      {showErrors && missingTitles.length > 0 && (
        <div className="mt-3 flex items-start gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>
            {(locale === 'he' ? 'יש להשלים: ' : 'Please complete: ') + missingTitles.join(', ')}
          </span>
        </div>
      )}

      {/* ── Total price line ── */}
      <div className="mt-4 flex items-center justify-between border-t border-sand-100 pt-4">
        <span className="text-xl font-bold text-clay">{formatPrice(config.total, locale)}</span>
        <span className="text-sm font-bold text-ink">
          {locale === 'he' ? ':מחיר כולל' : 'Total price:'}
        </span>
      </div>

      {/* ── CTA: [Qty] [Add to Cart] [Buy Now] ── */}
      <div ref={purchaseRef} className="mt-4 space-y-3" data-purchase-section>
        <div className="flex items-center gap-2">
          {/* Qty stepper — in RTL renders on visual right */}
          <div className="flex shrink-0 items-center rounded-full border border-sand-300 p-0.5">
            <button
              onClick={() => setQuantity((q) => q + 1)}
              className="grid h-9 w-9 place-items-center rounded-full text-ink transition-colors hover:bg-sand-100"
            >
              <Plus size={14} />
            </button>
            <span className="w-8 text-center text-sm font-semibold">{quantity}</span>
            <button
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="grid h-9 w-9 place-items-center rounded-full text-ink transition-colors hover:bg-sand-100"
            >
              <Minus size={14} />
            </button>
          </div>

          {/* Add to Cart — wider */}
          <button
            onClick={handleAddToCart}
            className="flex flex-[2] items-center justify-center gap-2 rounded-full bg-clay px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-clay-dark"
          >
            <ShoppingBag size={16} />
            {added
              ? locale === 'he' ? 'נוסף לסל ✓' : 'Added ✓'
              : locale === 'he' ? 'הוסף לסל' : 'Add to cart'}
          </button>

          {/* Buy Now — narrower, same orange */}
          <button
            onClick={handleAddToCart}
            className="flex-1 rounded-full bg-clay px-3 py-3 text-sm font-semibold text-white transition-colors hover:bg-clay-dark"
          >
            {locale === 'he' ? 'קנה עכשיו' : 'Buy now'}
          </button>
        </div>

        {/* WhatsApp help */}
        <a
          href={waLink}
          target="_blank"
          rel="noopener noreferrer"
          className="flex w-full items-center justify-center gap-2 rounded-full bg-[#25D366] px-6 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90"
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
            <path d="M17.47 14.38c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.67.15s-.77.96-.94 1.16-.35.22-.64.07a8.1 8.1 0 0 1-2.39-1.47 9 9 0 0 1-1.65-2.06c-.17-.3 0-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.6-.92-2.2-.24-.58-.49-.5-.67-.5l-.57-.01c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.75-.72 2-1.41.24-.7.24-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12 2a10 10 0 0 0-8.6 15.06L2 22l5.06-1.33A10 10 0 1 0 12 2" />
          </svg>
          {locale === 'he'
            ? 'צריך עזרה? פנה לשירות הלקוחות שלנו'
            : 'Need help? Contact our customer service'}
        </a>

        {/* Black info bar */}
        <div className="w-full rounded-full bg-ink px-6 py-3 text-center text-sm font-medium text-white/90">
          {locale === 'he'
            ? 'הצוות שלנו ייצור איתך קשר בקרוב עם כל פרטי ההזמנה האישית לפני הייצור'
            : 'Our team will contact you shortly with all custom order details before production'}
        </div>
      </div>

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
