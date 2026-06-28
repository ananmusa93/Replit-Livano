'use server';

import {
  saveInfoTemplate,
  deleteInfoTemplate,
  duplicateInfoTemplate,
  bulkDeleteInfoTemplates,
  type SaveInfoTemplateInput,
} from '@/lib/server/admin/info-templates';
import { runWrite, revalidateAdmin, type ActionResult } from '@/lib/server/admin/action-helpers';

/**
 * Server Actions for the Product Information Templates library (Configurator
 * Layer 1) — capability-gated via runWrite (catalog.manage). Templates are an
 * authoring convenience; they do not affect the live storefront, so no storefront
 * revalidation is needed here.
 */

const LIST = '/admin/catalog/configurator/info-templates';
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export type BulkResult = { ok: true; count: number } | { ok: false; error: string };

export async function saveInfoTemplateAction(input: SaveInfoTemplateInput): Promise<ActionResult> {
  return runWrite('catalog.manage', async (session) => {
    if (!input.slug?.trim()) throw new Error('A slug is required.');
    if (!SLUG_RE.test(input.slug.trim())) {
      throw new Error('Slug must be lowercase letters, numbers and single hyphens.');
    }
    if (!input.name?.he?.trim() && !input.name?.en?.trim()) {
      throw new Error('Template name is required (Hebrew or English).');
    }
    const { id } = await saveInfoTemplate(input, session.id);
    revalidateAdmin(LIST, `${LIST}/${id}`);
    return { id };
  });
}

export async function deleteInfoTemplateAction(id: string): Promise<ActionResult> {
  return runWrite('catalog.manage', async () => {
    if (!id) throw new Error('Missing template id.');
    await deleteInfoTemplate(id);
    revalidateAdmin(LIST);
    return { id };
  });
}

export async function duplicateInfoTemplateAction(id: string): Promise<ActionResult> {
  return runWrite('catalog.manage', async (session) => {
    if (!id) throw new Error('Missing template id.');
    const { id: newId } = await duplicateInfoTemplate(id, session.id);
    revalidateAdmin(LIST);
    return { id: newId };
  });
}

export async function bulkInfoTemplatesAction(action: string, ids: string[]): Promise<BulkResult> {
  const result = await runWrite('catalog.manage', async () => {
    if (!ids?.length) throw new Error('No templates selected.');
    if (action !== 'delete') throw new Error('Unknown bulk action.');
    const count = await bulkDeleteInfoTemplates(ids);
    revalidateAdmin(LIST);
    return { count };
  });
  return result.ok ? { ok: true, count: result.count } : { ok: false, error: result.error };
}
