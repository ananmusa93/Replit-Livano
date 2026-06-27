'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import { ArrowLeft } from 'lucide-react';
import type { LocalizedText } from '@/lib/utils';
import { TextField, NumberField, SelectField, Toggle, BilingualInput, BilingualTextarea } from './form-field';
import { Section } from './section';
import { MediaField } from './media-field';
import { TabbedEntityEditor, type EditorTab } from './tabbed-entity-editor';
import { PublishControls } from './publish-controls';
import { RelatedProductsPanel } from './related-products-panel';
import {
  saveCategoryAction,
  deleteCategoryAction,
} from '@/app/admin/(protected)/catalog/categories/actions';
import type {
  AdminCategory,
  CategoryOption,
  CategoryType,
  SaveCategoryInput,
} from '@/lib/server/admin/categories';
import type { AssignedProduct } from '@/lib/server/admin/products';

/**
 * Tabbed Category editor on the shared kit (TabbedEntityEditor + PublishControls +
 * Section + form-field + media-field). Mirrors the Product editor's structure so
 * every entity editor behaves identically.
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
  return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}
function parseIntOrZero(s: string): number {
  const n = Number.parseInt(s.trim(), 10);
  return Number.isFinite(n) ? n : 0;
}
function fmtUpdated(iso?: string): string | undefined {
  if (!iso) return undefined;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return undefined;
  return d.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });
}

// Inlined (not imported from the server-only data layer) so this client component
// never pulls `server-only` into the browser bundle.
const TYPE_OPTIONS: { value: CategoryType; label: string }[] = [
  { value: 'item', label: 'Item type' },
  { value: 'room', label: 'Room' },
  { value: 'brand', label: 'Brand' },
];

export function CategoryEditor({
  initial,
  parents,
  relatedProducts,
}: {
  initial?: AdminCategory;
  parents: CategoryOption[];
  relatedProducts?: AssignedProduct[];
}) {
  const router = useRouter();
  const [saving, startSave] = useTransition();
  const [deleting, startDelete] = useTransition();
  const isEdit = !!initial;

  const [name, setName] = useState<LocalizedText>(initial?.name ?? { ...blank });
  const [slug, setSlug] = useState(initial?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(!!initial);
  const [type, setType] = useState<CategoryType>(initial?.type ?? 'item');
  const [parentId, setParentId] = useState(initial?.parentId ?? '');
  const [position, setPosition] = useState(initial?.position != null ? String(initial.position) : '0');
  const [isVisible, setIsVisible] = useState(initial?.isVisible ?? true);
  const [isFeatured, setIsFeatured] = useState(initial?.isFeatured ?? false);

  const [imagePath, setImagePath] = useState(initial?.imagePath ?? '');
  const [bannerPath, setBannerPath] = useState(initial?.bannerPath ?? '');

  const [metaTitle, setMetaTitle] = useState<LocalizedText>(toLT(initial?.seo?.metaTitle));
  const [metaDescription, setMetaDescription] = useState<LocalizedText>(toLT(initial?.seo?.metaDescription));
  const [ogImage, setOgImage] = useState(toStr(initial?.seo?.ogImage));
  const [canonical, setCanonical] = useState(toStr(initial?.seo?.canonical));
  const [noindex, setNoindex] = useState(initial?.noindex ?? false);

  const onNameChange = (v: LocalizedText) => {
    setName(v);
    if (!slugTouched) setSlug(slugify(v.en || v.he));
  };

  const buildPayload = (): SaveCategoryInput => {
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
      type,
      parentId: parentId || null,
      imagePath,
      bannerPath,
      position: parseIntOrZero(position),
      isVisible,
      isFeatured,
      seo,
      noindex,
    };
  };

  const onSubmit = () => {
    if (!name.he.trim() && !name.en.trim()) {
      toast.error('Category name is required (Hebrew or English).');
      return;
    }
    const payload = buildPayload();
    if (!payload.slug) {
      toast.error('Please enter a slug — it couldn’t be generated automatically from the name.');
      return;
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(payload.slug)) {
      toast.error('Slug must be lowercase letters, numbers and single hyphens.');
      return;
    }
    startSave(async () => {
      const result = await saveCategoryAction(payload);
      if (result.ok) {
        toast.success(isEdit ? 'Category saved.' : 'Category created.');
        if (!isEdit) router.push(`/admin/catalog/categories/${result.id}`);
        else router.refresh();
      } else toast.error(result.error);
    });
  };

  const onDelete = () => {
    if (!initial) return;
    if (!window.confirm('Delete this category? Products keep existing; only the category and its links are removed.')) return;
    startDelete(async () => {
      const result = await deleteCategoryAction(initial.id);
      if (result.ok) {
        toast.success('Category deleted.');
        router.push('/admin/catalog/categories');
      } else toast.error(result.error);
    });
  };

  const generalTab = (
    <Section title="Basics" description="Name, slug, type and placement in the catalog tree.">
      <BilingualInput label="Name" value={name} onChange={onNameChange} required placeholder="Living Room" />
      <TextField
        label="Slug"
        required
        dir="ltr"
        value={slug}
        onChange={(v) => {
          setSlug(v);
          setSlugTouched(true);
        }}
        placeholder="living-room"
        hint="Lowercase letters, numbers, hyphens. Used in the category URL."
      />
      <div className="grid grid-cols-2 gap-3">
        <SelectField
          label="Type"
          value={type}
          onChange={(v) => setType(v as CategoryType)}
          options={TYPE_OPTIONS}
        />
        <SelectField
          label="Parent category"
          value={parentId}
          onChange={setParentId}
          options={[
            { value: '', label: '— None (top level)' },
            ...parents.map((p) => ({ value: p.id, label: p.name.en || p.name.he || '(untitled)' })),
          ]}
          hint="Optional — nest under another category."
        />
      </div>
      <NumberField label="Position" min={0} step={1} value={position} onChange={setPosition} hint="Lower numbers appear first." />
    </Section>
  );

  const mediaTab = (
    <Section title="Media" description="Cover thumbnail and an optional wide banner for the category page.">
      <MediaField label="Cover image" value={imagePath} onChange={setImagePath} />
      <MediaField label="Banner image" value={bannerPath} onChange={setBannerPath} />
    </Section>
  );

  const seoTab = (
    <Section title="SEO" description="Per-page search / social metadata. Falls back to the category name when empty.">
      <BilingualInput label="Meta title" value={metaTitle} onChange={setMetaTitle} />
      <BilingualTextarea label="Meta description" value={metaDescription} onChange={setMetaDescription} rows={3} />
      <MediaField label="Social share image (OG)" value={ogImage} onChange={setOgImage} />
      <TextField label="Canonical URL" dir="ltr" value={canonical} onChange={setCanonical} placeholder="https://livanohome.co.il/shop/…" />
      <Toggle label="Hide from search engines (noindex)" description="Adds a noindex directive to this category page." checked={noindex} onChange={setNoindex} />
    </Section>
  );

  const displayTab = (
    <Section title="Display" description="Visibility on the storefront and home-page placement.">
      <Toggle label="Visible on the storefront" description="Hidden categories don't appear in navigation or listings." checked={isVisible} onChange={setIsVisible} />
      <Toggle label="Featured on the home page" checked={isFeatured} onChange={setIsFeatured} />
    </Section>
  );

  const tabs: EditorTab[] = [
    { key: 'general', label: 'General', content: generalTab },
    { key: 'media', label: 'Media', content: mediaTab },
    { key: 'seo', label: 'SEO', content: seoTab },
    { key: 'display', label: 'Display', content: displayTab },
    // Read-only management view — the Product editor owns the relationship.
    ...(isEdit
      ? [
          {
            key: 'related',
            label: 'Related Products',
            content: <RelatedProductsPanel products={relatedProducts ?? []} />,
            badge: relatedProducts?.length || undefined,
          },
        ]
      : []),
  ];

  const header = (
    <div className="flex items-center gap-3">
      <Link
        href="/admin/catalog/categories"
        className="inline-flex items-center gap-1.5 rounded-lg border border-sand-300 px-3 py-2 text-sm text-ink transition-colors hover:bg-sand-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
      >
        <ArrowLeft size={15} /> Categories
      </Link>
      <h1 className="truncate text-lg font-semibold text-ink">
        {isEdit ? name.en || name.he || 'Edit category' : 'New category'}
      </h1>
    </div>
  );

  const aside = (
    <PublishControls
      title="Save"
      onSave={onSubmit}
      saving={saving}
      saveLabel={isEdit ? 'Save changes' : 'Create category'}
      onDelete={onDelete}
      deleting={deleting}
      canDelete={isEdit}
      deleteLabel="Delete category"
      previewHref={isEdit && slug ? `/shop/${slug}` : undefined}
      updatedAt={fmtUpdated(initial?.updatedAt)}
    />
  );

  return <TabbedEntityEditor tabs={tabs} header={header} aside={aside} />;
}
