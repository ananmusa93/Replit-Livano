'use server';

import { revalidatePath } from 'next/cache';
import { saveHome, type SaveHomeInput } from '@/lib/server/admin/home';
import { runWrite, revalidateAdmin, type ActionResult } from '@/lib/server/admin/action-helpers';

/**
 * Server Action for the Visual Builder (home instance) — capability-gated via runWrite
 * (content.manage). Writes content.blocks on the kind='home' row, then revalidates the
 * admin view + the static storefront home (dynamic [locale] segment → route pattern).
 */
export async function saveHomeAction(input: SaveHomeInput): Promise<ActionResult> {
  return runWrite('content.manage', async (session) => {
    if (!Array.isArray(input?.blocks)) throw new Error('Invalid blocks.');
    const { id } = await saveHome(input, session.id);
    revalidateAdmin('/admin/website/homepage');
    revalidatePath('/[locale]', 'page');
    return { id };
  });
}
