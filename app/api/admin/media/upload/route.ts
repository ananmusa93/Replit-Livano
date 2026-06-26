import { NextResponse } from 'next/server';
import { guardCapability } from '@/lib/auth/api';
import { uploadAsset } from '@/lib/server/media';
import type { LocalizedText } from '@/lib/utils';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** POST multipart/form-data: { file, alt?, folderId?, width?, height? } → { asset }. */
export async function POST(req: Request) {
  const guard = await guardCapability('media.manage');
  if (!guard.ok) return guard.response;

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Expected multipart/form-data.' }, { status: 400 });
  }

  const file = form.get('file');
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: 'No file provided.' }, { status: 400 });
  }

  let alt: LocalizedText | null = null;
  const altRaw = form.get('alt');
  if (typeof altRaw === 'string' && altRaw.trim()) {
    try {
      const parsed = JSON.parse(altRaw);
      if (parsed && typeof parsed === 'object') alt = { he: parsed.he ?? '', en: parsed.en ?? '' };
    } catch {
      /* ignore malformed alt — it's optional */
    }
  }

  const folderId = (form.get('folderId') as string) || null;
  const width = Number(form.get('width')) || null;
  const height = Number(form.get('height')) || null;

  try {
    const asset = await uploadAsset({
      bytes: await file.arrayBuffer(),
      filename: file.name || 'upload',
      mimeType: file.type || 'application/octet-stream',
      sizeBytes: file.size,
      width,
      height,
      alt,
      folderId,
      uploadedBy: guard.session.id,
    });
    return NextResponse.json({ asset });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Upload failed.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
