import { requireCapability } from '@/lib/auth/admin';
import { listCategoryOptions } from '@/lib/server/admin/products';
import { ProductEditor } from '@/components/admin/product-editor';

// Auth-gated; editing requires catalog.manage.
export const dynamic = 'force-dynamic';

export default async function NewProductPage() {
  await requireCapability('catalog.manage');
  const categories = await listCategoryOptions();
  return <ProductEditor categories={categories} />;
}
