import { requireCapability } from '@/lib/auth/admin';
import { AddonEditor } from '@/components/admin/addon-editor';

export const dynamic = 'force-dynamic';

export default async function NewAddonPage() {
  await requireCapability('catalog.manage');
  return <AddonEditor />;
}
