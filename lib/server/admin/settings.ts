import 'server-only';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { mergeSettings } from '@/lib/server/settings';
import type { SiteSettings } from '@/lib/config/site';

/**
 * Admin write layer for Site Settings (singleton, migration 0015). Service-role
 * client → bypasses RLS; authorization is enforced in the Server Action
 * (settings.manage). The stored `data` is always the full, sanitized SiteSettings
 * (run through mergeSettings), so reads never depend on field presence.
 */

export async function saveSiteSettings(input: SiteSettings, actorId?: string): Promise<void> {
  const admin = getSupabaseAdmin();
  const data = mergeSettings(input); // sanitize + complete the shape (never trust the client)
  const { error } = await admin
    .from('site_settings')
    .upsert({ id: 'global', data, updated_by: actorId ?? null }, { onConflict: 'id' });
  if (error) throw new Error(error.message || 'Could not save the settings.');
}
