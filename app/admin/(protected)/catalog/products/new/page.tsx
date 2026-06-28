import { requireCapability } from '@/lib/auth/admin';
import { listCategoryOptions, listCollectionOptions, getConfiguratorOptions } from '@/lib/server/admin/products';
import { getInfoTemplateOptions } from '@/lib/server/admin/info-templates';
import { ProductEditor } from '@/components/admin/product-editor';

// Auth-gated; editing requires catalog.manage.
export const dynamic = 'force-dynamic';

export default async function NewProductPage() {
  await requireCapability('catalog.manage');
  const [categories, collections, configuratorOptions, infoTemplates] = await Promise.all([
    listCategoryOptions(),
    listCollectionOptions(),
    getConfiguratorOptions(),
    getInfoTemplateOptions(),
  ]);
  return (
    <ProductEditor
      categories={categories}
      collections={collections}
      configuratorOptions={configuratorOptions}
      infoTemplates={infoTemplates}
    />
  );
}
