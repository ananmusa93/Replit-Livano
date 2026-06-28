'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import type { LocalizedText } from '@/lib/utils';
import { TextField, NumberField, Toggle, BilingualInput, BilingualTextarea } from './form-field';
import { Section } from './section';
import { MediaField } from './media-field';
import { TabbedEntityEditor, type EditorTab } from './tabbed-entity-editor';
import { PublishControls } from './publish-controls';
import {
  saveBlogPostAction,
  deleteBlogPostAction,
} from '@/app/admin/(protected)/website/blog/actions';
import type { AdminBlogPost, BlogStatus, SaveBlogPostInput } from '@/lib/server/admin/blog';

/**
 * Tabbed Blog editor on the shared kit. `body` is a list of bilingual paragraphs
 * (the shape the storefront article renderer consumes), authored like the product
 * highlights list. Brings back the draft/published/archived lifecycle (PublishControls).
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
function parseIntOrNull(s: string): number | null {
  const t = s.trim();
  if (t === '') return null;
  const n = Number.parseInt(t, 10);
  return Number.isFinite(n) ? Math.max(0, n) : null;
}
function fmtUpdated(iso?: string): string | undefined {
  if (!iso) return undefined;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return undefined;
  return d.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });
}

export function BlogEditor({ initial }: { initial?: AdminBlogPost }) {
  const router = useRouter();
  const [saving, startSave] = useTransition();
  const [deleting, startDelete] = useTransition();
  const isEdit = !!initial;

  const [title, setTitle] = useState<LocalizedText>(initial?.title ?? { ...blank });
  const [slug, setSlug] = useState(initial?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(!!initial);
  const [excerpt, setExcerpt] = useState<LocalizedText>(initial?.excerpt ?? { ...blank });
  const [category, setCategory] = useState<LocalizedText>(initial?.category ?? { ...blank });
  const [readMinutes, setReadMinutes] = useState(initial?.readMinutes != null ? String(initial.readMinutes) : '');
  const [body, setBody] = useState<LocalizedText[]>(initial?.body ?? []);

  const [coverPath, setCoverPath] = useState(initial?.coverPath ?? '');
  const [bannerPath, setBannerPath] = useState(initial?.bannerPath ?? '');

  const [status, setStatus] = useState<BlogStatus>(initial?.status ?? 'draft');
  // The <input type="date"> only holds YYYY-MM-DD. Track whether the author actually
  // changed it so an untouched edit re-sends the ORIGINAL full ISO timestamp (instead
  // of truncating the stored time-of-day to midnight).
  const [publishedAt, setPublishedAt] = useState(initial?.publishedAt ? initial.publishedAt.slice(0, 10) : '');
  const [publishedAtTouched, setPublishedAtTouched] = useState(false);

  const [metaTitle, setMetaTitle] = useState<LocalizedText>(toLT(initial?.seo?.metaTitle));
  const [metaDescription, setMetaDescription] = useState<LocalizedText>(toLT(initial?.seo?.metaDescription));
  const [ogImage, setOgImage] = useState(toStr(initial?.seo?.ogImage));
  const [canonical, setCanonical] = useState(toStr(initial?.seo?.canonical));
  const [noindex, setNoindex] = useState(initial?.noindex ?? false);

  const onTitleChange = (v: LocalizedText) => {
    setTitle(v);
    if (!slugTouched) setSlug(slugify(v.en || v.he));
  };

  const addParagraph = () => setBody((b) => [...b, { ...blank }]);
  const setParagraph = (i: number, v: LocalizedText) => setBody((b) => b.map((x, idx) => (idx === i ? v : x)));
  const removeParagraph = (i: number) => setBody((b) => b.filter((_, idx) => idx !== i));

  const buildPayload = (): SaveBlogPostInput => {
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
      excerpt,
      body: body.filter((p) => p.he.trim() || p.en.trim()),
      category,
      readMinutes: parseIntOrNull(readMinutes),
      coverPath,
      bannerPath,
      status,
      // Untouched → keep the stored timestamp exactly (full ISO); touched → the chosen
      // date (or blank, which the data layer treats as "keep current" on an existing post).
      publishedAt: publishedAtTouched ? publishedAt.trim() || null : initial?.publishedAt ?? null,
      seo,
      noindex,
    };
  };

  const onSubmit = () => {
    if (!title.he.trim() && !title.en.trim()) {
      toast.error('Post title is required (Hebrew or English).');
      return;
    }
    const payload = buildPayload();
    if (!payload.slug) {
      toast.error('Please enter a slug — it couldn’t be generated automatically from the title.');
      return;
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(payload.slug)) {
      toast.error('Slug must be lowercase letters, numbers and single hyphens.');
      return;
    }
    startSave(async () => {
      const result = await saveBlogPostAction(payload);
      if (result.ok) {
        toast.success(isEdit ? 'Post saved.' : 'Post created.');
        if (!isEdit) router.push(`/admin/website/blog/${result.id}`);
        else router.refresh();
      } else toast.error(result.error);
    });
  };

  const onDelete = () => {
    if (!initial) return;
    if (!window.confirm('Delete this post? This cannot be undone.')) return;
    startDelete(async () => {
      const result = await deleteBlogPostAction(initial.id);
      if (result.ok) {
        toast.success('Post deleted.');
        router.push('/admin/website/blog');
      } else toast.error(result.error);
    });
  };

  const generalTab = (
    <>
      <Section title="Basics" description="Title, slug, excerpt and category (Hebrew + English).">
        <BilingualInput label="Title" value={title} onChange={onTitleChange} required placeholder="How to choose a sofa" />
        <TextField
          label="Slug"
          required
          dir="ltr"
          value={slug}
          onChange={(v) => {
            setSlug(v);
            setSlugTouched(true);
          }}
          placeholder="how-to-choose-a-sofa"
          hint="Lowercase letters, numbers, hyphens. Used in the post URL (/blog/…)."
        />
        <BilingualTextarea label="Excerpt" value={excerpt} onChange={setExcerpt} rows={2} />
        <div className="grid grid-cols-2 gap-3">
          <BilingualInput label="Category" value={category} onChange={setCategory} placeholder="Guides" />
          <NumberField label="Read time (minutes)" min={0} step={1} value={readMinutes} onChange={setReadMinutes} placeholder="—" />
        </div>
      </Section>
    </>
  );

  const bodyTab = (
    <Section title="Body" description="The article content as a list of paragraphs (bilingual). Add as many as you need.">
      {body.length === 0 && <p className="text-sm text-ink-muted">No paragraphs yet.</p>}
      <div className="space-y-3">
        {body.map((p, i) => (
          <div key={i} className="flex items-start gap-2">
            <div className="flex-1">
              <BilingualTextarea value={p} onChange={(v) => setParagraph(i, v)} rows={3} placeholder="Paragraph text" />
            </div>
            <button
              type="button"
              onClick={() => removeParagraph(i)}
              className="mt-1 rounded-lg border border-sand-300 p-2 text-ink-muted transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
              aria-label="Remove paragraph"
            >
              <Trash2 size={15} />
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={addParagraph}
        className="inline-flex items-center gap-1.5 rounded-lg border border-sand-300 px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-sand-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
      >
        <Plus size={15} /> Add paragraph
      </button>
    </Section>
  );

  const mediaTab = (
    <Section title="Media" description="Cover thumbnail and an optional wide banner for the article header.">
      <MediaField label="Cover image" value={coverPath} onChange={setCoverPath} />
      <MediaField label="Banner image" value={bannerPath} onChange={setBannerPath} />
    </Section>
  );

  const seoTab = (
    <Section title="SEO" description="Per-page search / social metadata. Falls back to the post title when empty.">
      <BilingualInput label="Meta title" value={metaTitle} onChange={setMetaTitle} />
      <BilingualTextarea label="Meta description" value={metaDescription} onChange={setMetaDescription} rows={3} />
      <MediaField label="Social share image (OG)" value={ogImage} onChange={setOgImage} />
      <TextField label="Canonical URL" dir="ltr" value={canonical} onChange={setCanonical} placeholder="https://livanohome.co.il/blog/…" />
      <Toggle label="Hide from search engines (noindex)" description="Adds a noindex directive to this post." checked={noindex} onChange={setNoindex} />
    </Section>
  );

  const publishingTab = (
    <Section title="Publishing" description="Lifecycle and publish date.">
      <TextField
        label="Publish date"
        type="date"
        dir="ltr"
        value={publishedAt}
        onChange={(v) => {
          setPublishedAt(v);
          setPublishedAtTouched(true);
        }}
        hint="Used on the article and for ordering. New posts default to now; leave unchanged to keep the current date."
      />
    </Section>
  );

  const tabs: EditorTab[] = [
    { key: 'general', label: 'General', content: generalTab },
    { key: 'body', label: 'Body', content: bodyTab, badge: body.length || undefined },
    { key: 'media', label: 'Media', content: mediaTab },
    { key: 'seo', label: 'SEO', content: seoTab },
    { key: 'publishing', label: 'Publishing', content: publishingTab },
  ];

  const header = (
    <div className="flex items-center gap-3">
      <Link
        href="/admin/website/blog"
        className="inline-flex items-center gap-1.5 rounded-lg border border-sand-300 px-3 py-2 text-sm text-ink transition-colors hover:bg-sand-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
      >
        <ArrowLeft size={15} /> Blog
      </Link>
      <h1 className="truncate text-lg font-semibold text-ink">
        {isEdit ? title.en || title.he || 'Edit post' : 'New post'}
      </h1>
    </div>
  );

  const aside = (
    <PublishControls
      status={status}
      onStatusChange={(s) => setStatus(s as BlogStatus)}
      statuses={['draft', 'published', 'archived']}
      onSave={onSubmit}
      saving={saving}
      saveLabel={isEdit ? 'Save changes' : 'Create post'}
      onDelete={onDelete}
      deleting={deleting}
      canDelete={isEdit}
      deleteLabel="Delete post"
      previewHref={isEdit && slug ? `/api/preview?redirect=${encodeURIComponent(`/blog/${slug}`)}` : undefined}
      updatedAt={fmtUpdated(initial?.updatedAt)}
    />
  );

  return <TabbedEntityEditor tabs={tabs} header={header} aside={aside} />;
}
