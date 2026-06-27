'use server';

import { revalidatePath } from 'next/cache';
import { savePage, type SavePageInput } from '@/lib/server/admin/pages';
import { getPageDef } from '@/lib/config/admin-pages';
import { runWrite, revalidateAdmin, type ActionResult } from '@/lib/server/admin/action-helpers';

/**
 * Server Action for the Pages module — capability-gated via runWrite (pages.manage).
 * The slug must be a known registry page (system pages are edit-only). The service-role
 * data layer bypasses RLS, so authorization lives HERE.
 */

const LIST = '/admin/website/pages';

function hasText(v?: { he?: string; en?: string }): boolean {
  return !!v && (!!v.he?.trim() || !!v.en?.trim());
}

/** FAQ / blog filter category ids are React keys + filter values on the storefront → must be non-empty + unique. */
function validateCategoryIds(content: Record<string, unknown> | undefined): void {
  const cats = (content?.categories as { id?: string }[] | undefined) ?? [];
  const ids = cats.map((c) => (c?.id ?? '').trim());
  if (ids.some((id) => !id)) throw new Error('Every category needs a non-empty id.');
  if (new Set(ids).size !== ids.length) throw new Error('Category ids must be unique.');
}

export async function savePageAction(input: SavePageInput): Promise<ActionResult> {
  return runWrite('pages.manage', async (session) => {
    const def = getPageDef(input.slug);
    if (!def) throw new Error('Unknown page.');
    if (!hasText(input.title)) throw new Error('Page title is required (Hebrew or English).');
    if (def.introRequired && !hasText(input.intro)) {
      throw new Error('An intro is required for this page (it shows under the title).');
    }
    if (def.contentKind === 'faq' || def.contentKind === 'blogMeta') validateCategoryIds(input.content);

    const { id } = await savePage(input, session.id);

    // Admin views use literal paths; the storefront page lives under the dynamic
    // [locale] segment, so it must be revalidated by ROUTE PATTERN (covers /about
    // and /en/about — both render from /[locale]/about). A literal path would no-op.
    revalidateAdmin(LIST, `${LIST}/${input.slug}`);
    revalidatePath(`/[locale]${def.storefrontHref}`, 'page');

    return { id };
  });
}
