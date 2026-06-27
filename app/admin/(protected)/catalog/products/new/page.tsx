import { requireCapability } from '@/lib/auth/admin';
import { listCategoryOptions, listCollectionOptions } from '@/lib/server/admin/products';
import { ProductEditor } from '@/components/admin/product-editor';

// Auth-gated; editing requires catalog.manage.
export const dynamic = 'force-dynamic';

export default async function NewProductPage() {
  await requireCapability('catalog.manage');
  const [categories, collections] = await Promise.all([listCategoryOptions(), listCollectionOptions()]);
  return <ProductEditor categories={categories} collections={collections} />;
}
