'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import { ArrowLeft } from 'lucide-react';
import type { LocalizedText } from '@/lib/utils';
import type { PageDef } from '@/lib/config/admin-pages';
import type { AdminPage, PageStatus, SavePageInput } from '@/lib/server/admin/pages';
import { Section } from './section';
import { MediaField } from './media-field';
import { BilingualInput, BilingualTextarea, Toggle } from './form-field';
import { TabbedEntityEditor, type EditorTab } from './tabbed-entity-editor';
import { PublishControls } from './publish-controls';
import { PageContentEditor } from './page-content/content-editor';
import { savePageAction } from '@/app/admin/(protected)/website/pages/actions';

/**
 * Registry-driven content-page editor. Hero (title/intro/banner) + the per-page
 * Content tab (dispatched by def.contentKind) + SEO, with the shared PublishControls
 * rail. System pages are edit-only (no delete); the slug is fixed.
 *
 * `content` is held as one raw object and handed to the content editor, which returns
 * a merged copy — so un-edited / unknown content keys are preserved on save.
 */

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

function hasText(v: LocalizedText): boolean {
  return !!v.he?.trim() || !!v.en?.trim();
}

export function PageEditor({ def, initial }: { def: PageDef; initial: AdminPage }) {
  const router = useRouter();
  const [saving, startSave] = useTransition();

  const [title, setTitle] = useState<LocalizedText>(initial.title);
  const [intro, setIntro] = useState<LocalizedText>(initial.intro);
  const [bannerPath, setBannerPath] = useState(initial.bannerPath);
  const [content, setContent] = useState<Record<string, unknown>>(initial.content);

  const [metaTitle, setMetaTitle] = useState<LocalizedText>(initial.seo.metaTitle);
  const [metaDescription, setMetaDescription] = useState<LocalizedText>(initial.seo.metaDescription);
  const [ogImage, setOgImage] = useState(initial.seo.ogImage);
  const [noindex, setNoindex] = useState(initial.noindex);
  const [status, setStatus] = useState<PageStatus>(initial.status);

  const buildPayload = (): SavePageInput => ({
    slug: def.slug,
    title,
    intro,
    bannerPath,
    content,
    seo: { metaTitle, metaDescription, ogImage: ogImage.trim() || undefined },
    noindex,
    status,
  });

  const onSubmit = () => {
    if (!hasText(title)) {
      toast.error('Hero title is required (Hebrew or English).');
      return;
    }
    if (def.introRequired && !hasText(intro)) {
      toast.error('An intro is required for this page (it shows under the title).');
      return;
    }
    startSave(async () => {
      const result = await savePageAction(buildPayload());
      if (result.ok) {
        toast.success('Page saved.');
        router.refresh();
      } else toast.error(result.error);
    });
  };

  const heroTab = (
    <Section title="Hero" description="The page title (H1) and intro shown at the top.">
      <BilingualInput label="Title" value={title} onChange={setTitle} required />
      <BilingualTextarea
        label="Intro"
        value={intro}
        onChange={setIntro}
        rows={2}
        required={def.introRequired}
      />
      {def.hasBanner && <MediaField label="Banner image" value={bannerPath} onChange={setBannerPath} />}
    </Section>
  );

  const contentTab = <PageContentEditor kind={def.contentKind} content={content} onChange={setContent} />;

  const seoTab = (
    <Section title="SEO" description="Search / social metadata. Falls back to the hero title when empty.">
      <BilingualInput label="Meta title" value={metaTitle} onChange={setMetaTitle} />
      <BilingualTextarea label="Meta description" value={metaDescription} onChange={setMetaDescription} rows={3} />
      <MediaField label="Social share image (OG)" value={ogImage} onChange={setOgImage} />
      <Toggle
        label="Hide from search engines (noindex)"
        description="Adds a noindex directive and drops the page from the sitemap."
        checked={noindex}
        onChange={setNoindex}
      />
    </Section>
  );

  const tabs: EditorTab[] = [
    { key: 'hero', label: 'Hero', content: heroTab },
    { key: 'content', label: 'Content', content: contentTab },
    { key: 'seo', label: 'SEO', content: seoTab },
  ];

  const header = (
    <div className="flex items-center gap-3">
      <Link
        href="/admin/website/pages"
        className="inline-flex items-center gap-1.5 rounded-lg border border-sand-300 px-3 py-2 text-sm text-ink transition-colors hover:bg-sand-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
      >
        <ArrowLeft size={15} /> Pages
      </Link>
      <div>
        <h1 className="text-lg font-semibold text-ink">{def.label}</h1>
        <p className="text-xs text-ink-muted">/{def.slug}</p>
      </div>
    </div>
  );

  const aside = (
    <PublishControls
      status={status}
      onStatusChange={(s) => setStatus(s as PageStatus)}
      statuses={['draft', 'published', 'archived']}
      onSave={onSubmit}
      saving={saving}
      saveLabel="Save changes"
      canDelete={false}
      previewHref={`/api/preview?redirect=${encodeURIComponent(def.storefrontHref)}`}
      updatedAt={fmtUpdated(initial.updatedAt)}
    />
  );

  return <TabbedEntityEditor tabs={tabs} header={header} aside={aside} />;
}
