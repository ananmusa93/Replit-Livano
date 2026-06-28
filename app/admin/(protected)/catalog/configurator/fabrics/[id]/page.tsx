import { notFound } from 'next/navigation';
import { requireCapability } from '@/lib/auth/admin';
import { getFabricCatalog } from '@/lib/server/admin/fabric-catalogs';
import { FabricCatalogEditor } from '@/components/admin/fabric-catalog-editor';

export const dynamic = 'force-dynamic';

export default async function EditFabricCatalogPage({ params }: { params: { id: string } }) {
  await requireCapability('catalog.manage');
  const catalog = await getFabricCatalog(params.id);
  if (!catalog) notFound();
  return <FabricCatalogEditor initial={catalog} />;
}
