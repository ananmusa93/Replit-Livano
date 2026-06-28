'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { cn, formatPrice, salePrice, type DiscountType, type LocalizedText } from '@/lib/utils';
import {
  TextField,
  NumberField,
  SelectField,
  Toggle,
  BilingualInput,
  BilingualTextarea,
  inputCls,
  labelCls,
} from './form-field';
import { Section } from './section';
import { MediaField, MediaGalleryField } from './media-field';
import { TabbedEntityEditor, type EditorTab } from './tabbed-entity-editor';
import { PublishControls } from './publish-controls';
import { RelationMultiSelect } from './relation-multi-select';
import { ProductConfiguratorTab, normalizeConfiguratorConfig } from './product-configurator-tab';
import { ProductInfoEditorTab } from './product-info-editor-tab';
import { saveProductAction, deleteProductAction } from '@/app/admin/(protected)/catalog/products/actions';
import type { ConfiguratorConfig } from '@/lib/configurator/registry';
import type { ProductInfoTab } from '@/lib/config/product-info-tabs';
import type { InfoTemplateOption } from '@/lib/server/admin/info-templates';
import type {
  ProductEditData,
  CategoryOption,
  CollectionOption,
  ConfiguratorOptions,
  SaveProductInput,
  ProductStatus,
} from '@/lib/server/admin/products';

/**
 * Tabbed product editor (Slice 2) built on the shared kit: TabbedEntityEditor +
 * PublishControls + Section + form-field + bilingual-input + media-field. ALL tab
 * panels stay mounted, so one Save submits the whole entity. The functional tabs
 * cover the v1 "spine" (General / Pricing / Categories / Images / SEO /
 * Publishing); Configurator / Translations / History are honest "Soon" tabs —
 * Configurator authoring is Slice 5 (the storefront read side is still un-wired).
 */

const blank: LocalizedText = { he: '', en: '' };

function toLT(v: unknown): LocalizedText {
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return { he: typeof o.he === 'string' ? o.he : '', en: typeof o.en === 'string' ? o.en : '' };
  }
  return { ...blank };
}

function toStr(v: unknown): string {
  return typeof v === 'string' ? v : '';
}

function slugify(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function parseNum(s: string): number | null {
  const t = s.trim();
  if (t === '') return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

/** Integer fields (discount_pct, *_days are `int` columns): round + clamp so a
 *  typed decimal/out-of-range value can't reach Postgres and raise a raw 22P02. */
function toInt(s: string): number | null {
  const n = parseNum(s);
  return n == null ? null : Math.round(n);
}
function clampInt(n: number | null, lo: number, hi: number): number | null {
  return n == null ? null : Math.min(hi, Math.max(lo, n));
}

/** Money field (fixed ₪ discount): parse to ≤2 decimals, never negative. */
function toMoney(s: string): number | null {
  const n = parseNum(s);
  return n == null ? null : Math.max(0, Math.round(n * 100) / 100);
}

function fmtUpdated(iso?: string): string | undefined {
  if (!iso) return undefined;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return undefined;
  return d.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
  });
}

