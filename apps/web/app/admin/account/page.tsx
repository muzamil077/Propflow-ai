'use client';

import { useState } from 'react';
import { Check, ShieldCheck } from 'lucide-react';
import { api } from '@/lib/api';
import { PageHeader, Spinner } from '@/components/ui';
import { SectionCard } from '@/components/dashboard/ui';
import { useSession } from '@/components/dashboard/session';

export default function AdminAccountPage() {
  const { user } = useSession();
  const [form, setForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function updatePassword() {
    setError(null);
    setNotice(null);

    if (form.newPassword !== form.confirmPassword) {
      setError('The new passwords do not match.');
      return;
    }

    setSaving(true);
    try {
      await api('/auth/password', {
        method: 'PATCH',
        body: JSON.stringify({
          currentPassword: form.currentPassword,
          newPassword: form.newPassword,
        }),
      });
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setNotice('Password updated. Use the new password next time you sign in.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The password could not be updated.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Platform"
        title="Account"
        description="Your platform admin sign-in and password."
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard title="Your account" description="Platform admin">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-ink text-sm font-bold text-white">
                {user.name
                  .split(' ')
                  .map((part) => part[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()}
              </span>
              <div>
                <p className="text-[0.9rem] font-bold text-ink">{user.name}</p>
                <p className="text-[0.7rem] text-ink-muted">{user.email}</p>
              </div>
            </div>
            <span className="badge inline-flex items-center gap-1 bg-brand-soft text-brand-dark">
              <ShieldCheck size={11} /> Platform admin
            </span>
            <p className="border-t border-line/70 pt-3 text-[0.72rem] leading-5 text-ink-muted">
              This account manages agency approvals, platform users and the audit trail. It never
              gets access to an agency’s leads or conversations.
            </p>
          </div>
        </SectionCard>

        <SectionCard title="Password" description="Change your sign-in password">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void updatePassword();
            }}
            className="space-y-2.5"
          >
            <div>
              <label className="label" htmlFor="admin-current-password">
                Current password
              </label>
              <input
                id="admin-current-password"
                type="password"
                required
                autoComplete="current-password"
                className="input"
                value={form.currentPassword}
                onChange={(event) =>
                  setForm((value) => ({ ...value, currentPassword: event.target.value }))
                }
              />
            </div>
            <div>
              <label className="label" htmlFor="admin-new-password">
                New password
              </label>
              <input
                id="admin-new-password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                className="input"
                value={form.newPassword}
                onChange={(event) =>
                  setForm((value) => ({ ...value, newPassword: event.target.value }))
                }
              />
            </div>
            <div>
              <label className="label" htmlFor="admin-confirm-password">
                Confirm new password
              </label>
              <input
                id="admin-confirm-password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                className="input"
                value={form.confirmPassword}
                onChange={(event) =>
                  setForm((value) => ({ ...value, confirmPassword: event.target.value }))
                }
              />
            </div>

            {error && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[0.72rem] text-red-700">
                {error}
              </p>
            )}
            {notice && (
              <p className="flex items-center gap-1.5 rounded-lg border border-brand/25 bg-brand-soft/60 px-3 py-2 text-[0.72rem] text-ink">
                <Check size={13} className="text-brand-dark" /> {notice}
              </p>
            )}

            <button type="submit" disabled={saving} className="btn btn-brand w-full !py-2 text-[0.75rem]">
              {saving ? <Spinner className="text-white" /> : null}
              {saving ? 'Updating…' : 'Update password'}
            </button>
          </form>
        </SectionCard>
      </div>
    </div>
  );
}
