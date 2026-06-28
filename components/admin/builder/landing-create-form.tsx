'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import { ArrowLeft } from 'lucide-react';
import type { LocalizedText } from '@/lib/utils';
import { Section } from '@/components/admin/section';
import { TextField, BilingualInput } from '@/components/admin/form-field';
import { createLandingAction } from '@/app/admin/(protected)/website/builder-actions';

const blank: LocalizedText = { he: '', en: '' };
function slugify(s: string): string {
  return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

export function LandingCreateForm() {
  const router = useRouter();
  const [saving, start] = useTransition();
  const [title, setTitle] = useState<LocalizedText>({ ...blank });
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);

  const onTitle = (v: LocalizedText) => {
    setTitle(v);
    if (!slugTouched) setSlug(slugify(v.en || v.he));
  };

  const onSubmit = () => {
    if (!title.he.trim() && !title.en.trim()) {
      toast.error('A name is required.');
      return;
    }
    const finalSlug = slug.trim() || slugify(title.en || title.he);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(finalSlug)) {
      toast.error('Slug must be lowercase letters, numbers and single hyphens.');
      return;
    }
    start(async () => {
      const r = await createLandingAction({ title, slug: finalSlug });
      if (r.ok) {
        toast.success('Landing page created.');
        router.push(`/admin/website/landing/${r.id}`);
      } else toast.error(r.error);
    });
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center gap-3">
        <Link
          href="/admin/website/landing"
          className="inline-flex items-center gap-1.5 rounded-lg border border-sand-300 px-3 py-2 text-sm text-ink transition-colors hover:bg-sand-100"
        >
          <ArrowLeft size={15} /> Landing pages
        </Link>
        <h1 className="text-lg font-semibold text-ink">New landing page</h1>
      </div>

      <Section title="Page details" description="Name and URL. You'll compose the page with blocks next.">
        <BilingualInput label="Name" value={title} onChange={onTitle} required placeholder="Summer sale" />
        <TextField
          label="Slug"
          required
          dir="ltr"
          value={slug}
          onChange={(v) => {
            setSlug(v);
            setSlugTouched(true);
          }}
          placeholder="summer-sale"
          hint="Lowercase letters, numbers, hyphens. The page will be live at /lp/<slug>."
        />
      </Section>

      <button
        onClick={onSubmit}
        disabled={saving}
        className="inline-flex items-center gap-1.5 rounded-lg bg-clay px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-clay-dark disabled:opacity-50"
      >
        {saving ? 'Creating…' : 'Create and build'}
      </button>
    </div>
  );
}
