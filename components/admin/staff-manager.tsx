'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Plus, KeyRound, Trash2, Copy, X, ShieldCheck } from 'lucide-react';
import { pick, cn } from '@/lib/utils';
import { ROLES } from '@/lib/config/permissions';
import { TextField, SelectField } from './form-field';
import { Section } from './section';
import {
  createStaffAction,
  updateStaffRoleAction,
  updateStaffActiveAction,
  resetStaffPasswordAction,
  removeStaffAction,
} from '@/app/admin/(protected)/system/actions';
import type { StaffRow } from '@/lib/server/admin/staff';

/**
 * Staff & Roles manager (System, owner-only). Add staff (temp password shown
 * once), change role, activate/deactivate, reset password, remove. The signed-in
 * owner's own row can't be demoted / deactivated / removed (self-lockout guard,
 * enforced server-side too).
 */

const ROLE_OPTIONS = ROLES.map((r) => ({ value: r.key, label: pick(r.label, 'en') }));

function fmtDate(iso: string | null): string {
  if (!iso) return 'Never';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function roleOptionsFor(role: string) {
  // Show the current role even if it isn't normally assignable (e.g. 'pending').
  return ROLE_OPTIONS.some((o) => o.value === role) ? ROLE_OPTIONS : [{ value: role, label: role }, ...ROLE_OPTIONS];
}

export function StaffManager({ staff, currentUserId }: { staff: StaffRow[]; currentUserId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [reveal, setReveal] = useState<{ email: string; password: string } | null>(null);

  // Create form
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('admin');

  const refresh = () => router.refresh();

  const onCreate = () => {
    if (!email.trim()) {
      toast.error('Email is required.');
      return;
    }
    start(async () => {
      const res = await createStaffAction({ email, fullName, role });
      if (res.ok) {
        setReveal({ email: email.trim(), password: res.tempPassword });
        setEmail('');
        setFullName('');
        setRole('admin');
        toast.success('Staff member created.');
        refresh();
      } else toast.error(res.error);
    });
  };

  const onRole = (id: string, nextRole: string) =>
    start(async () => {
      const res = await updateStaffRoleAction(id, nextRole);
      if (res.ok) {
        toast.success('Role updated.');
        refresh();
      } else toast.error(res.error);
    });

  const onActive = (id: string, isActive: boolean) =>
    start(async () => {
      const res = await updateStaffActiveAction(id, isActive);
      if (res.ok) {
        toast.success(isActive ? 'Activated.' : 'Deactivated.');
        refresh();
      } else toast.error(res.error);
    });

  const onReset = (id: string, staffEmail: string) =>
    start(async () => {
      const res = await resetStaffPasswordAction(id);
      if (res.ok) {
        setReveal({ email: staffEmail, password: res.tempPassword });
        toast.success('Password reset.');
      } else toast.error(res.error);
    });

  const onRemove = (id: string, staffEmail: string) => {
    if (!window.confirm(`Remove ${staffEmail}? Their admin access is permanently deleted.`)) return;
    start(async () => {
      const res = await removeStaffAction(id);
      if (res.ok) {
        toast.success('Staff member removed.');
        refresh();
      } else toast.error(res.error);
    });
  };

  const copyPw = async () => {
    if (!reveal) return;
    try {
      await navigator.clipboard.writeText(reveal.password);
      toast.success('Copied.');
    } catch {
      toast.error('Copy failed — select and copy manually.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Staff &amp; Roles</h1>
        <p className="mt-1 text-sm text-ink-muted">Manage who can access the admin and what they can do.</p>
      </div>

      {/* One-time temp-password reveal */}
      {reveal && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3">
          <ShieldCheck size={18} className="shrink-0 text-amber-700" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-amber-900">
              Temporary password for <span dir="ltr">{reveal.email}</span>
            </p>
            <p className="text-xs text-amber-800">Share it securely — it won&apos;t be shown again. The user should change it after signing in.</p>
          </div>
          <code className="rounded-md border border-amber-300 bg-white px-3 py-1.5 text-sm text-ink" dir="ltr">{reveal.password}</code>
          <button type="button" onClick={copyPw} className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-sm text-ink hover:bg-amber-100">
            <Copy size={14} /> Copy
          </button>
          <button type="button" onClick={() => setReveal(null)} aria-label="Dismiss" className="rounded-lg p-1.5 text-amber-700 hover:bg-amber-100">
            <X size={16} />
          </button>
        </div>
      )}

      {/* Add staff */}
      <Section title="Add staff" description="Creates an active admin account and shows a one-time temporary password.">
        <div className="grid gap-3 sm:grid-cols-[1fr_1fr_160px_auto] sm:items-end">
          <TextField label="Email" type="email" dir="ltr" value={email} onChange={setEmail} placeholder="staff@livanohome.co.il" />
          <TextField label="Full name" value={fullName} onChange={setFullName} placeholder="Full name" />
          <SelectField label="Role" value={role} onChange={setRole} options={ROLE_OPTIONS} />
          <button
            type="button"
            onClick={onCreate}
            disabled={pending}
            className="inline-flex h-[42px] items-center justify-center gap-1.5 rounded-lg bg-clay px-4 text-sm font-semibold text-white transition-colors hover:bg-clay-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2 disabled:opacity-50"
          >
            <Plus size={15} /> Add
          </button>
        </div>
      </Section>

      {/* Staff list */}
      <Section title={`Team (${staff.length})`}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-sand-200 text-xs uppercase tracking-wide text-ink-muted">
                <th className="py-2 pe-3 text-start font-medium">Member</th>
                <th className="py-2 pe-3 text-start font-medium">Role</th>
                <th className="py-2 pe-3 text-start font-medium">Status</th>
                <th className="py-2 pe-3 text-start font-medium">Last sign-in</th>
                <th className="py-2 text-end font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand-100">
              {staff.map((m) => {
                const isSelf = m.id === currentUserId;
                return (
                  <tr key={m.id} className="align-middle">
                    <td className="py-3 pe-3">
                      <div className="font-medium text-ink">
                        {m.fullName || '—'} {isSelf && <span className="ms-1 rounded-full bg-sand-200 px-1.5 py-0.5 text-[10px] text-ink-muted">you</span>}
                      </div>
                      <div className="truncate text-xs text-ink-muted" dir="ltr">{m.email}</div>
                    </td>
                    <td className="py-3 pe-3">
                      <select
                        value={m.role}
                        onChange={(e) => onRole(m.id, e.target.value)}
                        disabled={pending || isSelf}
                        className="rounded-lg border border-sand-300 bg-white px-2 py-1.5 text-sm text-ink focus:border-clay focus:outline-none focus:ring-1 focus:ring-clay disabled:cursor-not-allowed disabled:bg-sand-100"
                      >
                        {roleOptionsFor(m.role).map((o) => (
                          <option key={o.value} value={o.value}>{o.label}</option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 pe-3">
                      <button
                        type="button"
                        onClick={() => onActive(m.id, !m.isActive)}
                        disabled={pending || (isSelf && m.isActive)}
                        className={cn(
                          'inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60',
                          m.isActive ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100' : 'bg-sand-100 text-ink-muted hover:bg-sand-200',
                        )}
                        title={isSelf && m.isActive ? "You can't deactivate yourself" : m.isActive ? 'Click to deactivate' : 'Click to activate'}
                      >
                        {m.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="py-3 pe-3 whitespace-nowrap text-ink-muted">{fmtDate(m.lastSignInAt)}</td>
                    <td className="py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onReset(m.id, m.email)}
                          disabled={pending}
                          title="Reset password"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-sand-300 text-ink-muted transition-colors hover:bg-sand-100 hover:text-ink disabled:opacity-50"
                        >
                          <KeyRound size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemove(m.id, m.email)}
                          disabled={pending || isSelf}
                          title={isSelf ? "You can't remove yourself" : 'Remove'}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-sand-300 text-ink-muted transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}
