import { NextResponse } from 'next/server';
import { guardCapability } from '@/lib/auth/api';
import { deleteAsset } from '@/lib/server/media';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** POST { id, hard? } → { ok, usageCount }. Soft-delete (trash) by default. */
export async function POST(req: Request) {
  const guard = await guardCapability('media.manage');
  if (!guard.ok) return guard.response;

  let body: { id?: string; hard?: boolean };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }
  if (!body.id) return NextResponse.json({ error: 'Missing asset id.' }, { status: 400 });

  const result = await deleteAsset(body.id, { hard: !!body.hard, deletedBy: guard.session.id });
  return NextResponse.json(result);
}
