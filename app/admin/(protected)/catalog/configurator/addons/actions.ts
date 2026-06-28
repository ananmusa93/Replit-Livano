'use server';

import {
  saveAddon,
  deleteAddon,
  duplicateAddon,
  bulkDeleteAddons,
  type SaveAddonInput,
} from '@/lib/server/admin/addons';
import { runWrite, revalidateAdmin, type ActionResult } from '@/lib/server/admin/action-helpers';
import { revalidateStorefrontCatalog } from '@/lib/server/admin/revalidate-storefront';

/**
 * Server Actions for the Add-ons library (Configurator Layer 1) —
 * capability-gated via runWrite (catalog.manage).
 */

const LIST = '/admin/catalog/configurator/addons';
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export type BulkResult = { ok: true; count: number } | { ok: false; error: string };

export async function saveAddonAction(input: SaveAddonInput): Promise<ActionResult> {
  return runWrite('catalog.manage', async (session) => {
    if (!input.slug?.trim()) throw new Error('A slug is required.');
    if (!SLUG_RE.test(input.slug.trim())) {
      throw new Error('Slug must be lowercase letters, numbers and single hyphens.');
    }
    if (!input.name?.he?.trim() && !input.name?.en?.trim()) {
      throw new Error('Add-on name is required (Hebrew or English).');
    }
    const { id } = await saveAddon(input, session.id);
    revalidateAdmin(LIST, `${LIST}/${id}`);
    revalidateStorefrontCatalog();
    return { id };
  });
}

export async function deleteAddonAction(id: string): Promise<ActionResult> {
  return runWrite('catalog.manage', async () => {
    if (!id) throw new Error('Missing add-on id.');
    await deleteAddon(id);
    revalidateAdmin(LIST);
    revalidateStorefrontCatalog();
    return { id };
  });
}

export async function duplicateAddonAction(id: string): Promise<ActionResult> {
  return runWrite('catalog.manage', async (session) => {
    if (!id) throw new Error('Missing add-on id.');
    const { id: newId } = await duplicateAddon(id, session.id);
    revalidateAdmin(LIST);
    revalidateStorefrontCatalog();
    return { id: newId };
  });
}

export async function bulkAddonsAction(action: string, ids: string[]): Promise<BulkResult> {
  const result = await runWrite('catalog.manage', async () => {
    if (!ids?.length) throw new Error('No add-ons selected.');
    if (action !== 'delete') throw new Error('Unknown bulk action.');
    const count = await bulkDeleteAddons(ids);
    revalidateAdmin(LIST);
    revalidateStorefrontCatalog();
    return { count };
  });
  return result.ok ? { ok: true, count: result.count } : { ok: false, error: result.error };
}
