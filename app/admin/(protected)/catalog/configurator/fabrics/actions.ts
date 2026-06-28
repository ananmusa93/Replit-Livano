'use server';

import {
  saveFabricCatalog,
  deleteFabricCatalog,
  duplicateFabricCatalog,
  bulkDeleteFabricCatalogs,
  type SaveFabricCatalogInput,
} from '@/lib/server/admin/fabric-catalogs';
import { runWrite, revalidateAdmin, type ActionResult } from '@/lib/server/admin/action-helpers';
import { revalidateStorefrontCatalog } from '@/lib/server/admin/revalidate-storefront';

/**
 * Server Actions for the Fabric Catalogs library (Configurator Layer 1) —
 * capability-gated via runWrite (catalog.manage). The service-role data layer
 * bypasses RLS, so authorization lives HERE.
 */

const LIST = '/admin/catalog/configurator/fabrics';
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export type BulkResult = { ok: true; count: number } | { ok: false; error: string };

export async function saveFabricCatalogAction(input: SaveFabricCatalogInput): Promise<ActionResult> {
  return runWrite('catalog.manage', async (session) => {
    if (!input.slug?.trim()) throw new Error('A slug is required.');
    if (!SLUG_RE.test(input.slug.trim())) {
      throw new Error('Slug must be lowercase letters, numbers and single hyphens.');
    }
    if (!input.name?.he?.trim() && !input.name?.en?.trim()) {
      throw new Error('Catalog name is required (Hebrew or English).');
    }
    const { id } = await saveFabricCatalog(input, session.id);
    revalidateAdmin(LIST, `${LIST}/${id}`);
    revalidateStorefrontCatalog();
    return { id };
  });
}

export async function deleteFabricCatalogAction(id: string): Promise<ActionResult> {
  return runWrite('catalog.manage', async () => {
    if (!id) throw new Error('Missing catalog id.');
    await deleteFabricCatalog(id);
    revalidateAdmin(LIST);
    revalidateStorefrontCatalog();
    return { id };
  });
}

export async function duplicateFabricCatalogAction(id: string): Promise<ActionResult> {
  return runWrite('catalog.manage', async (session) => {
    if (!id) throw new Error('Missing catalog id.');
    const { id: newId } = await duplicateFabricCatalog(id, session.id);
    revalidateAdmin(LIST);
    revalidateStorefrontCatalog();
    return { id: newId };
  });
}

export async function bulkFabricCatalogsAction(action: string, ids: string[]): Promise<BulkResult> {
  const result = await runWrite('catalog.manage', async () => {
    if (!ids?.length) throw new Error('No catalogs selected.');
    if (action !== 'delete') throw new Error('Unknown bulk action.');
    const count = await bulkDeleteFabricCatalogs(ids);
    revalidateAdmin(LIST);
    revalidateStorefrontCatalog();
    return { count };
  });
  return result.ok ? { ok: true, count: result.count } : { ok: false, error: result.error };
}
