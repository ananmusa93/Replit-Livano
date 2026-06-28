import { notFound } from 'next/navigation';
import { requireCapability } from '@/lib/auth/admin';
import {
  getProductForEdit,
  listCategoryOptions,
  listCollectionOptions,
  getConfiguratorOptions,
} from '@/lib/server/admin/products';
import { getInfoTemplateOptions } from '@/lib/server/admin/info-templates';
import { ProductEditor } from '@/components/admin/product-editor';

// Auth-gated; editing requires catalog.manage.
export const dynamic = 'force-dynamic';

export default async function EditProductPage({ params }: { params: { id: string } }) {
  await requireCapability('catalog.manage');
  const [product, categories, collections, configuratorOptions, infoTemplates] = await Promise.all([
    getProductForEdit(params.id),
    listCategoryOptions(),
    listCollectionOptions(),
    getConfiguratorOptions(),
    getInfoTemplateOptions(),
  ]);
  if (!product) notFound();
  return (
    <ProductEditor
      initial={product}
      categories={categories}
      collections={collections}
      configuratorOptions={configuratorOptions}
      infoTemplates={infoTemplates}
    />
  );
}
