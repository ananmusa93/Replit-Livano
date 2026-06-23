'use client';

import { useMemo, useRef, useState } from 'react';
import { Minus, Plus, ShoppingCart, Zap, Headphones, MessageCircle, AlertCircle } from 'lucide-react';
import type {
  ProductDetail,
  Selections,
  SelectionValue,
  FabricGroup,
} from '@/lib/configurator/types';
import type { Locale } from '@/lib/i18n/routing';
import { computeConfig, initSelections, fabricLabel, sizeLabel } from '@/lib/configurator/engine';
import { pick, formatPrice } from '@/lib/utils';
import { siteConfig } from '@/lib/config/site';

import { SizeSection } from './configurator/size-section';
import { FabricSection } from './configurator/fabric-section';
import { AddonsSection } from './configurator/addons-section';
import { NotesSection } from './configurator/notes-section';
import { SummaryBox } from './configurator/summary-box';
import { FabricCatalogModal } from './configurator/fabric-catalog-modal';

export function ProductConfigurator({ product, locale }: { product: ProductDetail; locale: Locale }) {
  const [selections, setSelections] = useState<Selections>(() => initSelections(product));
  const [quantity, setQuantity] = useState(1);
  const [openCatalogId, setOpenCatalogId] = useState<string | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  const config = useMemo(
    () => computeConfig(product, selections, quantity, locale),
    [product, selections, quantity, locale],
  );

  const setSel = (groupId: string, v: SelectionValue) =>
    setSelections((prev) => ({ ...prev, [groupId]: v }));

  const fabricGroup = product.groups.find((g): g is FabricGroup => g.kind === 'fabric');
  const fabricSel = fabricGroup && selections[fabricGroup.id]?.kind === 'fabric'
    ? (selections[fabricGroup.id] as Extract<SelectionValue, { kind: 'fabric' }>)
    : undefined;
  const openCatalog = fabricGroup?.catalogs.find((c) => c.id === openCatalogId);

  // Phase 1 order channel is WhatsApp (no cart/checkout yet) — both CTAs start the
  // order with the full configuration. Invalid config scrolls to the missing step.
  const handleOrder = () => {
    if (!config.valid) {
      setShowErrors(true);
      topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (typeof window !== 'undefined') window.open(waLink, '_blank', 'noopener,noreferrer');
  };

  const missingTitles = config.missingRequired
    .map((id) => product.groups.find((g) => g.id === id))
    .filter(Boolean)
    .map((g) => pick(g!.title, locale));

  // ── WhatsApp message with the full configuration ──
  const waLines: string[] = [];
  for (const g of product.groups) {
    const sel = selections[g.id];
    if (g.kind === 'size' && sel?.kind === 'size') {
      const l = sizeLabel(g, sel, locale);
      if (l) waLines.push(`• ${pick(g.title, locale)}: ${l}`);
    }
    if (g.kind === 'fabric' && sel?.kind === 'fabric') {
      const l = fabricLabel(g, sel, locale);
      if (l) waLines.push(`• ${pick(g.title, locale)}: ${l}`);
    }
    if (g.kind === 'addons' && sel?.kind === 'addons') {
      for (const item of g.items) {
        if (sel.on[item.id]) waLines.push(`• ${pick(item.category, locale)}: ${pick(item.title, locale)}`);
      }
    }
  }
  const waText =
    (locale === 'he'
      ? `שלום! אני מעוניין/ת ב${pick(product.name, locale)} עם התצורה הבאה:\n\n`
      : `Hi! I'm interested in the ${pick(product.name, locale)} with this configuration:\n\n`) +
    waLines.join('\n') +
    `\n• ${locale === 'he' ? 'כמות' : 'Quantity'}: ${quantity}` +
    `\n• ${locale === 'he' ? 'סה״כ' : 'Total'}: ${formatPrice(config.total, locale)}\n\n` +
    (locale === 'he' ? 'אשמח לאישור זמינות והשלבים הבאים. תודה!' : 'Please confirm availability and next steps. Thanks!');
  const waLink = `https://wa.me/${siteConfig.whatsapp}?text=${encodeURIComponent(waText)}`;

  // ── Render groups with step numbers (size/fabric/addons numbered; notes not) ──
  let step = 0;
  const sections = product.groups.map((g) => {
    const sel = selections[g.id];
    if (g.kind === 'size' && sel?.kind === 'size') {
      step += 1;
      return <SizeSection key={g.id} group={g} step={step} value={sel} onChange={(v) => setSel(g.id, v)} locale={locale} />;
    }
    if (g.kind === 'fabric' && sel?.kind === 'fabric') {
      step += 1;
      return (
        <FabricSection
          key={g.id}
          group={g}
          step={step}
          value={sel}
          onOpenCatalog={(catalogId) => setOpenCatalogId(catalogId)}
          locale={locale}
        />
      );
    }
    if (g.kind === 'addons' && sel?.kind === 'addons') {
      step += 1;
      return <AddonsSection key={g.id} group={g} step={step} value={sel} onChange={(v) => setSel(g.id, v)} locale={locale} />;
    }
    if (g.kind === 'notes' && sel?.kind === 'notes') {
      return <NotesSection key={g.id} group={g} value={sel} onChange={(v) => setSel(g.id, v)} locale={locale} />;
    }
    return null;
  });

  return (
    <div ref={topRef} className="space-y-5">
      {sections}

      {/* Validation notice */}
      {showErrors && missingTitles.length > 0 && (
        <div className="flex items-start gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{(locale === 'he' ? 'יש להשלים: ' : 'Please complete: ') + missingTitles.join(', ')}</span>
        </div>
      )}

      {/* Summary */}
      <SummaryBox
        config={config}
        discountPct={product.discountPct}
        locale={locale}
        onEdit={() => topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
      />

      {/* Customer service note */}
      <div className="flex items-start gap-3 rounded-xl bg-clay/5 p-4">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white">
          <Headphones className="h-5 w-5 text-clay" />
        </div>
        <p className="text-sm font-medium text-ink">
          {locale === 'he'
            ? 'צוות שירות הלקוחות שלנו ייצור איתך קשר לאישור כל פרטי ההזמנה.'
            : 'Our customer service team will contact you to confirm all the order configuration.'}
        </p>
      </div>

      {/* Qty + CTAs */}
      <div className="grid grid-cols-[auto_1fr_1fr] gap-3">
        <div className="flex items-center rounded-xl border border-sand-200 bg-white px-2 py-2">
          <span className="px-1.5 text-xs font-semibold uppercase tracking-wide text-ink-muted">
            {locale === 'he' ? 'כמות' : 'Qty'}
          </span>
          <button
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            aria-label={locale === 'he' ? 'הפחת כמות' : 'Decrease quantity'}
            className="grid h-8 w-8 place-items-center rounded-md hover:bg-sand-100"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="w-7 text-center text-sm font-semibold">{quantity}</span>
          <button
            onClick={() => setQuantity((q) => q + 1)}
            aria-label={locale === 'he' ? 'הוסף כמות' : 'Increase quantity'}
            className="grid h-8 w-8 place-items-center rounded-md hover:bg-sand-100"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <button
          onClick={handleOrder}
          className="flex flex-col items-center justify-center rounded-xl border-2 border-clay bg-white px-3 py-3 text-clay transition hover:bg-clay/10"
        >
          <span className="flex items-center gap-2 text-sm font-bold">
            <ShoppingCart className="h-4 w-4" /> {locale === 'he' ? 'הוסף לסל' : 'Add to Cart'}
          </span>
          <span className="text-xs">{locale === 'he' ? 'שמור את התצורה' : 'Save your configuration'}</span>
        </button>

        <button
          onClick={handleOrder}
          className="flex flex-col items-center justify-center rounded-xl bg-clay px-3 py-3 text-white transition hover:bg-clay-dark"
        >
          <span className="flex items-center gap-2 text-sm font-bold">
            <Zap className="h-4 w-4 fill-white" /> {locale === 'he' ? 'קנה עכשיו' : 'Buy Now'}
          </span>
          <span className="text-xs">{locale === 'he' ? 'תשלום מאובטח' : 'Checkout securely'}</span>
        </button>
      </div>

      {/* WhatsApp */}
      <a
        href={waLink}
        target="_blank"
        rel="noopener noreferrer"
        className="flex w-full items-center gap-3 rounded-xl bg-[#25D366] px-5 py-4 text-start text-white transition hover:opacity-95"
      >
        <MessageCircle className="h-6 w-6 shrink-0" />
        <div className="text-sm">
          <p className="font-bold">{locale === 'he' ? 'צריך עזרה? פנה לשירות הלקוחות שלנו' : 'Need help? Contact our customer service'}</p>
          <p className="opacity-90">{locale === 'he' ? 'אנחנו כאן כדי לעזור לך להתאים את המוצר המושלם.' : "We're here to help you customize your perfect piece."}</p>
        </div>
      </a>

      {/* Fabric catalog modal */}
      {openCatalog && (
        <FabricCatalogModal
          catalog={openCatalog}
          selectedColorId={fabricSel?.catalogId === openCatalog.id ? fabricSel?.colorId : undefined}
          onSelect={(catalogId, colorId) => {
            if (fabricGroup) setSel(fabricGroup.id, { kind: 'fabric', catalogId, colorId });
            setOpenCatalogId(null);
          }}
          onClose={() => setOpenCatalogId(null)}
          locale={locale}
        />
      )}
    </div>
  );
}
