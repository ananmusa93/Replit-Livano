import { requireCapability } from '@/lib/auth/admin';
import { FabricCatalogEditor } from '@/components/admin/fabric-catalog-editor';

export const dynamic = 'force-dynamic';

export default async function NewFabricCatalogPage() {
  await requireCapability('catalog.manage');
  return <FabricCatalogEditor />;
}
