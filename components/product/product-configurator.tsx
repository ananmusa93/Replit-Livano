'use client';

import { useMemo, useRef, useState } from 'react';
import { Minus, Plus, ShoppingCart, Zap, Headphones, MessageCircle, AlertCircle } from 'lucide-react';
import type {
  ProductDetail,
  Selections,
  SelectionValue,
  FabricGroup,
  AddonsGroup,
  SizeGroup,
} from '@/lib/configurator/types';
import type { Locale } from '@/lib/i18n/routing';
import { computeConfig, initSelections, fabricLabel, sizeLabel } from '@/lib/configurator/engine';
import { pick, formatPrice } from '@/lib/utils';
import { siteConfig } from '@/lib/config/site';

import { CollapsibleCard } from './configurator/primitives';
import { SizeSection } from './configurator/size-section';
import { FabricSection } from './configurator/fabric-section';
import { AddonsSection } from './configurator/addons-section';
import { NotesSection } from './configurator/notes-section';
import { SummaryBox } from './configurator/summary-box';
import { FabricCatalogModal } from './configurator/fabric-catalog-modal';
import { MattressModal } from './configurator/mattress-modal';

export function ProductConfigurator({ product, locale }: { product: ProductDetail; locale: Locale }) {
  const [selections, setSelections] = useState<Selections>(() => initSelections(product));
  const [quantity, setQuantity] = useState(1);
  const [showErrors, setShowErrors] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  // Collapsible state (all open initially)
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({});
  const isOpen = (id: string) => openSections[id] ?? true;
  const toggle = (id: string) => setOpenSections((p) => ({ ...p, [id]: !isOpen(id) }));

  // Modals
  const [catalogModal, setCatalogModal] = useState<{ initialId: string } | null>(null);
  const [mattressItemId, setMattressItemId] = useState<string | null>(null);

  const config = useMemo(
    () => computeConfig(product, selections, quantity, locale),
    [product, selections, quantity, locale],
  );

  const setSel = (groupId: string, v: SelectionValue) =>
    setSelections((prev) => ({ ...prev, [groupId]: v }));

  const fabricGroup = product.groups.find((g): g is FabricGroup => g.kind === 'fabric');
  const addonsGroup = product.groups.find((g): g is AddonsGroup => g.kind === 'addons');
  const fabricSel =
    fabricGroup && selections[fabricGroup.id]?.kind === 'fabric'
      ? (selections[fabricGroup.id] as Extract<SelectionValue, { kind: 'fabric' }>)
      : undefined;
  const mattressItem = addonsGroup?.items.find((it) => it.id === mattressItemId);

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

  // ── Collapsed summaries ──
  const summaryFor = (groupId: string): string | undefined => {
    const g = product.groups.find((x) => x.id === groupId);
    const sel = selections[groupId];
    if (!g || !sel) return undefined;
    if (g.kind === 'size' && sel.kind === 'size') {
      return sizeLabel(g as SizeGroup, sel, locale) ?? (locale === 'he' ? 'בחר מידה' : 'Select a size');
    }
    if (g.kind === 'fabric' && sel.kind === 'fabric') {
      return fabricLabel(g as FabricGroup, sel, locale) ?? (locale === 'he' ? 'בחר בד וצבע' : 'Select fabric & color');
    }
    if (g.kind === 'addons' && sel.kind === 'addons') {
      return (g as AddonsGroup).items
        .map((it) => {
          const c = sel.choices[it.id];
          const v = c === undefined ? (locale === 'he' ? 'לא נבחר' : 'Not selected') : c === 'yes' ? (locale === 'he' ? 'כן' : 'Yes') : locale === 'he' ? 'לא' : 'No';
          return `${pick(it.category, locale)}: ${v}`;
        })
        .join(' · ');
    }
    return undefined;
  };

  // ── WhatsApp message ──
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
        if (sel.choices[item.id] === 'yes') waLines.push(`• ${pick(item.category, locale)}: ${pick(item.title, locale)}`);
      }
    }
  }
  const waText =
    (locale === 'he'
      ? `שלום! אני מעוניין/ת ב${pick(product.name, locale)} עם התצורה הבאה:\n\n`
      : `Hi! I'm interested in the ${pick(product.name, locale)} with this configuration:\n\n`) +
    waLines.join('\n') +
    `\n• ${locale === 'he' ? 'כמות' : 'Quantity'}: ${quantity}` +
    `\n• ${locale === 'he' ? 'סה״כ' : 'Total'}: ${
      config.priceOnRequest
        ? locale === 'he' ? 'מחיר לפי בקשה (מידה מותאמת)' : 'Price on request (custom size)'
        : formatPrice(config.total, locale)
    }\n\n` +
    (locale === 'he' ? 'אשמח לאישור זמינות והשלבים הבאים. תודה!' : 'Please confirm availability and next steps. Thanks!');
  const waLink = `https://wa.me/${siteConfig.whatsapp}?text=${encodeURIComponent(waText)}`;

  // ── Render numbered configurator cards ──
  let step = 0;
  const cards = product.groups.map((g) => {
    const sel = selections[g.id];
    if (g.kind === 'size' && sel?.kind === 'size') {
      step += 1;
      return (
        <CollapsibleCard key={g.id} n={step} title={pick(g.title, locale)} required={g.required} open={isOpen(g.id)} onToggle={() => toggle(g.id)} summary={summaryFor(g.id)}>
          <SizeSection group={g} value={sel} onChange={(v) => setSel(g.id, v)} locale={locale} />
        </CollapsibleCard>
      );
    }
    if (g.kind === 'fabric' && sel?.kind === 'fabric') {
      step += 1;
      return (
        <CollapsibleCard key={g.id} n={step} title={pick(g.title, locale)} required={g.required} open={isOpen(g.id)} onToggle={() => toggle(g.id)} summary={summaryFor(g.id)}>
          <FabricSection group={g} value={sel} onOpenCatalog={(initialId) => setCatalogModal({ initialId })} locale={locale} />
        </CollapsibleCard>
      );
    }
    if (g.kind === 'addons' && sel?.kind === 'addons') {
      step += 1;
      return (
        <CollapsibleCard key={g.id} n={step} title={pick(g.title, locale)} open={isOpen(g.id)} onToggle={() => toggle(g.id)} summary={summaryFor(g.id)}>
          <AddonsSection group={g} value={sel} onChange={(v) => setSel(g.id, v)} onPicker={(itemId) => setMattressItemId(itemId)} locale={locale} />
        </CollapsibleCard>
      );
    }
    if (g.kind === 'notes' && sel?.kind === 'notes') {
      return <NotesSection key={g.id} group={g} value={sel} onChange={(v) => setSel(g.id, v)} locale={locale} />;
    }
    return null;
  });

  return (
    <div ref={topRef} className="min-w-0 space-y-5">
      {cards}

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
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[auto_1fr_1fr]">
        <div className="flex items-center justify-center gap-2 rounded-xl border border-sand-400 bg-white px-3 py-2">
          <span className="pe-1 text-xs font-semibold uppercase tracking-wide text-ink-muted">
            {locale === 'he' ? 'כמות' : 'Qty'}
          </span>
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            aria-label={locale === 'he' ? 'הפחת כמות' : 'Decrease quantity'}
            className="grid h-9 w-9 place-items-center rounded-full border border-sand-400 bg-sand-50 text-ink transition hover:border-clay hover:text-clay"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="min-w-[2rem] text-center text-base font-bold tabular-nums">{quantity}</span>
          <button
            type="button"
            onClick={() => setQuantity((q) => q + 1)}
            aria-label={locale === 'he' ? 'הוסף כמות' : 'Increase quantity'}
            className="grid h-9 w-9 place-items-center rounded-full border border-sand-400 bg-sand-50 text-ink transition hover:border-clay hover:text-clay"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <button
          onClick={handleOrder}
          className="flex flex-col items-center justify-center rounded-xl border-2 border-clay bg-white px-4 py-3 text-clay transition hover:bg-clay/10"
        >
          <span className="flex items-center gap-2 text-sm font-bold">
            <ShoppingCart className="h-4 w-4" /> {locale === 'he' ? 'הוסף לסל' : 'Add to Cart'}
          </span>
          <span className="text-xs">{locale === 'he' ? 'שמור את התצורה' : 'Save your configuration'}</span>
        </button>

        <button
          onClick={handleOrder}
          className="flex flex-col items-center justify-center rounded-xl bg-clay px-4 py-3 text-white transition hover:bg-clay-dark"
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
      {catalogModal && fabricGroup && (
        <FabricCatalogModal
          catalogs={fabricGroup.catalogs}
          initialCatalogId={catalogModal.initialId}
          currentCatalogId={fabricSel?.catalogId}
          currentColorId={fabricSel?.colorId}
          onConfirm={(catalogId, colorId) => {
            setSel(fabricGroup.id, { kind: 'fabric', catalogId, colorId });
            setCatalogModal(null);
          }}
          onClose={() => setCatalogModal(null)}
          locale={locale}
        />
      )}

      {/* Mattress modal */}
      {mattressItem && addonsGroup && (
        <MattressModal
          item={mattressItem}
          onConfirm={() => {
            const sel = selections[addonsGroup.id];
            const choices = sel?.kind === 'addons' ? sel.choices : {};
            setSel(addonsGroup.id, { kind: 'addons', choices: { ...choices, [mattressItem.id]: 'yes' } });
            setMattressItemId(null);
          }}
          onClose={() => setMattressItemId(null)}
          locale={locale}
        />
      )}
    </div>
  );
}
