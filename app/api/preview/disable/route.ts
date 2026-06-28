import { draftMode } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';
import { safeRedirectPath } from '@/lib/server/safe-redirect';

/** Exit Draft Mode and return to the (published) site. */
export async function GET(req: NextRequest) {
  draftMode().disable();
  const safe = safeRedirectPath(req.nextUrl.searchParams.get('redirect'), req.url);
  return NextResponse.redirect(new URL(safe, req.url));
}
