'use server';

import { revalidatePath } from 'next/cache';
import { getAdminUser } from '@/lib/auth/admin';
import { hasCapability } from '@/lib/config/permissions';
import {
  saveProduct,
  deleteProduct,
  type SaveProductInput,
} from '@/lib/server/admin/products';

/**
 * Server Actions for the Products editor. These are the WRITE entry points —
 * they enforce the `catalog.manage` capability (the service-role client itself
 * bypasses RLS, so authorization lives HERE) and reconcile caches on success.
 */

export type ActionResult = { ok: true; id: string } | { ok: false; error: string };

type Guard = { ok: false; error: string } | { ok: true; session: { id: string } };

async function ensureManage(): Promise<Guard> {
  const session = await getAdminUser();
  if (!session) return { ok: false, error: 'Your session has expired. Please sign in again.' };
  if (!hasCapability(session.profile.role, 'catalog.manage')) {
    return { ok: false, error: 'You do not have permission to edit the catalog.' };
  }
  return { ok: true, session: { id: session.id } };
}

export async function saveProductAction(input: SaveProductInput): Promise<ActionResult> {
  const guard = await ensureManage();
  if (!guard.ok) return { ok: false, error: guard.error };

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

  try {
    const { id } = await saveProduct(input, guard.session.id);
    revalidatePath('/admin/catalog/products');
    revalidatePath(`/admin/catalog/products/${id}`);
    return { ok: true, id };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Could not save the product.' };
  }
}

export async function deleteProductAction(id: string): Promise<ActionResult> {
  const guard = await ensureManage();
  if (!guard.ok) return { ok: false, error: guard.error };
  if (!id) return { ok: false, error: 'Missing product id.' };

  try {
    await deleteProduct(id);
    revalidatePath('/admin/catalog/products');
    return { ok: true, id };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Could not delete the product.' };
  }
}
