import { NextResponse } from 'next/server';
import { guardCapability } from '@/lib/auth/api';
import { updateAsset, type UpdateAssetPatch } from '@/lib/server/media';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** POST { id, alt?, title?, caption?, folderId?, tags? } → { asset }. Metadata edit. */
export async function POST(req: Request) {
  const guard = await guardCapability('media.manage');
  if (!guard.ok) return guard.response;

  let body: { id?: string } & UpdateAssetPatch;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }
  const { id, ...patch } = body;
  if (!id) return NextResponse.json({ error: 'Missing asset id.' }, { status: 400 });

  try {
    const asset = await updateAsset(id, patch);
    return NextResponse.json({ asset });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Update failed.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
