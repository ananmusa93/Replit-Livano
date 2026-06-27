import { requireCapability } from '@/lib/auth/admin';
import { listAssets } from '@/lib/server/media';
import { MediaLibrary } from '@/components/admin/media-library';
import type { MediaKind } from '@/lib/supabase/types';

// Auth-gated + always fresh (reflects uploads/edits immediately).
export const dynamic = 'force-dynamic';

const PAGE_SIZE = 40;
const KINDS: MediaKind[] = ['image', 'video', 'document', 'audio', 'other'];

export default async function MediaLibraryPage({
  searchParams,
}: {
  searchParams: { q?: string; kind?: string; page?: string };
}) {
  await requireCapability('media.manage');

  const q = searchParams.q?.trim() || '';
  const kind = KINDS.includes(searchParams.kind as MediaKind) ? (searchParams.kind as MediaKind) : '';
  const page = Math.max(1, Number.parseInt(searchParams.page ?? '1', 10) || 1);

  const { assets, total } = await listAssets({ q, kind: kind || null, page, limit: PAGE_SIZE });
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Media Library</h1>
        <p className="mt-1 text-sm text-ink-muted">
          {total} asset{total === 1 ? '' : 's'} — upload, organize and edit alt text for every image.
        </p>
      </div>

      <MediaLibrary
        assets={assets}
        total={total}
        page={Math.min(page, pageCount)}
        pageCount={pageCount}
        q={q}
        kind={kind}
      />
    </div>
  );
}
