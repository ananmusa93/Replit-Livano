import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { cookies } from 'next/headers';

type CookieToSet = { name: string; value: string; options: CookieOptions };

/**
 * Server Supabase client for Server Components / Route Handlers (public, anon-key reads;
 * RLS provides public read on published content). Returns null when env vars are absent
 * so the data layer falls back to seed data (testing).
 */
export function getSupabaseServer() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;

  const cookieStore = cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll() {
        // No-op: Server Components can't set cookies. Use getSupabaseServerAction()
        // from Server Actions / Route Handlers for the admin auth flow (sign-in,
        // sign-out, session refresh) where cookie writes are allowed.
      },
    },
  });
}

/**
 * Writable server client for **Server Actions & Route Handlers** — the admin
 * auth flow needs to SET the session cookie (sign-in / sign-out / refresh).
 * Do NOT call this during a Server Component render (cookie writes throw there);
 * use getSupabaseServer() for read-only Server Components.
 */
export function getSupabaseServerAction() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;

  const cookieStore = cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: CookieToSet[]) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Called from a read-only context — ignore.
        }
      },
    },
  });
}

/** True when Supabase is configured (env present). */
export function isSupabaseConfigured() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}
