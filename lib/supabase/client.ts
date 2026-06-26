'use client';

import { createBrowserClient } from '@supabase/ssr';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './env';

/**
 * Browser Supabase client (for client components / future interactivity).
 * Returns null when env vars are absent so the app degrades to seed data.
 */
export function getSupabaseBrowser() {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return null;
  return createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}
