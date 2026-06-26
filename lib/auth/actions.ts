'use server';

import { redirect } from 'next/navigation';
import { getSupabaseServerAction } from '@/lib/supabase/server';
import { readAdminProfile } from '@/lib/auth/admin';
import { getSupabaseAdmin } from '@/lib/supabase/admin';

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

  // Authorization read via the SERVICE-ROLE client (RLS-independent) — see
  // readAdminProfile: the session JWT isn't reliably attached to a PostgREST read
  // in the SAME action that just signed in, so the RLS self-read returns 0 rows and
  // produces a false "inactive". Key strictly by the just-verified user id.
  const profile = await readAdminProfile(data.user.id);

  // TEMP diagnostic (remove once confirmed). Captures BOTH read paths AND the
  // service-role failure reason, so a null admin read is explained (missing key /
  // wrong project / RLS). Only safe metadata is logged — never the key value.
  // Visible in Vercel → Project → Logs (Functions / Runtime).
  let adminRead: { role: string; is_active: boolean } | null = null;
  let adminError: string | null = null;
  try {
    const admin = getSupabaseAdmin();
    const r = await admin
      .from('profiles')
      .select('role, is_active')
      .eq('id', data.user.id)
      .maybeSingle();
    adminRead = r.data ?? null;
    adminError = r.error?.message ?? null;
  } catch (e) {
    adminError = e instanceof Error ? e.message : String(e);
  }
  const rls = await supabase
    .from('profiles')
    .select('role, is_active')
    .eq('id', data.user.id)
    .maybeSingle();
  console.error(
    '[admin-login-diag] ' +
      JSON.stringify({
        userId: data.user.id,
        supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? null,
        serviceRoleKeyPresent: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
        serviceRoleKeyLen: (process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').length,
        helperRead: profile ? { role: profile.role, isActive: profile.isActive } : null,
        adminRead,
        adminError,
        rlsRead: rls.data ?? null,
        rlsError: rls.error?.message ?? null,
      }),
  );

  // Only active staff profiles may enter the admin.
  if (!profile || !profile.isActive) {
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
