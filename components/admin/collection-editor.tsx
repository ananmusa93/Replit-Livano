'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import { ArrowLeft } from 'lucide-react';
import type { LocalizedText } from '@/lib/utils';
import { TextField, NumberField, Toggle, BilingualInput, BilingualTextarea } from './form-field';
import { Section } from './section';
import { MediaField } from './media-field';
import { TabbedEntityEditor, type EditorTab } from './tabbed-entity-editor';
import { PublishControls } from './publish-controls';
import { RelatedProductsPanel } from './related-products-panel';
import {
  saveCollectionAction,
  deleteCollectionAction,
} from '@/app/admin/(protected)/catalog/collections/actions';
import type { AdminCollection, SaveCollectionInput } from '@/lib/server/admin/collections';
import type { AssignedProduct } from '@/lib/server/admin/products';

/**
 * Tabbed Collection editor on the shared kit. Leaner than Categories
 * (record-only: title/slug/media/SEO/featured — no tree, no product curation).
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

export function CollectionEditor({
  initial,
  relatedProducts,
}: {
  initial?: AdminCollection;
  relatedProducts?: AssignedProduct[];
}) {
  const router = useRouter();
  const [saving, startSave] = useTransition();
  const [deleting, startDelete] = useTransition();
  const isEdit = !!initial;

  const [title, setTitle] = useState<LocalizedText>(initial?.title ?? { ...blank });
  const [slug, setSlug] = useState(initial?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(!!initial);
  const [position, setPosition] = useState(initial?.position != null ? String(initial.position) : '0');
  const [isFeatured, setIsFeatured] = useState(initial?.isFeatured ?? false);

  const [imagePath, setImagePath] = useState(initial?.imagePath ?? '');
  const [bannerPath, setBannerPath] = useState(initial?.bannerPath ?? '');

  const [metaTitle, setMetaTitle] = useState<LocalizedText>(toLT(initial?.seo?.metaTitle));
  const [metaDescription, setMetaDescription] = useState<LocalizedText>(toLT(initial?.seo?.metaDescription));
  const [ogImage, setOgImage] = useState(toStr(initial?.seo?.ogImage));
  const [canonical, setCanonical] = useState(toStr(initial?.seo?.canonical));
  const [noindex, setNoindex] = useState(initial?.noindex ?? false);

  const onTitleChange = (v: LocalizedText) => {
    setTitle(v);
    if (!slugTouched) setSlug(slugify(v.en || v.he));
  };

  const buildPayload = (): SaveCollectionInput => {
    const finalSlug = slug.trim() || slugify(title.en || title.he);
    const seo: Record<string, unknown> = {};
    if (metaTitle.he.trim() || metaTitle.en.trim()) seo.metaTitle = metaTitle;
    if (metaDescription.he.trim() || metaDescription.en.trim()) seo.metaDescription = metaDescription;
    if (ogImage.trim()) seo.ogImage = ogImage.trim();
    if (canonical.trim()) seo.canonical = canonical.trim();

    return {
      id: initial?.id,
      slug: finalSlug,
      title,
      imagePath,
      bannerPath,
      position: parseIntOrZero(position),
      isFeatured,
      seo,
      noindex,
    };
  };

  const onSubmit = () => {
    if (!title.he.trim() && !title.en.trim()) {
      toast.error('Collection title is required (Hebrew or English).');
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
      const result = await saveCollectionAction(payload);
      if (result.ok) {
        toast.success(isEdit ? 'Collection saved.' : 'Collection created.');
        if (!isEdit) router.push(`/admin/catalog/collections/${result.id}`);
        else router.refresh();
      } else toast.error(result.error);
    });
  };

  const onDelete = () => {
    if (!initial) return;
    if (!window.confirm('Delete this collection? This cannot be undone.')) return;
    startDelete(async () => {
      const result = await deleteCollectionAction(initial.id);
      if (result.ok) {
        toast.success('Collection deleted.');
        router.push('/admin/catalog/collections');
      } else toast.error(result.error);
    });
  };

  const generalTab = (
    <Section title="Basics" description="Title, slug and ordering.">
      <BilingualInput label="Title" value={title} onChange={onTitleChange} required placeholder="Bedroom Collection" />
      <TextField
        label="Slug"
        required
        dir="ltr"
        value={slug}
        onChange={(v) => {
          setSlug(v);
          setSlugTouched(true);
        }}
        placeholder="bedroom-collection"
        hint="Lowercase letters, numbers, hyphens."
      />
      <NumberField label="Position" min={0} step={1} value={position} onChange={setPosition} hint="Lower numbers appear first." />
    </Section>
  );

  const mediaTab = (
    <Section title="Media" description="Cover thumbnail and an optional wide banner.">
      <MediaField label="Cover image" value={imagePath} onChange={setImagePath} />
      <MediaField label="Banner image" value={bannerPath} onChange={setBannerPath} />
    </Section>
  );

  const seoTab = (
    <Section title="SEO" description="Per-page search / social metadata. Falls back to the collection title when empty.">
      <BilingualInput label="Meta title" value={metaTitle} onChange={setMetaTitle} />
      <BilingualTextarea label="Meta description" value={metaDescription} onChange={setMetaDescription} rows={3} />
      <MediaField label="Social share image (OG)" value={ogImage} onChange={setOgImage} />
      <TextField label="Canonical URL" dir="ltr" value={canonical} onChange={setCanonical} placeholder="https://livanohome.co.il/…" />
      <Toggle label="Hide from search engines (noindex)" description="Adds a noindex directive to this collection page." checked={noindex} onChange={setNoindex} />
    </Section>
  );

  const displayTab = (
    <Section title="Display" description="Home-page placement.">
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
        href="/admin/catalog/collections"
        className="inline-flex items-center gap-1.5 rounded-lg border border-sand-300 px-3 py-2 text-sm text-ink transition-colors hover:bg-sand-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
      >
        <ArrowLeft size={15} /> Collections
      </Link>
      <h1 className="truncate text-lg font-semibold text-ink">
        {isEdit ? title.en || title.he || 'Edit collection' : 'New collection'}
      </h1>
    </div>
  );

  const aside = (
    <PublishControls
      title="Save"
      onSave={onSubmit}
      saving={saving}
      saveLabel={isEdit ? 'Save changes' : 'Create collection'}
      onDelete={onDelete}
      deleting={deleting}
      canDelete={isEdit}
      deleteLabel="Delete collection"
      updatedAt={fmtUpdated(initial?.updatedAt)}
    />
  );

  return <TabbedEntityEditor tabs={tabs} header={header} aside={aside} />;
}
