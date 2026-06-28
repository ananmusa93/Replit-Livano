'use server';

import { revalidatePath } from 'next/cache';
import { saveHome } from '@/lib/server/admin/home';
import { saveLanding, createLandingPage, deleteLandingPage } from '@/lib/server/admin/landing';
import { runWrite, revalidateAdmin, type ActionResult } from '@/lib/server/admin/action-helpers';
import type { Block } from '@/lib/blocks/types';
import type { PageStatus } from '@/lib/server/admin/pages';
import type { LocalizedText } from '@/lib/utils';

/**
 * Unified Visual Builder actions (Slice 7 Phase C) — one save path for every page the
 * builder edits, dispatched by target. content.manage gated; service-role data layer.
 */

export type BuilderTarget = { kind: 'home' } | { kind: 'landing'; id: string; slug: string };

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export async function saveBuilderAction(
  target: BuilderTarget,
  payload: { blocks: Block[]; status: PageStatus },
): Promise<ActionResult> {
  return runWrite('content.manage', async (session) => {
    if (!Array.isArray(payload?.blocks)) throw new Error('Invalid blocks.');
    if (target.kind === 'home') {
      // The home is a singleton, always live.
      const { id } = await saveHome({ blocks: payload.blocks, status: 'published' }, session.id);
      revalidateAdmin('/admin/website/homepage');
      revalidatePath('/[locale]', 'page');
      return { id };
    }
    const { id } = await saveLanding(target.id, payload, session.id);
    revalidateAdmin('/admin/website/landing', `/admin/website/landing/${target.id}`);
    revalidatePath('/[locale]/lp/[slug]', 'page');
    return { id };
  });
}

export async function createLandingAction(input: { title: LocalizedText; slug: string }): Promise<ActionResult> {
  return runWrite('content.manage', async (session) => {
    const slug = input.slug?.trim() ?? '';
    if (!slug) throw new Error('A slug is required.');
    if (!SLUG_RE.test(slug)) throw new Error('Slug must be lowercase letters, numbers and single hyphens.');
    if (!input.title?.he?.trim() && !input.title?.en?.trim()) throw new Error('A name is required.');
    const { id } = await createLandingPage({ title: input.title, slug }, session.id);
    revalidateAdmin('/admin/website/landing');
    return { id };
  });
}

export async function deleteLandingAction(id: string): Promise<ActionResult> {
  return runWrite('content.manage', async () => {
    if (!id) throw new Error('Missing id.');
    await deleteLandingPage(id);
    revalidateAdmin('/admin/website/landing');
    revalidatePath('/[locale]/lp/[slug]', 'page');
    return { id };
  });
}
