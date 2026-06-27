import { NextResponse } from 'next/server';
import { guardCapability } from '@/lib/auth/api';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST ?offset=&limit=&force= → one paginated page of rendition backfill.
 * Generates renditions for existing assets so serving can be turned on without
 * 404s. The client loops, passing the returned `nextOffset` until `done`.
 * `sharp` is dynamically imported so it only loads when this route runs.
 */
export async function POST(req: Request) {
  const guard = await guardCapability('media.manage');
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(req.url);
  const offset = Math.max(0, Number(searchParams.get('offset')) || 0);
  const limit = Math.min(25, Math.max(1, Number(searchParams.get('limit')) || 8));
  const force = searchParams.get('force') === 'true';

  try {
    const { backfillRenditions } = await import('@/lib/server/renditions-generate');
    const result = await backfillRenditions({ offset, limit, force });
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Backfill failed.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
