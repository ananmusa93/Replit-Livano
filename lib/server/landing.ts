import { cache } from 'react';
import { draftMode } from 'next/headers';
import { getSupabaseServer } from '@/lib/supabase/server';
import { coerceBlocks } from '@/lib/blocks/registry';
import type { Block } from '@/lib/blocks/types';
import type { LocalizedText } from '@/lib/utils';

/**
 * Storefront reader for LANDING pages (Slice 7 Phase C). A landing page is a `pages`
 * row kind='landing' whose content.blocks the shared BlockRenderer renders — the same
 * engine as the home page. Published-only by default; when Draft Mode is enabled (admin
 * preview link) it also resolves draft/archived rows so the builder's Preview shows
 * unpublished work. Landing routes are dynamic, so reading draftMode() costs nothing.
 */

export interface LandingPageView {
  slug: string;
  title: LocalizedText;
  blocks: Block[];
  seo: Record<string, unknown>;
  noindex: boolean;
}

/** Published, indexable (non-noindex) landing slugs — for the sitemap. */
export async function getLandingSlugs(): Promise<string[]> {
  const supabase = getSupabaseServer();
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from('pages')
      .select('slug, noindex')
      .eq('kind', 'landing')
      .eq('status', 'published');
    if (error || !data) return [];
    return data.filter((r) => !r.noindex).map((r) => r.slug as string);
  } catch {
    return [];
  }
}

export const getLandingPage = cache(async (slug: string): Promise<LandingPageView | null> => {
  const supabase = getSupabaseServer();
  if (!supabase) return null;

  let preview = false;
  try {
    preview = draftMode().isEnabled;
  } catch {
    preview = false;
  }

  try {
    let query = supabase
      .from('pages')
      .select('slug, title, content, seo, noindex, status')
      .eq('kind', 'landing')
      .eq('slug', slug);
    if (!preview) query = query.eq('status', 'published');
    const { data, error } = await query.maybeSingle();
    if (error || !data) return null;
    const content = (data.content ?? {}) as Record<string, unknown>;
    return {
      slug: data.slug as string,
      title: (data.title ?? { he: '', en: '' }) as LocalizedText,
      blocks: coerceBlocks(content.blocks),
      seo: (data.seo ?? {}) as Record<string, unknown>,
      noindex: !!data.noindex,
    };
  } catch (err) {
    console.error(`[landing] read threw for "${slug}":`, err);
    return null;
  }
});
