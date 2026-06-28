import { notFound } from 'next/navigation';
import { requireCapability } from '@/lib/auth/admin';
import { getAddon } from '@/lib/server/admin/addons';
import { AddonEditor } from '@/components/admin/addon-editor';

export const dynamic = 'force-dynamic';

export default async function EditAddonPage({ params }: { params: { id: string } }) {
  await requireCapability('catalog.manage');
  const addon = await getAddon(params.id);
  if (!addon) notFound();
  return <AddonEditor initial={addon} />;
}
