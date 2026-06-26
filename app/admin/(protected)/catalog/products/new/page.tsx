import { requireCapability } from '@/lib/auth/admin';
import { listCategoryOptions } from '@/lib/server/admin/products';
import { ProductForm } from '@/components/admin/product-form';

// Auth-gated; editing requires catalog.manage.
export const dynamic = 'force-dynamic';

export default async function NewProductPage() {
  await requireCapability('catalog.manage');
  const categories = await listCategoryOptions();
  return <ProductForm categories={categories} />;
}
