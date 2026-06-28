'use server';

import { revalidatePath } from 'next/cache';
import {
  saveProduct,
  deleteProduct,
  duplicateProduct,
  bulkSetProductStatus,
  bulkSetProductFeatured,
  bulkDeleteProducts,
  type SaveProductInput,
  type ProductStatus,
} from '@/lib/server/admin/products';
import { ensureCapability } from '@/lib/server/admin/action-helpers';
import { revalidateStorefrontCatalog } from '@/lib/server/admin/revalidate-storefront';

/**
 * Server Actions for the Products module. These are the WRITE entry points —
 * they enforce the `catalog.manage` capability via the shared `ensureCapability`
 * helper (the service-role data layer bypasses RLS, so authorization lives HERE)
 * and reconcile the App Router cache on success.
 */

export type ActionResult = { ok: true; id: string } | { ok: false; error: string };
export type BulkResult = { ok: true; count: number } | { ok: false; error: string };

export async function saveProductAction(input: SaveProductInput): Promise<ActionResult> {
  const guard = await ensureCapability('catalog.manage');
  if (!guard.ok) return guard;

  // Server-side validation (the form mirrors this, but never trust the client).
  if (!input.slug?.trim()) return { ok: false, error: 'A slug is required.' };
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(input.slug.trim())) {
    return { ok: false, error: 'Slug must be lowercase letters, numbers and single hyphens.' };
  }
  if (!input.name?.he?.trim() && !input.name?.en?.trim()) {
    return { ok: false, error: 'Product name is required (Hebrew or English).' };
  }
  if (!Number.isFinite(input.basePrice) || input.basePrice < 0) {
    return { ok: false, error: 'Base price must be a number of 0 or more.' };
  }
  if (input.discountType !== 'percentage' && input.discountType !== 'fixed') {
    return { ok: false, error: 'Invalid discount type.' };
  }
  if (input.discountValue != null) {
    if (!Number.isFinite(input.discountValue) || input.discountValue < 0) {
      return { ok: false, error: 'Discount value must be 0 or more.' };
    }
    if (
      input.discountType === 'percentage' &&
      (!Number.isInteger(input.discountValue) || input.discountValue > 100)
    ) {
      return { ok: false, error: 'A percentage discount must be a whole number between 0 and 100.' };
    }
  }

  try {
    const { id } = await saveProduct(input, guard.session.id);
    revalidatePath('/admin/catalog/products');
    revalidatePath(`/admin/catalog/products/${id}`);
    revalidateStorefrontCatalog();
    return { ok: true, id };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Could not save the product.' };
  }
}

export async function deleteProductAction(id: string): Promise<ActionResult> {
  const guard = await ensureCapability('catalog.manage');
  if (!guard.ok) return guard;
  if (!id) return { ok: false, error: 'Missing product id.' };

  try {
    await deleteProduct(id);
    revalidatePath('/admin/catalog/products');
    revalidateStorefrontCatalog();
    return { ok: true, id };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Could not delete the product.' };
  }
}

export async function duplicateProductAction(id: string): Promise<ActionResult> {
  const guard = await ensureCapability('catalog.manage');
  if (!guard.ok) return guard;
  if (!id) return { ok: false, error: 'Missing product id.' };

  try {
    const { id: newId } = await duplicateProduct(id, guard.session.id);
    revalidatePath('/admin/catalog/products');
    revalidateStorefrontCatalog();
    return { ok: true, id: newId };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Could not duplicate the product.' };
  }
}

/**
 * Bulk list-page action. `action` arrives from the table as a plain string
 * (DataTable's bulk-action key), so it's narrowed here.
 */
export async function bulkProductsAction(action: string, ids: string[]): Promise<BulkResult> {
  const guard = await ensureCapability('catalog.manage');
  if (!guard.ok) return { ok: false, error: guard.error };
  if (!ids?.length) return { ok: false, error: 'No products selected.' };

  const statusByAction: Record<string, ProductStatus> = {
    publish: 'published',
    draft: 'draft',
    archive: 'archived',
  };

  try {
    let count: number;
    if (action === 'delete') {
      count = await bulkDeleteProducts(ids);
    } else if (action === 'feature') {
      count = await bulkSetProductFeatured(ids, true, guard.session.id);
    } else if (action === 'unfeature') {
      count = await bulkSetProductFeatured(ids, false, guard.session.id);
    } else if (action in statusByAction) {
      count = await bulkSetProductStatus(ids, statusByAction[action], guard.session.id);
    } else {
      return { ok: false, error: 'Unknown bulk action.' };
    }
    revalidatePath('/admin/catalog/products');
    revalidateStorefrontCatalog();
    return { ok: true, count };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Could not update the selected products.' };
  }
}
