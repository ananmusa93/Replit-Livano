import { draftMode } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';
import { getAdminUser } from '@/lib/auth/admin';
import { safeRedirectPath } from '@/lib/server/safe-redirect';

/**
 * Enable Next.js Draft Mode so the storefront resolves unpublished content (used by the
 * Visual Builder / editors' "Preview"). ADMIN-GATED — only an authenticated staff member
 * can preview drafts. Redirects to an internal relative path only (no open redirect).
 */
export async function GET(req: NextRequest) {
  const session = await getAdminUser();
  if (!session) return new NextResponse('Unauthorized', { status: 401 });

  const safe = safeRedirectPath(req.nextUrl.searchParams.get('redirect'), req.url);
  draftMode().enable();
  return NextResponse.redirect(new URL(safe, req.url));
}
