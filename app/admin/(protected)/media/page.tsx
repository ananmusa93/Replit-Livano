import { requireCapability } from '@/lib/auth/admin';
import { listAssets } from '@/lib/server/media';
import { MediaLibrary } from '@/components/admin/media-library';
import { ProductPhotoFinder } from '@/components/admin/product-photo-finder';
import { ProductMediaView } from '@/components/admin/product-media-view';
import { listCategoryOptions, getProductMedia } from '@/lib/server/admin/product-media';
import { pick } from '@/lib/utils';
import type { MediaKind } from '@/lib/supabase/types';

// Auth-gated + always fresh (reflects uploads/edits immediately).
export const dynamic = 'force-dynamic';

const PAGE_SIZE = 40;
const KINDS: MediaKind[] = ['image', 'video', 'document', 'audio', 'other'];

export default async function MediaLibraryPage({
  searchParams,
}: {
  searchParams: { q?: string; kind?: string; page?: string; category?: string; product?: string };
}) {
  await requireCapability('media.manage');

  const category = searchParams.category?.trim() || '';
  const productId = searchParams.product?.trim() || '';

  const [categories, productMedia] = await Promise.all([
    listCategoryOptions(),
    productId ? getProductMedia(productId) : Promise.resolve(null),
  ]);

  // The all-media library is only fetched when NOT viewing a single product's photos.
  let library: React.ReactNode = null;
  if (!productMedia) {
    const q = searchParams.q?.trim() || '';
    const kind = KINDS.includes(searchParams.kind as MediaKind) ? (searchParams.kind as MediaKind) : '';
    const page = Math.max(1, Number.parseInt(searchParams.page ?? '1', 10) || 1);
    const { assets, total } = await listAssets({ q, kind: kind || null, page, limit: PAGE_SIZE });
    const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
    library = (
      <MediaLibrary assets={assets} total={total} page={Math.min(page, pageCount)} pageCount={pageCount} q={q} kind={kind} />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Media Library</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Browse all media, or find a product&apos;s photos by category and name/SKU to edit them.
        </p>
      </div>

      <ProductPhotoFinder
        categories={categories}
        activeCategory={category}
        activeProduct={
          productMedia
            ? { id: productMedia.id, label: pick(productMedia.name, 'en') || pick(productMedia.name, 'he'), sku: productMedia.sku }
            : null
        }
      />

      {productMedia ? <ProductMediaView media={productMedia} /> : library}
    </div>
  );
}
