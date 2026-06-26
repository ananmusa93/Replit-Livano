'use server';

import { redirect } from 'next/navigation';
import { getSupabaseServerAction } from '@/lib/supabase/server';

/** Result of an auth action: `undefined` = success (a redirect follows), else an error message. */
export type AuthResult = { error: string } | undefined;

/**
 * Sign in a staff user by email + password (used by the /admin/login form via
 * useFormState). Verifies the user has an ACTIVE profile before granting access;
 * returns { error } on failure, redirects to /admin on success.
 */
export async function signInAdmin(_prev: AuthResult, formData: FormData): Promise<AuthResult> {
  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');
  if (!email || !password) return { error: 'Enter your email and password.' };

  const supabase = getSupabaseServerAction();
  if (!supabase) return { error: 'Supabase is not configured. See ADMIN-SETUP.md.' };

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) return { error: 'Incorrect email or password.' };

  // Only active staff profiles may enter the admin.
  const { data: profile } = await supabase
    .from('profiles')
    .select('role, is_active')
    .eq('id', data.user.id)
    .single();
  if (!profile || !profile.is_active) {
    await supabase.auth.signOut();
    return { error: 'This account is inactive or not authorized for the admin.' };
  }

  redirect('/admin');
}

/** Sign out the current admin and return to the login page. */
export async function signOutAdmin() {
  const supabase = getSupabaseServerAction();
  if (supabase) await supabase.auth.signOut();
  redirect('/admin/login');
}
