'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Loader2, Plus, Trash2, ChevronDown, Save, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import type { LocalizedText } from '@/lib/utils';
import { BilingualInput, BilingualTextarea } from './bilingual-input';
import { MediaField, MediaGalleryField } from './media-field';
import { saveProductAction, deleteProductAction } from '@/app/admin/(protected)/catalog/products/actions';
import type { ProductEditData, CategoryOption, SaveProductInput } from '@/lib/server/admin/products';

// ── helpers ─────────────────────────────────────────────────────────────────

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

const labelCls = 'mb-1.5 block text-sm font-medium text-ink';
const inputCls =
  'w-full rounded-lg border border-sand-300 bg-white px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-clay focus:outline-none focus:ring-1 focus:ring-clay';

function Section({
  title,
  description,
  children,
  defaultOpen = true,
  collapsible = false,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
  collapsible?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const headerInner = (
    <>
      <div>
        <h2 className="text-base font-semibold text-ink">{title}</h2>
        {description && <p className="mt-0.5 text-xs text-ink-muted">{description}</p>}
      </div>
      {collapsible && (
        <ChevronDown size={18} className={cn('shrink-0 text-ink-muted transition-transform', open && 'rotate-180')} />
      )}
    </>
  );
  return (
    <section className="rounded-2xl border border-sand-200 bg-white">
      {collapsible ? (
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="flex w-full cursor-pointer items-center justify-between gap-3 px-5 py-4 text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-clay"
        >
          {headerInner}
        </button>
      ) : (
        <div className="flex w-full items-center justify-between gap-3 px-5 py-4 text-start">{headerInner}</div>
      )}
      {open && <div className="space-y-5 border-t border-sand-100 px-5 py-5">{children}</div>}
    </section>
  );
}

// ── form ─────────────────────────────────────────────────────────────────────

export function ProductForm({
  initial,
  categories,
}: {
  initial?: ProductEditData;
  categories: CategoryOption[];
}) {
  const router = useRouter();
  const [saving, startSave] = useTransition();
  const [deleting, startDelete] = useTransition();

  // Core
  const [name, setName] = useState<LocalizedText>(initial?.name ?? { ...blank });
  const [slug, setSlug] = useState(initial?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(!!initial);
  const [subtitle, setSubtitle] = useState<LocalizedText>(initial?.subtitle ?? { ...blank });
  const [description, setDescription] = useState<LocalizedText>(initial?.description ?? { ...blank });
  const [sku, setSku] = useState(initial?.sku ?? '');

  // Pricing
  const [basePrice, setBasePrice] = useState(initial ? String(initial.basePrice) : '');
  const [discountPct, setDiscountPct] = useState(initial?.discountPct != null ? String(initial.discountPct) : '');

  // Status / curation
  const [status, setStatus] = useState<'draft' | 'published'>(initial?.status ?? 'draft');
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

  // Categories
  const [categoryIds, setCategoryIds] = useState<string[]>(initial?.categoryIds ?? []);

  // SEO
  const [metaTitle, setMetaTitle] = useState<LocalizedText>(toLT(initial?.seo?.metaTitle));
  const [metaDescription, setMetaDescription] = useState<LocalizedText>(toLT(initial?.seo?.metaDescription));
  const [ogImage, setOgImage] = useState(toStr(initial?.seo?.ogImage));
  const [canonical, setCanonical] = useState(toStr(initial?.seo?.canonical));
  const [noindex, setNoindex] = useState(initial?.noindex ?? false);

  const isEdit = !!initial;

  // Keep slug auto-synced from English name until the author edits it manually.
  const onNameChange = (v: LocalizedText) => {
    setName(v);
    if (!slugTouched) setSlug(slugify(v.en || v.he));
  };

  const toggleCategory = (id: string) =>
    setCategoryIds((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]));

  const addHighlight = () => setHighlights((h) => [...h, { ...blank }]);
  const setHighlight = (i: number, v: LocalizedText) =>
    setHighlights((h) => h.map((x, idx) => (idx === i ? v : x)));
  const removeHighlight = (i: number) => setHighlights((h) => h.filter((_, idx) => idx !== i));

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
      discountPct: parseNum(discountPct),
      status,
      detailStatus,
      isBestSeller,
      isFeatured,
      deliveryDays: parseNum(deliveryDays),
      productionDaysMin: parseNum(prodMin),
      productionDaysMax: parseNum(prodMax),
      highlights: highlights.filter((h) => h.he.trim() || h.en.trim()),
      imagePath,
      gallery,
      categoryIds,
      seo,
      noindex,
    };
  };

  const onSubmit = () => {
    // Client-side guardrails (server re-validates).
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
    if (!confirm('Delete this product? This removes its gallery and category links. This cannot be undone.')) return;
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

  return (
    <div className="space-y-5">
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/catalog/products"
            className="inline-flex items-center gap-1.5 rounded-lg border border-sand-300 px-3 py-2 text-sm text-ink transition-colors hover:bg-sand-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
          >
            <ArrowLeft size={15} /> Products
          </Link>
          <h1 className="text-lg font-semibold text-ink">
            {isEdit ? name.en || name.he || 'Edit product' : 'New product'}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          {isEdit && (
            <button
              type="button"
              onClick={onDelete}
              disabled={deleting || saving}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
            >
              {deleting ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />} Delete
            </button>
          )}
          <button
            type="button"
            onClick={onSubmit}
            disabled={saving || deleting}
            className="inline-flex items-center gap-1.5 rounded-lg bg-clay px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-clay-dark disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
          >
            {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
            {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create product'}
          </button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Main column */}
        <div className="space-y-5 lg:col-span-2">
          <Section title="Basics" description="Name, slug and descriptions (Hebrew + English).">
            <BilingualInput label="Name" value={name} onChange={onNameChange} required placeholder="Oak Bed Frame" />
            <div>
              <label className={labelCls} htmlFor="slug">
                Slug<span className="ms-0.5 text-red-500">*</span>
              </label>
              <input
                id="slug"
                dir="ltr"
                className={inputCls}
                value={slug}
                onChange={(e) => {
                  setSlug(e.target.value);
                  setSlugTouched(true);
                }}
                placeholder="oak-bed-frame"
              />
              <p className="mt-1 text-xs text-ink-muted">Lowercase letters, numbers, hyphens. Used in the product URL.</p>
            </div>
            <BilingualInput label="Subtitle" value={subtitle} onChange={setSubtitle} placeholder="Short tagline" />
            <BilingualTextarea label="Description" value={description} onChange={setDescription} rows={5} />
          </Section>

          <Section title="Media" description="Cover image and gallery. Selecting an image saves its storage path and updates the media registry on save.">
            <MediaField label="Cover image" value={imagePath} onChange={setImagePath} />
            <MediaGalleryField label="Gallery" value={gallery} onChange={setGallery} />
          </Section>

          <Section
            title="Highlights"
            description="Short selling points shown on the product page (bilingual). Optional."
          >
            {highlights.length === 0 && (
              <p className="text-sm text-ink-muted">No highlights yet.</p>
            )}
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

          <Section
            title="SEO"
            description="Per-page search/social metadata. Falls back to the product name when empty."
            collapsible
            defaultOpen={false}
          >
            <BilingualInput label="Meta title" value={metaTitle} onChange={setMetaTitle} />
            <BilingualTextarea label="Meta description" value={metaDescription} onChange={setMetaDescription} rows={3} />
            <MediaField label="Social share image (OG)" value={ogImage} onChange={setOgImage} />
            <div>
              <label className={labelCls} htmlFor="canonical">Canonical URL</label>
              <input
                id="canonical"
                dir="ltr"
                className={inputCls}
                value={canonical}
                onChange={(e) => setCanonical(e.target.value)}
                placeholder="https://livanohome.co.il/product/…"
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-ink">
              <input
                type="checkbox"
                checked={noindex}
                onChange={(e) => setNoindex(e.target.checked)}
                className="h-4 w-4 rounded border-sand-300 text-clay focus:ring-clay"
              />
              Hide from search engines (noindex)
            </label>
          </Section>
        </div>

        {/* Sidebar column */}
        <div className="space-y-5">
          <Section title="Visibility">
            <div>
              <label className={labelCls} htmlFor="status">Status</label>
              <select
                id="status"
                className={inputCls}
                value={status}
                onChange={(e) => setStatus(e.target.value as 'draft' | 'published')}
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
              <p className="mt-1 text-xs text-ink-muted">Drafts are hidden from the storefront.</p>
            </div>
            <div>
              <label className={labelCls} htmlFor="detailStatus">Detail page</label>
              <select
                id="detailStatus"
                className={inputCls}
                value={detailStatus}
                onChange={(e) => setDetailStatus(e.target.value as 'draft' | 'published')}
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
              <p className="mt-1 text-xs text-ink-muted">Controls the rich configurator detail page.</p>
            </div>
            <label className="flex items-center gap-2 text-sm text-ink">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="h-4 w-4 rounded border-sand-300 text-clay focus:ring-clay"
              />
              Featured on the home page
            </label>
            <label className="flex items-center gap-2 text-sm text-ink">
              <input
                type="checkbox"
                checked={isBestSeller}
                onChange={(e) => setIsBestSeller(e.target.checked)}
                className="h-4 w-4 rounded border-sand-300 text-clay focus:ring-clay"
              />
              Best seller badge
            </label>
          </Section>

          <Section title="Pricing">
            <div>
              <label className={labelCls} htmlFor="basePrice">Base price (₪)<span className="ms-0.5 text-red-500">*</span></label>
              <input
                id="basePrice"
                type="number"
                min="0"
                step="0.01"
                dir="ltr"
                className={inputCls}
                value={basePrice}
                onChange={(e) => setBasePrice(e.target.value)}
                placeholder="0.00"
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="discountPct">Discount %</label>
              <input
                id="discountPct"
                type="number"
                min="0"
                max="100"
                dir="ltr"
                className={inputCls}
                value={discountPct}
                onChange={(e) => setDiscountPct(e.target.value)}
                placeholder="—"
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="sku">SKU</label>
              <input
                id="sku"
                dir="ltr"
                className={inputCls}
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="LV-OAK-001"
              />
            </div>
          </Section>

          <Section title="Fulfilment">
            <div>
              <label className={labelCls} htmlFor="deliveryDays">Delivery (days)</label>
              <input
                id="deliveryDays"
                type="number"
                min="0"
                dir="ltr"
                className={inputCls}
                value={deliveryDays}
                onChange={(e) => setDeliveryDays(e.target.value)}
                placeholder="—"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls} htmlFor="prodMin">Production min</label>
                <input
                  id="prodMin"
                  type="number"
                  min="0"
                  dir="ltr"
                  className={inputCls}
                  value={prodMin}
                  onChange={(e) => setProdMin(e.target.value)}
                  placeholder="—"
                />
              </div>
              <div>
                <label className={labelCls} htmlFor="prodMax">Production max</label>
                <input
                  id="prodMax"
                  type="number"
                  min="0"
                  dir="ltr"
                  className={inputCls}
                  value={prodMax}
                  onChange={(e) => setProdMax(e.target.value)}
                  placeholder="—"
                />
              </div>
            </div>
          </Section>

          <Section title="Categories">
            {categories.length === 0 ? (
              <p className="text-sm text-ink-muted">No categories yet.</p>
            ) : (
              <div className="max-h-64 space-y-1.5 overflow-y-auto pe-1">
                {categories.map((c) => (
                  <label
                    key={c.id}
                    className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-ink transition-colors hover:bg-sand-100"
                  >
                    <input
                      type="checkbox"
                      checked={categoryIds.includes(c.id)}
                      onChange={() => toggleCategory(c.id)}
                      className="h-4 w-4 rounded border-sand-300 text-clay focus:ring-clay"
                    />
                    <span className="flex-1">{c.name.en || c.name.he || '(untitled)'}</span>
                    <span className="rounded bg-sand-100 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-ink-muted">
                      {c.type}
                    </span>
                  </label>
                ))}
              </div>
            )}
          </Section>
        </div>
      </div>
    </div>
  );
}
