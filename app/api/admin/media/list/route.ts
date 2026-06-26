import { NextResponse } from 'next/server';
import { guardCapability } from '@/lib/auth/api';
import { listAssets } from '@/lib/server/media';
import type { MediaKind } from '@/lib/supabase/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** GET ?q=&folderId=&kind=&page= → { assets, total }. Powers the MediaPicker. */
export async function GET(req: Request) {
  const guard = await guardCapability('media.manage');
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(req.url);
  const q = searchParams.get('q') ?? '';
  const folderId = searchParams.get('folderId');
  const kind = (searchParams.get('kind') as MediaKind | null) || null;
  const page = Number(searchParams.get('page')) || 1;

  const { assets, total } = await listAssets({ q, folderId, kind, page });
  return NextResponse.json({ assets, total });
}
