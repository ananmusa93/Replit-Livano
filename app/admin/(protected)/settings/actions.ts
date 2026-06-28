'use server';

import { revalidatePath } from 'next/cache';
import { saveSiteSettings } from '@/lib/server/admin/settings';
import { runWrite, revalidateAdmin, type ActionResult } from '@/lib/server/admin/action-helpers';
import type { SiteSettings } from '@/lib/config/site';

/**
 * Server Action for Site Settings — capability-gated via runWrite (settings.manage).
 * Settings feed the [locale] layout (header/footer/whatsapp + commerce), so a save
 * revalidates the whole storefront layout, not just one route.
 */

export async function saveSettingsAction(input: SiteSettings): Promise<ActionResult> {
  return runWrite('settings.manage', async (session) => {
    if (!input || typeof input !== 'object') throw new Error('Invalid settings payload.');
    await saveSiteSettings(input, session.id);
    revalidateAdmin('/admin/settings');
    revalidatePath('/[locale]', 'layout'); // settings affect every storefront page
    return { id: 'global' };
  });
}
