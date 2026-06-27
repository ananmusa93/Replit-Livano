import { NextResponse } from 'next/server';
import { guardCapability } from '@/lib/auth/api';
import { getUsageCount } from '@/lib/server/media';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** GET ?id= → { count }. How many entity fields reference this asset ("where used"). */
export async function GET(req: Request) {
  const guard = await guardCapability('media.manage');
  if (!guard.ok) return guard.response;

  const id = new URL(req.url).searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing asset id.' }, { status: 400 });

  const count = await getUsageCount(id);
  return NextResponse.json({ count });
}
