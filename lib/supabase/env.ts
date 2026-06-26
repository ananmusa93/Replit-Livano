/**
 * Single source for the PUBLIC Supabase connection values.
 *
 * Supabase renamed the client key from "anon key" → "publishable key" in newer
 * projects, so a deployment's env var may be named EITHER
 * `NEXT_PUBLIC_SUPABASE_ANON_KEY` or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
 * Resolving both here — in ONE place — means every client (browser, server,
 * middleware) works no matter which name the environment uses, and a future
 * rename is a one-line change instead of a hunt across files.
 *
 * `||` (not `??`) so an accidentally EMPTY var also falls through to the other.
 *
 * Only the PUBLIC client key lives here. The server-only service-role key is
 * resolved in lib/supabase/admin.ts and must never reach the browser bundle.
 */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;

export const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** True when the public Supabase connection is configured (URL + a client key). */
export const isSupabaseEnvConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
