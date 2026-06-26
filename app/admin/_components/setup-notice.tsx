import { AlertTriangle } from 'lucide-react';

/**
 * Shown on /admin/login when Supabase env vars are absent — i.e. the storefront
 * is still running on seed data and the admin can't authenticate yet.
 * Points the operator at the setup runbook.
 */
export function SetupNotice() {
  return (
    <main className="grid min-h-screen place-items-center p-6">
      <div className="w-full max-w-lg rounded-2xl border border-sand-300 bg-white p-8 shadow-sm">
        <div className="mb-4 flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-clay/10 text-clay">
            <AlertTriangle size={20} />
          </span>
          <h1 className="text-lg font-semibold text-ink">Admin is not set up yet</h1>
        </div>
        <p className="text-sm leading-relaxed text-ink-muted">
          Supabase connection details weren&apos;t found. To enable the admin dashboard, create a
          Supabase project and fill in the environment variables.
        </p>
        <ol className="mt-4 list-inside list-decimal space-y-1.5 text-sm text-ink-light">
          <li>Run the migrations: <code className="rounded bg-sand-200 px-1">0001_init.sql</code> then <code className="rounded bg-sand-200 px-1">0002_admin_rbac.sql</code></li>
          <li>Create the Owner user and set its role</li>
          <li>Fill in <code className="rounded bg-sand-200 px-1">.env.local</code> (including the service-role key, server-side only)</li>
        </ol>
        <p className="mt-4 text-sm text-ink-muted">
          The full guide is in <code className="rounded bg-sand-200 px-1">ADMIN-SETUP.md</code>.
        </p>
      </div>
    </main>
  );
}
