'use server';

import {
  saveCollection,
  deleteCollection,
  duplicateCollection,
  bulkDeleteCollections,
  type SaveCollectionInput,
} from '@/lib/server/admin/collections';
import { runWrite, revalidateAdmin, type ActionResult } from '@/lib/server/admin/action-helpers';
import { revalidateStorefrontCatalog } from '@/lib/server/admin/revalidate-storefront';

/**
 * Server Actions for the Collections module — capability-gated via runWrite
 * (catalog.manage). The service-role data layer bypasses RLS, so authorization
 * lives HERE.
 */

const LIST = '/admin/catalog/collections';
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export type BulkResult = { ok: true; count: number } | { ok: false; error: string };

export async function saveCollectionAction(input: SaveCollectionInput): Promise<ActionResult> {
  return runWrite('catalog.manage', async (session) => {
    if (!input.slug?.trim()) throw new Error('A slug is required.');
    if (!SLUG_RE.test(input.slug.trim())) {
      throw new Error('Slug must be lowercase letters, numbers and single hyphens.');
    }
    if (!input.title?.he?.trim() && !input.title?.en?.trim()) {
      throw new Error('Collection title is required (Hebrew or English).');
    }
    const { id } = await saveCollection(input, session.id);
    revalidateAdmin(LIST, `${LIST}/${id}`);
    revalidateStorefrontCatalog();
    return { id };
  });
}

export async function deleteCollectionAction(id: string): Promise<ActionResult> {
  return runWrite('catalog.manage', async () => {
    if (!id) throw new Error('Missing collection id.');
    await deleteCollection(id);
    revalidateAdmin(LIST);
    revalidateStorefrontCatalog();
    return { id };
  });
}

export async function duplicateCollectionAction(id: string): Promise<ActionResult> {
  return runWrite('catalog.manage', async (session) => {
    if (!id) throw new Error('Missing collection id.');
    const { id: newId } = await duplicateCollection(id, session.id);
    revalidateAdmin(LIST);
    revalidateStorefrontCatalog();
    return { id: newId };
  });
}

export async function bulkCollectionsAction(action: string, ids: string[]): Promise<BulkResult> {
  const result = await runWrite('catalog.manage', async () => {
    if (!ids?.length) throw new Error('No collections selected.');
    if (action !== 'delete') throw new Error('Unknown bulk action.');
    const count = await bulkDeleteCollections(ids);
    revalidateAdmin(LIST);
    revalidateStorefrontCatalog();
    return { count };
  });
  return result.ok ? { ok: true, count: result.count } : { ok: false, error: result.error };
}