export function ProductEditor({
  initial,
  categories,
  collections,
  configuratorOptions,
  infoTemplates,
}: {
  initial?: ProductEditData;
  categories: CategoryOption[];
  collections: CollectionOption[];
  configuratorOptions: ConfiguratorOptions;
  infoTemplates: InfoTemplateOption[];
}) {
  const router = useRouter();
  const [saving, startSave] = useTransition();
  const [deleting, startDelete] = useTransition();
  const isEdit = !!initial;

  // Core
  const [name, setName] = useState<LocalizedText>(initial?.name ?? { ...blank });
  const [slug, setSlug] = useState(initial?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(!!initial);
  const [subtitle, setSubtitle] = useState<LocalizedText>(initial?.subtitle ?? { ...blank });
  const [description, setDescription] = useState<LocalizedText>(initial?.description ?? { ...blank });
  const [sku, setSku] = useState(initial?.sku ?? '');

  // Pricing — discount is a linked TYPE (% or ₪) + value (0010 unified model).
  const [basePrice, setBasePrice] = useState(initial ? String(initial.basePrice) : '');
  const [discountType, setDiscountType] = useState<DiscountType>(initial?.discountType ?? 'percentage');
  const [discountValue, setDiscountValue] = useState(
    initial?.discountValue != null ? String(initial.discountValue) : '',
  );

  // Status / curation
  const [status, setStatus] = useState<ProductStatus>(initial?.status ?? 'draft');
  const [detailStatus, setDetailStatus] = useState<'draft' | 'published'>(initial?.detailStatus ?? 'draft');
  const [isBestSeller, setIsBestSeller] = useState(initial?.isBestSeller ?? false);
  const [isFeatured, setIsFeatured] = useState(initial?.isFeatured ?? false);

  // Fulfilment
  const [deliveryDays, setDeliveryDays] = useState(initial?.deliveryDays != null ? String(initial.deliveryDays) : '');
  const [prodMin, setProdMin] = useState(initial?.productionDaysMin != null ? String(initial.productionDaysMin) : '');
  const [prodMax, setProdMax] = useState(initial?.productionDaysMax != null ? String(initial.productionDaysMax) : '');

  // Highlights
  const [highlights, setHighlights] = useState<LocalizedText[]>(initial?.highlights ?? []);

  // Media
  const [imagePath, setImagePath] = useState(initial?.imagePath ?? '');
  const [gallery, setGallery] = useState<string[]>(initial?.gallery ?? []);

  // Organization (categories + collections — the Product owns these links)
  const [categoryIds, setCategoryIds] = useState<string[]>(initial?.categoryIds ?? []);
  const [collectionIds, setCollectionIds] = useState<string[]>(initial?.collectionIds ?? []);

  // Configurator (Layer 2): master "customize" toggle + the working config draft.
  // Off → save null (default template); on → save the authored sections.
  const [configuratorOn, setConfiguratorOn] = useState(!!initial?.configurator);
  const [configuratorCfg, setConfiguratorCfg] = useState<ConfiguratorConfig>(() =>
    normalizeConfiguratorConfig(initial?.configurator),
  );

  // Product Information tabs (Product Information Engine).
  const [infoTabs, setInfoTabs] = useState<ProductInfoTab[]>(initial?.infoTabs ?? []);

  // SEO
  const [metaTitle, setMetaTitle] = useState<LocalizedText>(toLT(initial?.seo?.metaTitle));
  const [metaDescription, setMetaDescription] = useState<LocalizedText>(toLT(initial?.seo?.metaDescription));
  const [ogImage, setOgImage] = useState(toStr(initial?.seo?.ogImage));
  const [canonical, setCanonical] = useState(toStr(initial?.seo?.canonical));
  const [noindex, setNoindex] = useState(initial?.noindex ?? false);

  // Keep slug auto-synced from the name until the author edits it manually.
  const onNameChange = (v: LocalizedText) => {
    setName(v);
    if (!slugTouched) setSlug(slugify(v.en || v.he));
  };

  const addHighlight = () => setHighlights((h) => [...h, { ...blank }]);
  const setHighlight = (i: number, v: LocalizedText) =>
    setHighlights((h) => h.map((x, idx) => (idx === i ? v : x)));
  const removeHighlight = (i: number) => setHighlights((h) => h.filter((_, idx) => idx !== i));

  // Parse the discount once (type-aware): whole % (0–100) or a ₪ amount. Used by
  // both the payload and the live preview so they can never disagree.
  const parsedDiscountValue =
    discountType === 'percentage' ? clampInt(toInt(discountValue), 0, 100) : toMoney(discountValue);
  const previewBase = parseNum(basePrice) ?? 0;
  const previewFinal = salePrice({ basePrice: previewBase, discountType, discountValue: parsedDiscountValue });
  const showDiscountPreview = previewBase > 0 && parsedDiscountValue != null && parsedDiscountValue > 0;

  const buildPayload = (): SaveProductInput => {
    const finalSlug = slug.trim() || slugify(name.en || name.he);
    const seo: Record<string, unknown> = {};
    if (metaTitle.he.trim() || metaTitle.en.trim()) seo.metaTitle = metaTitle;
    if (metaDescription.he.trim() || metaDescription.en.trim()) seo.metaDescription = metaDescription;
    if (ogImage.trim()) seo.ogImage = ogImage.trim();
    if (canonical.trim()) seo.canonical = canonical.trim();

    return {
      id: initial?.id,
      slug: finalSlug,
      name,
      subtitle,
      description,
      sku: sku.trim() || null,
      basePrice: parseNum(basePrice) ?? 0,
      discountType,
      discountValue: parsedDiscountValue,
      status,
      detailStatus,
      isBestSeller,
      isFeatured,
      deliveryDays: clampInt(toInt(deliveryDays), 0, 100000),
      productionDaysMin: clampInt(toInt(prodMin), 0, 100000),
      productionDaysMax: clampInt(toInt(prodMax), 0, 100000),
      highlights: highlights.filter((h) => h.he.trim() || h.en.trim()),
      imagePath,
      gallery,
      categoryIds,
      collectionIds,
      configurator: configuratorOn ? configuratorCfg : null,
      infoTabs,
      seo,
      noindex,
    };
  };

  const onSubmit = () => {
    if (!name.he.trim() && !name.en.trim()) {
      toast.error('Product name is required (Hebrew or English).');
      return;
    }
    const payload = buildPayload();
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(payload.slug)) {
      toast.error('Slug must be lowercase letters, numbers and single hyphens.');
      return;
    }

    startSave(async () => {
      const result = await saveProductAction(payload);
      if (result.ok) {
        toast.success(isEdit ? 'Product saved.' : 'Product created.');
        if (!isEdit) router.push(`/admin/catalog/products/${result.id}`);
        else router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  };

  const onDelete = () => {
    if (!initial) return;
    if (!window.confirm('Delete this product? This removes its gallery and category links. This cannot be undone.')) {
      return;
    }
    startDelete(async () => {
      const result = await deleteProductAction(initial.id);
      if (result.ok) {
        toast.success('Product deleted.');
        router.push('/admin/catalog/products');
      } else {
        toast.error(result.error);
      }
    });
  };

  // ── Tab content ─────────────────────────────────────────────────────────────

  const generalTab = (
    <>
      <Section title="Basics" description="Name, slug and descriptions (Hebrew + English).">
        <BilingualInput label="Name" value={name} onChange={onNameChange} required placeholder="Oak Bed Frame" />
        <TextField
          label="Slug"
          required
          dir="ltr"
          value={slug}
          onChange={(v) => {
            setSlug(v);
            setSlugTouched(true);
          }}
          placeholder="oak-bed-frame"
          hint="Lowercase letters, numbers, hyphens. Used in the product URL."
        />
        <BilingualInput label="Subtitle" value={subtitle} onChange={setSubtitle} placeholder="Short tagline" />
        <BilingualTextarea label="Description" value={description} onChange={setDescription} rows={5} />
      </Section>

      <Section title="Highlights" description="Short selling points shown on the product page (bilingual). Optional.">
        {highlights.length === 0 && <p className="text-sm text-ink-muted">No highlights yet.</p>}
        <div className="space-y-3">
          {highlights.map((h, i) => (
            <div key={i} className="flex items-start gap-2">
              <div className="flex-1">
                <BilingualInput value={h} onChange={(v) => setHighlight(i, v)} placeholder="Solid oak, handcrafted" />
              </div>
              <button
                type="button"
                onClick={() => removeHighlight(i)}
                className="mt-5 rounded-lg border border-sand-300 p-2 text-ink-muted transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                aria-label="Remove highlight"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={addHighlight}
          className="inline-flex items-center gap-1.5 rounded-lg border border-sand-300 px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-sand-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
        >
          <Plus size={15} /> Add highlight
        </button>
      </Section>
    </>
  );

  const pricingTab = (
    <>
      <Section title="Pricing">
        <NumberField label="Base price (₪)" required min={0} step={0.01} value={basePrice} onChange={setBasePrice} placeholder="0.00" />

        {/* Discount: linked TYPE (% off / ₪ off) + value, one consistent control. */}
        <div>
          <span className={labelCls}>Discount</span>
          <div className="flex items-stretch gap-2">
            <div className="inline-flex shrink-0 overflow-hidden rounded-lg border border-sand-300">
              <button
                type="button"
                onClick={() => setDiscountType('percentage')}
                aria-pressed={discountType === 'percentage'}
                className={cn(
                  'px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-clay',
                  discountType === 'percentage' ? 'bg-clay text-white' : 'bg-white text-ink hover:bg-sand-100',
                )}
              >
                % off
              </button>
              <button
                type="button"
                onClick={() => setDiscountType('fixed')}
                aria-pressed={discountType === 'fixed'}
                className={cn(
                  'border-s border-sand-300 px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-clay',
                  discountType === 'fixed' ? 'bg-clay text-white' : 'bg-white text-ink hover:bg-sand-100',
                )}
              >
                ₪ off
              </button>
            </div>
            <input
              type="number"
              inputMode="decimal"
              dir="ltr"
              min={0}
              max={discountType === 'percentage' ? 100 : undefined}
              step={discountType === 'percentage' ? 1 : 0.01}
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              placeholder={discountType === 'percentage' ? '0' : '0.00'}
              aria-label={discountType === 'percentage' ? 'Discount percentage' : 'Discount amount in shekels'}
              className={cn(inputCls, 'flex-1')}
            />
          </div>
          <p className="mt-1 text-xs text-ink-muted">
            {discountType === 'percentage'
              ? 'Whole percentage off the base price (0–100). Leave empty for no discount.'
              : 'Fixed ₪ amount off the base price. Leave empty for no discount.'}
          </p>
          {showDiscountPreview && (
            <p className="mt-1.5 text-xs font-medium text-emerald-700">
              Customers pay {formatPrice(previewFinal, 'en')}{' '}
              <span className="text-ink-muted">(save {formatPrice(previewBase - previewFinal, 'en')})</span>
            </p>
          )}
        </div>

        <TextField label="SKU" dir="ltr" value={sku} onChange={setSku} placeholder="LV-OAK-001" hint="Optional. Must be unique across products." />
      </Section>

      <Section title="Fulfilment" description="Lead times shown to the customer. Optional.">
        <NumberField label="Delivery (days)" min={0} step={1} value={deliveryDays} onChange={setDeliveryDays} placeholder="—" />
        <div className="grid grid-cols-2 gap-3">
          <NumberField label="Production min (days)" min={0} step={1} value={prodMin} onChange={setProdMin} placeholder="—" />
          <NumberField label="Production max (days)" min={0} step={1} value={prodMax} onChange={setProdMax} placeholder="—" />
        </div>
      </Section>
    </>
  );

  const organizationTab = (
    <Section
      title="Organization"
      description="Assign this product to categories and collections. A product can belong to many of each — these links are owned here (the source of truth) and power the category & collection pages."
    >
      <RelationMultiSelect
        label="Categories"
        options={categories.map((c) => ({ id: c.id, name: c.name, meta: c.type }))}
        selectedIds={categoryIds}
        onChange={setCategoryIds}
        searchPlaceholder="Search categories…"
        emptyHint="No categories yet — create them in the Categories module."
      />
      <RelationMultiSelect
        label="Collections"
        options={collections.map((c) => ({ id: c.id, name: c.name }))}
        selectedIds={collectionIds}
        onChange={setCollectionIds}
        searchPlaceholder="Search collections…"
        emptyHint="No collections yet — create them in the Collections module."
      />
    </Section>
  );

  const imagesTab = (
    <Section title="Media" description="Cover image and gallery. The media registry reconciles on save.">
      <MediaField label="Cover image" value={imagePath} onChange={setImagePath} />
      <MediaGalleryField label="Gallery" value={gallery} onChange={setGallery} />
    </Section>
  );

  const seoTab = (
    <Section title="SEO" description="Per-page search / social metadata. Falls back to the product name when empty.">
      <BilingualInput label="Meta title" value={metaTitle} onChange={setMetaTitle} />
      <BilingualTextarea label="Meta description" value={metaDescription} onChange={setMetaDescription} rows={3} />
      <MediaField label="Social share image (OG)" value={ogImage} onChange={setOgImage} />
      <TextField
        label="Canonical URL"
        dir="ltr"
        value={canonical}
        onChange={setCanonical}
        placeholder="https://livanohome.co.il/product/…"
      />
      <Toggle
        label="Hide from search engines (noindex)"
        description="Adds a noindex directive to this product page."
        checked={noindex}
        onChange={setNoindex}
      />
    </Section>
  );

  const publishingTab = (
    <Section title="Publishing & curation" description="Lifecycle of the rich detail page and home-page placement.">
      <SelectField
        label="Detail page"
        value={detailStatus}
        onChange={(v) => setDetailStatus(v as 'draft' | 'published')}
        options={[
          { value: 'draft', label: 'Draft' },
          { value: 'published', label: 'Published' },
        ]}
        hint="Controls the rich configurator detail page (separate from the main status)."
      />
      <Toggle
        label="Featured on the home page"
        checked={isFeatured}
        onChange={setIsFeatured}
      />
      <Toggle
        label="Best seller badge"
        checked={isBestSeller}
        onChange={setIsBestSeller}
      />
    </Section>
  );

  const configuratorTab = (
    <ProductConfiguratorTab
      enabled={configuratorOn}
      onEnabledChange={setConfiguratorOn}
      value={configuratorCfg}
      onChange={setConfiguratorCfg}
      options={configuratorOptions}
    />
  );

  const informationTab = (
    <ProductInfoEditorTab value={infoTabs} onChange={setInfoTabs} templates={infoTemplates} />
  );

  const soonNotice = (text: string) => (
    <div className="rounded-2xl border border-dashed border-sand-300 bg-white px-5 py-10 text-center text-sm text-ink-muted">
      {text}
    </div>
  );

  const tabs: EditorTab[] = [
    { key: 'general', label: 'General', content: generalTab },
    { key: 'pricing', label: 'Pricing', content: pricingTab },
    {
      key: 'organization',
      label: 'Organization',
      content: organizationTab,
      badge: (categoryIds.length + collectionIds.length) || undefined,
    },
    {
      key: 'images',
      label: 'Images',
      content: imagesTab,
      badge: gallery.length || undefined,
    },
    { key: 'seo', label: 'SEO', content: seoTab },
    { key: 'publishing', label: 'Publishing', content: publishingTab },
    {
      key: 'configurator',
      label: 'Configurator',
      content: configuratorTab,
      badge: configuratorOn ? 'on' : undefined,
    },
    {
      key: 'information',
      label: 'Information',
      content: informationTab,
      badge: infoTabs.length || undefined,
    },
    {
      key: 'translations',
      label: 'Translations',
      soon: true,
      content: soonNotice('A focused translation view is coming. For now, edit Hebrew + English inline on each field.'),
    },
    {
      key: 'history',
      label: 'History',
      soon: true,
      content: soonNotice('Revision history and rollback are deferred (v1 scope: spine now, luxury later).'),
    },
  ];

  const header = (
    <div className="flex items-center gap-3">
      <Link
        href="/admin/catalog/products"
        className="inline-flex items-center gap-1.5 rounded-lg border border-sand-300 px-3 py-2 text-sm text-ink transition-colors hover:bg-sand-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
      >
        <ArrowLeft size={15} /> Products
      </Link>
      <h1 className="truncate text-lg font-semibold text-ink">
        {isEdit ? name.en || name.he || 'Edit product' : 'New product'}
      </h1>
    </div>
  );

  const aside = (
    <PublishControls
      status={status}
      onStatusChange={(s) => setStatus(s as ProductStatus)}
      statuses={['draft', 'published', 'archived']}
      onSave={onSubmit}
      saving={saving}
      saveLabel={isEdit ? 'Save changes' : 'Create product'}
      onDelete={onDelete}
      deleting={deleting}
      canDelete={isEdit}
      deleteLabel="Delete product"
      previewHref={isEdit && slug ? `/product/${slug}` : undefined}
      updatedAt={fmtUpdated(initial?.updatedAt)}
    />
  );

  return <TabbedEntityEditor tabs={tabs} header={header} aside={aside} />;
}
