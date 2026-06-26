import 'server-only';
import { createClient } from '@supabase/supabase-js';

/**
 * Service-role Supabase client — **SERVER ONLY**.
 *
 * Bypasses RLS for admin writes (orders, catalog, content, staff). The
 * `import 'server-only'` line makes any attempt to bundle this into a client
 * component a BUILD ERROR. The key comes from `SUPABASE_SERVICE_ROLE_KEY`
 * (a plain server env var — NEVER a `NEXT_PUBLIC_*` var, never shipped to the
 * browser). All admin mutations go through here; `profiles.role` gates who may
 * trigger them (see lib/auth/admin.ts + lib/config/permissions.ts).
 */
export function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error(
      'Supabase admin client unavailable: set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (server env).',
    );
  }
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

/** True when the service-role client can be constructed (server env present). */
export function isAdminConfigured() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY,
  );
}
