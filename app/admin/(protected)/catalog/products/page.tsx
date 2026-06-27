import Link from 'next/link';
import { Plus } from 'lucide-react';
import { requireCapability } from '@/lib/auth/admin';
import { hasCapability } from '@/lib/config/permissions';
import {
  listProductsAdmin,
  listCategoryOptions,
  listCollectionOptions,
  type ProductSort,
} from '@/lib/server/admin/products';
import { ProductsTable } from '@/components/admin/products-table';
import type { SortDir } from '@/components/admin/data-table';

// Auth-gated + always fresh (reflects edits immediately).
export const dynamic = 'force-dynamic';

const PAGE_SIZE = 20;
const SORT_KEYS: ProductSort[] = ['name', 'price', 'status', 'updated'];

export default async function ProductsListPage({
  searchParams,
}: {
  searchParams: {
    q?: string;
    status?: string;
    category?: string;
    collection?: string;
    featured?: string;
    bestseller?: string;
    sort?: string;
    dir?: string;
    page?: string;
  };
}) {
  const { profile } = await requireCapability('catalog.view');
  const canManage = hasCapability(profile.role, 'catalog.manage');

  const q = searchParams.q?.trim() || '';
  const status =
    searchParams.status === 'draft' || searchParams.status === 'published' || searchParams.status === 'archived'
      ? searchParams.status
      : '';
  const categoryId = searchParams.category?.trim() || '';
  const collectionId = searchParams.collection?.trim() || '';
  const featured = searchParams.featured === '1';
  const bestseller = searchParams.bestseller === '1';
  const sort: ProductSort = SORT_KEYS.includes(searchParams.sort as ProductSort)
    ? (searchParams.sort as ProductSort)
    : 'updated';
  const dir: SortDir = searchParams.dir === 'asc' ? 'asc' : 'desc';
  const page = Math.max(1, Number.parseInt(searchParams.page ?? '1', 10) || 1);

  const [{ rows, total }, categoryOptions, collectionOptions] = await Promise.all([
    listProductsAdmin({
      q,
      status,
      categoryId: categoryId || undefined,
      collectionId: collectionId || undefined,
      featured: featured || undefined,
      bestseller: bestseller || undefined,
      sort,
      dir,
      page,
      pageSize: PAGE_SIZE,
    }),
    listCategoryOptions(),
    listCollectionOptions(),
  ]);

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const effectivePage = Math.min(page, pageCount);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Products</h1>
          <p className="mt-1 text-sm text-ink-muted">
            {total} product{total === 1 ? '' : 's'}
          </p>
        </div>
        {canManage && (
          <Link
            href="/admin/catalog/products/new"
            prefetch
            className="inline-flex items-center gap-1.5 rounded-lg bg-clay px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-clay-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
          >
            <Plus size={15} /> New product
          </Link>
        )}
      </div>

      <ProductsTable
        rows={rows}
        page={effectivePage}
        pageCount={pageCount}
        sort={{ key: sort, dir }}
        q={q}
        status={status}
        categoryId={categoryId}
        collectionId={collectionId}
        featured={featured}
        bestseller={bestseller}
        categoryOptions={categoryOptions}
        collectionOptions={collectionOptions}
        canManage={canManage}
      />
    </div>
  );
}
