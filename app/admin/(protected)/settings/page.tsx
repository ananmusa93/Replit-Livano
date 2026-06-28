import { requireCapability } from '@/lib/auth/admin';
import { getSiteSettings } from '@/lib/server/settings';
import { SettingsEditor } from '@/components/admin/settings-editor';

// Auth-gated; managing settings requires settings.manage. Always fresh.
export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  await requireCapability('settings.manage');
  const settings = await getSiteSettings();
  return <SettingsEditor initial={settings} />;
}
