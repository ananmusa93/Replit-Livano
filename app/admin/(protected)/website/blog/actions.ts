'use server';

import {
  saveBlogPost,
  deleteBlogPost,
  duplicateBlogPost,
  bulkSetBlogStatus,
  bulkDeleteBlogPosts,
  type SaveBlogPostInput,
  type BlogStatus,
} from '@/lib/server/admin/blog';
import { revalidatePath } from 'next/cache';
import { runWrite, revalidateAdmin, type ActionResult } from '@/lib/server/admin/action-helpers';

/**
 * Server Actions for the Blog module — capability-gated via runWrite
 * (content.manage). The service-role data layer bypasses RLS, so authorization
 * lives HERE.
 */

const LIST = '/admin/website/blog';
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Bust the STATIC storefront blog surfaces (index, post detail, home preview).
 * These live under the dynamic [locale] segment → must be revalidated by ROUTE
 * PATTERN, not a literal path (a literal path no-ops against a [locale] route).
 */
function revalidateBlogStorefront(): void {
  revalidatePath('/[locale]/blog', 'page');
  revalidatePath('/[locale]/blog/[slug]', 'page');
  revalidatePath('/[locale]', 'page');
}

export type BulkResult = { ok: true; count: number } | { ok: false; error: string };

export async function saveBlogPostAction(input: SaveBlogPostInput): Promise<ActionResult> {
  return runWrite('content.manage', async (session) => {
    if (!input.slug?.trim()) throw new Error('A slug is required.');
    if (!SLUG_RE.test(input.slug.trim())) {
      throw new Error('Slug must be lowercase letters, numbers and single hyphens.');
    }
    if (!input.title?.he?.trim() && !input.title?.en?.trim()) {
      throw new Error('Post title is required (Hebrew or English).');
    }
    const { id } = await saveBlogPost(input, session.id);
    revalidateAdmin(LIST, `${LIST}/${id}`);
    revalidateBlogStorefront();
    return { id };
  });
}

export async function deleteBlogPostAction(id: string): Promise<ActionResult> {
  return runWrite('content.manage', async () => {
    if (!id) throw new Error('Missing post id.');
    await deleteBlogPost(id);
    revalidateAdmin(LIST);
    revalidateBlogStorefront();
    return { id };
  });
}

export async function duplicateBlogPostAction(id: string): Promise<ActionResult> {
  return runWrite('content.manage', async (session) => {
    if (!id) throw new Error('Missing post id.');
    const { id: newId } = await duplicateBlogPost(id, session.id);
    revalidateAdmin(LIST);
    revalidateBlogStorefront();
    return { id: newId };
  });
}

export async function bulkBlogAction(action: string, ids: string[]): Promise<BulkResult> {
  const result = await runWrite('content.manage', async (session) => {
    if (!ids?.length) throw new Error('No posts selected.');
    const statusByAction: Record<string, BlogStatus> = {
      publish: 'published',
      draft: 'draft',
      archive: 'archived',
    };
    let count: number;
    if (action === 'delete') count = await bulkDeleteBlogPosts(ids);
    else if (action in statusByAction) count = await bulkSetBlogStatus(ids, statusByAction[action], session.id);
    else throw new Error('Unknown bulk action.');
    revalidateAdmin(LIST);
    revalidateBlogStorefront();
    return { count };
  });
  return result.ok ? { ok: true, count: result.count } : { ok: false, error: result.error };
}
