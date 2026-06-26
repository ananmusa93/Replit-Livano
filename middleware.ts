import createMiddleware from 'next-intl/middleware';
import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { routing } from './lib/i18n/routing';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './lib/supabase/env';

type CookieToSet = { name: string; value: string; options: CookieOptions };

const intlMiddleware = createMiddleware(routing);

/**
 * Refresh the admin Supabase session cookie on /admin requests, so the Server
 * Component auth guards read a fresh session (an expired access token is
 * silently rotated here). No i18n on /admin — it's a separate, non-localized
 * surface, so next-intl must never rewrite it to /he/admin.
 */
async function updateAdminSession(request: NextRequest): Promise<NextResponse> {
  let response = NextResponse.next({ request });

  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return response; // not configured — the page shows a setup notice

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: CookieToSet[]) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  // Touch the session so an expired access token is refreshed + persisted.
  await supabase.auth.getUser();
  return response;
}

export default async function middleware(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith('/admin')) {
    return updateAdminSession(request);
  }
  return intlMiddleware(request);
}

export const config = {
  // Run on all paths except API, Next internals, and static files.
  // /admin IS included (→ session refresh); i18n is skipped for it in code above.
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
};
