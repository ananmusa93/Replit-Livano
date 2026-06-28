'use server';

import {
  saveSizeEngine,
  deleteSizeEngine,
  duplicateSizeEngine,
  bulkDeleteSizeEngines,
  type SaveSizeEngineInput,
} from '@/lib/server/admin/size-engines';
import { runWrite, revalidateAdmin, type ActionResult } from '@/lib/server/admin/action-helpers';
import { revalidateStorefrontCatalog } from '@/lib/server/admin/revalidate-storefront';

/**
 * Server Actions for the Size Engines library (Configurator Layer 1) —
 * capability-gated via runWrite (catalog.manage).
 */

const LIST = '/admin/catalog/configurator/sizes';
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export type BulkResult = { ok: true; count: number } | { ok: false; error: string };

export async function saveSizeEngineAction(input: SaveSizeEngineInput): Promise<ActionResult> {
  return runWrite('catalog.manage', async (session) => {
    if (!input.slug?.trim()) throw new Error('A slug is required.');
    if (!SLUG_RE.test(input.slug.trim())) {
      throw new Error('Slug must be lowercase letters, numbers and single hyphens.');
    }
    if (!input.name?.he?.trim() && !input.name?.en?.trim()) {
      throw new Error('Size engine name is required (Hebrew or English).');
    }
    const { id } = await saveSizeEngine(input, session.id);
    revalidateAdmin(LIST, `${LIST}/${id}`);
    revalidateStorefrontCatalog();
    return { id };
  });
}

export async function deleteSizeEngineAction(id: string): Promise<ActionResult> {
  return runWrite('catalog.manage', async () => {
    if (!id) throw new Error('Missing size engine id.');
    await deleteSizeEngine(id);
    revalidateAdmin(LIST);
    revalidateStorefrontCatalog();
    return { id };
  });
}

export async function duplicateSizeEngineAction(id: string): Promise<ActionResult> {
  return runWrite('catalog.manage', async (session) => {
    if (!id) throw new Error('Missing size engine id.');
    const { id: newId } = await duplicateSizeEngine(id, session.id);
    revalidateAdmin(LIST);
    revalidateStorefrontCatalog();
    return { id: newId };
  });
}

export async function bulkSizeEnginesAction(action: string, ids: string[]): Promise<BulkResult> {
  const result = await runWrite('catalog.manage', async () => {
    if (!ids?.length) throw new Error('No size engines selected.');
    if (action !== 'delete') throw new Error('Unknown bulk action.');
    const count = await bulkDeleteSizeEngines(ids);
    revalidateAdmin(LIST);
    revalidateStorefrontCatalog();
    return { count };
  });
  return result.ok ? { ok: true, count: result.count } : { ok: false, error: result.error };
}
