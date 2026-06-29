import 'server-only';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import type { LocalizedText } from '@/lib/utils';

/**
 * Translations coverage (admin analytics, read-only). Scans the bilingual KEY
 * field of each translatable content type and reports he/en completeness + the
 * specific incomplete items (with a link to their editor). Helps the team find
 * untranslated content. No new tables — derived from the existing content.
 *
 * v1 covers the catalog + blog (clear /[id] editors). Heterogeneous Pages/Landing
 * (registry/slug-edited) are a future addition.
 */

export type CoverageItem = {
  id: string;
  label: string;
  missingHe: boolean;
  missingEn: boolean;
  editHref: string;
};

export type TypeCoverage = {
  key: string;
  label: string;
  total: number;
  complete: number;
  missingHe: number;
  missingEn: number;
  /** Only the incomplete items (missing he and/or en). */
  items: CoverageItem[];
};

function blank(v: unknown): { he: boolean; en: boolean; label: string } {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<LocalizedText>;
  const he = typeof o.he === 'string' ? o.he.trim() : '';
  const en = typeof o.en === 'string' ? o.en.trim() : '';
  return { he: !he, en: !en, label: en || he || '(untitled)' };
}

const TYPES: { key: string; label: string; table: string; field: string; editBase: string }[] = [
  { key: 'products', label: 'Products', table: 'products', field: 'name', editBase: '/admin/catalog/products' },
  { key: 'categories', label: 'Categories', table: 'categories', field: 'name', editBase: '/admin/catalog/categories' },
  { key: 'collections', label: 'Collections', table: 'collections', field: 'title', editBase: '/admin/catalog/collections' },
  { key: 'blog', label: 'Blog posts', table: 'blog_posts', field: 'title', editBase: '/admin/website/blog' },
];

async function coverageFor(
  admin: ReturnType<typeof getSupabaseAdmin>,
  def: (typeof TYPES)[number],
): Promise<TypeCoverage> {
  const { data, error } = await admin.from(def.table).select(`id, ${def.field}`);
  if (error || !data) {
    return { key: def.key, label: def.label, total: 0, complete: 0, missingHe: 0, missingEn: 0, items: [] };
  }

  let missingHe = 0;
  let missingEn = 0;
  const items: CoverageItem[] = [];

  for (const r of data as Record<string, any>[]) {
    const { he, en, label } = blank(r[def.field]);
    if (he) missingHe += 1;
    if (en) missingEn += 1;
    if (he || en) {
      items.push({ id: r.id as string, label, missingHe: he, missingEn: en, editHref: `${def.editBase}/${r.id}` });
    }
  }

  return {
    key: def.key,
    label: def.label,
    total: data.length,
    complete: data.length - items.length,
    missingHe,
    missingEn,
    items,
  };
}

export async function getTranslationCoverage(): Promise<TypeCoverage[]> {
  const admin = getSupabaseAdmin();
  return Promise.all(TYPES.map((def) => coverageFor(admin, def)));
}
