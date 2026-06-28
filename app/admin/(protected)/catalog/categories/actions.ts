'use server';

import {
  saveCategory,
  deleteCategory,
  duplicateCategory,
  bulkSetCategoryVisibility,
  bulkDeleteCategories,
  type SaveCategoryInput,
} from '@/lib/server/admin/categories';
import { runWrite, revalidateAdmin, type ActionResult } from '@/lib/server/admin/action-helpers';
import { revalidateStorefrontCatalog } from '@/lib/server/admin/revalidate-storefront';

/**
 * Server Actions for the Categories module — capability-gated via the shared
 * runWrite envelope (catalog.manage). The service-role data layer bypasses RLS,
 * so authorization lives HERE.
 */

const LIST = '/admin/catalog/categories';
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export type BulkResult = { ok: true; count: number } | { ok: false; error: string };

export async function saveCategoryAction(input: SaveCategoryInput): Promise<ActionResult> {
  return runWrite('catalog.manage', async (session) => {
    if (!input.slug?.trim()) throw new Error('A slug is required.');
    if (!SLUG_RE.test(input.slug.trim())) {
      throw new Error('Slug must be lowercase letters, numbers and single hyphens.');
    }
    if (!input.name?.he?.trim() && !input.name?.en?.trim()) {
      throw new Error('Category name is required (Hebrew or English).');
    }
    // Trust boundary: the picker hides self/descendants, but a crafted input could
    // still self-parent. Block the direct case (deeper cycles are prevented by the
    // descendant-aware picker; a DB recursive guard is a future migration).
    if (input.id && input.parentId && input.parentId === input.id) {
      throw new Error('A category cannot be its own parent.');
    }
    const { id } = await saveCategory(input, session.id);
    revalidateAdmin(LIST, `${LIST}/${id}`);
    revalidateStorefrontCatalog();
    return { id };
  });
}

export async function deleteCategoryAction(id: string): Promise<ActionResult> {
  return runWrite('catalog.manage', async () => {
    if (!id) throw new Error('Missing category id.');
    await deleteCategory(id);
    revalidateAdmin(LIST);
    revalidateStorefrontCatalog();
    return { id };
  });
}

export async function duplicateCategoryAction(id: string): Promise<ActionResult> {
  return runWrite('catalog.manage', async (session) => {
    if (!id) throw new Error('Missing category id.');
    const { id: newId } = await duplicateCategory(id, session.id);
    revalidateAdmin(LIST);
    revalidateStorefrontCatalog();
    return { id: newId };
  });
}

export async function bulkCategoriesAction(action: string, ids: string[]): Promise<BulkResult> {
  const result = await runWrite('catalog.manage', async (session) => {
    if (!ids?.length) throw new Error('No categories selected.');
    let count: number;
    if (action === 'show') count = await bulkSetCategoryVisibility(ids, true, session.id);
    else if (action === 'hide') count = await bulkSetCategoryVisibility(ids, false, session.id);
    else if (action === 'delete') count = await bulkDeleteCategories(ids);
    else throw new Error('Unknown bulk action.');
    revalidateAdmin(LIST);
    revalidateStorefrontCatalog();
    return { count };
  });
  return result.ok ? { ok: true, count: result.count } : { ok: false, error: result.error };
}
