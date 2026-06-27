import { requireCapability } from '@/lib/auth/admin';
import { CollectionEditor } from '@/components/admin/collection-editor';

// Auth-gated; editing requires catalog.manage.
export const dynamic = 'force-dynamic';

export default async function NewCollectionPage() {
  await requireCapability('catalog.manage');
  return <CollectionEditor />;
}
