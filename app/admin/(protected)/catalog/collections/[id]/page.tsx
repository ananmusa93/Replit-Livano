import { notFound } from 'next/navigation';
import { requireCapability } from '@/lib/auth/admin';
import { getCollection } from '@/lib/server/admin/collections';
import { CollectionEditor } from '@/components/admin/collection-editor';

// Auth-gated; editing requires catalog.manage.
export const dynamic = 'force-dynamic';

export default async function EditCollectionPage({ params }: { params: { id: string } }) {
  await requireCapability('catalog.manage');
  const collection = await getCollection(params.id);
  if (!collection) notFound();
  return <CollectionEditor initial={collection} />;
}
