'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  Phone,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useBuyerSession } from '@/components/buyer/session';
import { ErrorNote, Spinner } from '@/components/ui';

export default function BuyerAccountPage() {
  const { session, updateUser } = useBuyerSession();
  const { user } = session;
  const [profile, setProfile] = useState({
    name: user.name,
    phone: user.phone ?? '',
  });
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSaved, setProfileSaved] = useState(false);

  const [passwords, setPasswords] = useState({
    current: '',
    next: '',
    confirm: '',
  });
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSaved, setPasswordSaved] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileBusy(true);
    setProfileError(null);
    setProfileSaved(false);
    try {
      const response = await api<{
        ok: boolean;
        profile: { id: string; name: string; email: string; phone?: string | null };
      }>('/buyer/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          name: profile.name.trim(),
          phone: profile.phone.trim(),
        }),
      });
      updateUser({ name: response.profile.name, phone: response.profile.phone ?? null });
      setProfile({
        name: response.profile.name,
        phone: response.profile.phone ?? '',
      });
      setProfileSaved(true);
    } catch (caught) {
      setProfileError(caught instanceof Error ? caught.message : 'Could not save your profile.');
    } finally {
      setProfileBusy(false);
    }
  }

  async function savePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordError(null);
    setPasswordSaved(false);

    if (passwords.next !== passwords.confirm) {
      setPasswordError('The new passwords do not match.');
      return;
    }

    setPasswordBusy(true);
    try {
      await api('/auth/password', {
        method: 'PATCH',
        body: JSON.stringify({
          currentPassword: passwords.current,
          newPassword: passwords.next,
        }),
      });
      setPasswords({ current: '', next: '', confirm: '' });
      setPasswordSaved(true);
    } catch (caught) {
      setPasswordError(caught instanceof Error ? caught.message : 'Could not change your password.');
    } finally {
      setPasswordBusy(false);
    }
  }

  async function signOut() {
    setSigningOut(true);
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => null);
    window.location.assign('/login');
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="eyebrow">Your account</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink">Account settings</h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-6 text-ink-muted">
          Your buyer account is separate from every agency workspace. Update how agencies reach you
          or change your password.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.3fr_0.7fr]">
        <div className="space-y-5">
          <section className="card p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand-dark">
                <UserRound size={18} />
              </span>
              <div>
                <h2 className="text-sm font-bold text-ink">Profile</h2>
                <p className="mt-0.5 text-[0.7rem] text-ink-muted">
                  Shown to an agency only when you send them an enquiry or start a chat.
                </p>
              </div>
            </div>

            <form onSubmit={saveProfile} className="mt-5 space-y-3.5">
              <div>
                <label className="label" htmlFor="buyer-account-name">
                  Full name
                </label>
                <div className="relative">
                  <UserRound
                    size={15}
                    className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-muted"
                  />
                  <input
                    id="buyer-account-name"
                    required
                    minLength={2}
                    value={profile.name}
                    onChange={(event) => {
                      setProfileSaved(false);
                      setProfile({ ...profile, name: event.target.value });
                    }}
                    className="input !ps-9"
                    autoComplete="name"
                  />
                </div>
              </div>

              <div>
                <label className="label" htmlFor="buyer-account-email">
                  Email
                </label>
                <div className="relative">
                  <Mail
                    size={15}
                    className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-muted"
                  />
                  <input
                    id="buyer-account-email"
                    value={user.email}
                    readOnly
                    className="input !ps-9 bg-cream text-ink-muted"
                  />
                </div>
                <p className="mt-1 text-[0.62rem] text-ink-muted">
                  Your email is your sign-in and where saved-search alerts go. Contact support if it
                  needs to change.
                </p>
              </div>

              <div>
                <label className="label" htmlFor="buyer-account-phone">
                  Phone <span className="font-normal">(optional)</span>
                </label>
                <div className="relative">
                  <Phone
                    size={15}
                    className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-muted"
                  />
                  <input
                    id="buyer-account-phone"
                    value={profile.phone}
                    onChange={(event) => {
                      setProfileSaved(false);
                      setProfile({ ...profile, phone: event.target.value });
                    }}
                    className="input !ps-9"
                    autoComplete="tel"
                    placeholder="+971 50 000 0000"
                  />
                </div>
              </div>

              {profileError && <ErrorNote message={profileError} />}
              {profileSaved && (
                <p className="flex items-center gap-1.5 rounded-lg border border-brand/20 bg-brand-soft px-3 py-2 text-[0.72rem] font-semibold text-brand-dark">
                  <CheckCircle2 size={13} /> Profile updated.
                </p>
              )}

              <button type="submit" disabled={profileBusy} className="btn btn-brand">
                {profileBusy ? <Spinner className="text-white" /> : <CheckCircle2 size={14} />}
                {profileBusy ? 'Saving…' : 'Save profile'}
              </button>
            </form>
          </section>

          <section className="card p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sand text-ink-soft">
                <KeyRound size={18} />
              </span>
              <div>
                <h2 className="text-sm font-bold text-ink">Password</h2>
                <p className="mt-0.5 text-[0.7rem] text-ink-muted">
                  Use at least 8 characters. You stay signed in after changing it.
                </p>
              </div>
            </div>

            <form onSubmit={savePassword} className="mt-5 grid gap-3.5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label" htmlFor="buyer-current-password">
                  Current password
                </label>
                <div className="relative">
                  <Lock
                    size={15}
                    className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-muted"
                  />
                  <input
                    id="buyer-current-password"
                    type="password"
                    required
                    value={passwords.current}
                    onChange={(event) =>
                      setPasswords({ ...passwords, current: event.target.value })
                    }
                    className="input !ps-9"
                    autoComplete="current-password"
                  />
                </div>
              </div>
              <div>
                <label className="label" htmlFor="buyer-new-password">
                  New password
                </label>
                <input
                  id="buyer-new-password"
                  type="password"
                  required
                  minLength={8}
                  value={passwords.next}
                  onChange={(event) => setPasswords({ ...passwords, next: event.target.value })}
                  className="input"
                  autoComplete="new-password"
                />
              </div>
              <div>
                <label className="label" htmlFor="buyer-confirm-password">
                  Confirm new password
                </label>
                <input
                  id="buyer-confirm-password"
                  type="password"
                  required
                  minLength={8}
                  value={passwords.confirm}
                  onChange={(event) => setPasswords({ ...passwords, confirm: event.target.value })}
                  className="input"
                  autoComplete="new-password"
                />
              </div>

              {passwordError && (
                <div className="sm:col-span-2">
                  <ErrorNote message={passwordError} />
                </div>
              )}
              {passwordSaved && (
                <p className="flex items-center gap-1.5 rounded-lg border border-brand/20 bg-brand-soft px-3 py-2 text-[0.72rem] font-semibold text-brand-dark sm:col-span-2">
                  <CheckCircle2 size={13} /> Password changed.
                </p>
              )}

              <div className="sm:col-span-2">
                <button type="submit" disabled={passwordBusy} className="btn btn-secondary">
                  {passwordBusy ? <Spinner className="text-ink" /> : <Lock size={14} />}
                  {passwordBusy ? 'Changing…' : 'Change password'}
                </button>
              </div>
            </form>
          </section>
        </div>

        <div className="space-y-5">
          <section className="card p-5">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-ink text-[0.65rem] font-bold text-white">
                {user.name
                  .split(' ')
                  .map((part) => part[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[0.8rem] font-bold text-ink">{user.name}</p>
                <p className="truncate text-[0.64rem] text-ink-muted">{user.email}</p>
              </div>
            </div>
            <dl className="mt-4 space-y-2 border-t border-line/70 pt-3 text-[0.68rem]">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-ink-muted">Account type</dt>
                <dd className="font-semibold text-brand-dark">Buyer</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-ink-muted">Portal access</dt>
                <dd className="font-semibold text-ink">Saved homes, enquiries, viewings</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-ink-muted">Agency workspace</dt>
                <dd className="font-semibold text-ink">Not linked</dd>
              </div>
            </dl>
          </section>

          <section className="card p-5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-ink">
              <ShieldCheck size={15} className="text-brand-dark" /> Your privacy
            </h2>
            <p className="mt-2 text-[0.7rem] leading-5 text-ink-muted">
              Saving a home is private. An agency only receives your name, email and phone when you
              send that agency an enquiry, start a chat or book a viewing. Agencies cannot browse
              your shortlist or other enquiries.
            </p>
            <Link
              href="/for-agencies#trust"
              className="mt-3 inline-flex items-center gap-1 text-[0.68rem] font-semibold text-brand-dark hover:underline"
            >
              Read the trust and privacy notes <ArrowRight size={11} />
            </Link>
          </section>

          <section className="card p-5">
            <h2 className="text-sm font-bold text-ink">Session</h2>
            <p className="mt-1.5 text-[0.68rem] leading-5 text-ink-muted">
              Signed in as {user.email}.
            </p>
            <button
              type="button"
              onClick={() => void signOut()}
              disabled={signingOut}
              className="btn btn-secondary btn-sm mt-3 w-full"
            >
              {signingOut ? <Spinner className="text-ink" /> : <LogOut size={13} />}
              {signingOut ? 'Signing out…' : 'Sign out'}
            </button>
          </section>

          <section className="rounded-2xl border border-line bg-white p-5">
            <h2 className="text-sm font-bold text-ink">Work in property?</h2>
            <p className="mt-1.5 text-[0.68rem] leading-5 text-ink-muted">
              Buyer accounts are separate from agency workspaces. If you work for a brokerage, ask
              your owner or manager for an invitation.
            </p>
            <Link
              href="/for-agencies"
              className="mt-3 inline-flex items-center gap-1 text-[0.68rem] font-semibold text-brand-dark hover:underline"
            >
              PropFlow for agencies <ArrowRight size={11} />
            </Link>
          </section>
        </div>
      </div>
    </div>
  );
}
