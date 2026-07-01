import { NextResponse, type NextRequest } from 'next/server';
import { getAdminUser } from '@/lib/auth/admin';
import { hasCapability } from '@/lib/config/permissions';
import { searchProductMedia } from '@/lib/server/admin/product-media';

// Live product search for the Media Library's "find product photos" filter.
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const session = await getAdminUser();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!hasCapability(session.profile.role, 'media.manage')) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const url = new URL(req.url);
  const q = url.searchParams.get('q') ?? '';
  const category = url.searchParams.get('category') ?? '';
  const products = await searchProductMedia(q, category || undefined);
  return NextResponse.json({ products });
}
