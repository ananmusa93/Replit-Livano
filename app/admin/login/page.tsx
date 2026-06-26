import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getAdminUser } from '@/lib/auth/admin';
import { isSupabaseConfigured } from '@/lib/supabase/server';
import { SetupNotice } from '../_components/setup-notice';
import { LoginForm } from './login-form';

export const metadata: Metadata = { title: 'Admin sign in' };

// Checks the live session + env on every request (never serve a static cache).
export const dynamic = 'force-dynamic';

export default async function AdminLoginPage() {
  // No Supabase yet → guide the operator to the runbook instead of a dead form.
  if (!isSupabaseConfigured()) return <SetupNotice />;

  // Already signed in → straight to the dashboard.
  const admin = await getAdminUser();
  if (admin) redirect('/admin');

  return (
    <main className="grid min-h-screen place-items-center p-6">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="text-2xl font-bold tracking-tight text-ink">
            LIVANO <span className="text-clay">HOME</span>
          </div>
          <p className="mt-1 text-sm text-ink-muted">Sign in to the admin dashboard</p>
        </div>
        <div className="rounded-2xl border border-sand-300 bg-white p-6 shadow-sm">
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
