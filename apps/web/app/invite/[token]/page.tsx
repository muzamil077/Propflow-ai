'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MailX,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { Logo } from '@/components/logo';
import { Spinner } from '@/components/ui';
import { api } from '@/lib/api';

interface InvitationInfo {
  email: string;
  role: string;
  status: string;
  expiresAt: string;
  canAccept: boolean;
  invitedBy: string;
  agency: {
    name: string;
    slug: string;
    status: string;
    brandColor: string;
    logoUrl?: string | null;
  };
}

function roleLabel(role: string) {
  return role.replaceAll('_', ' ').toLowerCase().replace(/^\w/, (letter) => letter.toUpperCase());
}

export default function InvitePage() {
  const params = useParams<{ token: string }>();
  const token = params.token;
  const router = useRouter();

  const [info, setInfo] = useState<InvitationInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api<InvitationInfo>(`/auth/invitations/${token}`)
      .then((response) => {
        if (active) setInfo(response);
      })
      .catch((caught) => {
        if (active) {
          setLoadError(
            caught instanceof Error ? caught.message : 'This invitation link is not valid.',
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  async function accept(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (password !== confirm) {
      setError('The two passwords do not match.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await api(`/auth/invitations/${token}/accept`, {
        method: 'POST',
        body: JSON.stringify({ name: name.trim(), password, phone: phone.trim() || undefined }),
      });
      router.push('/dashboard');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The invitation could not be accepted.');
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-cream">
      <header className="border-b border-line/70 bg-white/80 backdrop-blur">
        <div className="container-pf flex h-16 items-center justify-between">
          <Logo />
          <Link
            href="/login"
            className="flex items-center gap-1.5 text-[0.76rem] font-semibold text-ink-muted hover:text-ink"
          >
            <ArrowLeft size={14} /> Sign in
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-5 py-10">
        <div className="w-full max-w-[460px]">
          {loading ? (
            <div className="card flex items-center justify-center gap-2 p-10 text-sm text-ink-muted">
              <Spinner /> Checking your invitation…
            </div>
          ) : loadError || !info ? (
            <div className="card p-8 text-center">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-red-50 text-red-600">
                <MailX size={26} />
              </span>
              <h1 className="mt-4 text-xl font-bold text-ink">Invitation unavailable</h1>
              <p className="mt-2 text-sm leading-6 text-ink-muted">
                {loadError ?? 'This invitation link is not valid.'}
              </p>
              <Link href="/login" className="btn btn-primary mt-5">
                Go to sign in
              </Link>
            </div>
          ) : !info.canAccept ? (
            <div className="card p-8 text-center">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-amber-50 text-amber-700">
                <MailX size={26} />
              </span>
              <h1 className="mt-4 text-xl font-bold text-ink">
                {info.status === 'ACCEPTED'
                  ? 'This invitation was already accepted'
                  : info.status === 'EXPIRED'
                    ? 'This invitation has expired'
                    : 'This invitation is not available'}
              </h1>
              <p className="mt-2 text-sm leading-6 text-ink-muted">
                {info.status === 'ACCEPTED'
                  ? 'Sign in with the account you created to open your dashboard.'
                  : 'Ask your agency owner to send a new invitation, then open the fresh link.'}
              </p>
              <Link href="/login" className="btn btn-primary mt-5">
                Go to sign in
              </Link>
            </div>
          ) : (
            <div className="card overflow-hidden">
              <div className="border-b border-line/70 bg-sand/60 p-6">
                <div className="flex items-center gap-3">
                  <span
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-sm font-extrabold text-white"
                    style={{ backgroundColor: info.agency.brandColor || '#0E9F6E' }}
                  >
                    {info.agency.name
                      .split(' ')
                      .map((part) => part[0])
                      .join('')
                      .slice(0, 2)}
                  </span>
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-[0.66rem] font-bold uppercase tracking-[0.14em] text-brand-dark">
                      <Building2 size={11} /> {info.agency.name}
                    </p>
                    <p className="truncate text-[0.76rem] text-ink-muted">
                      {info.invitedBy} invited you as {roleLabel(info.role).toLowerCase()}
                    </p>
                  </div>
                </div>
                <p className="mt-4 text-[0.72rem] leading-5 text-ink-muted">
                  Create your login for <strong className="text-ink">{info.email}</strong>. This
                  invitation works once and expires on{' '}
                  {new Date(info.expiresAt).toLocaleDateString('en-AE', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                  .
                </p>
              </div>

              <form onSubmit={accept} className="space-y-3 p-6">
                <div>
                  <label className="label" htmlFor="invite-name">
                    Your full name
                  </label>
                  <div className="relative">
                    <UserRound
                      size={15}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
                    />
                    <input
                      id="invite-name"
                      required
                      minLength={2}
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      className="input !pl-9"
                      autoComplete="name"
                      placeholder="Alex Morgan"
                    />
                  </div>
                </div>

                <div>
                  <label className="label" htmlFor="invite-email">
                    Email
                  </label>
                  <div className="relative">
                    <Mail
                      size={15}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
                    />
                    <input
                      id="invite-email"
                      value={info.email}
                      readOnly
                      className="input !pl-9 bg-cream text-ink-muted"
                    />
                  </div>
                </div>

                <div>
                  <label className="label" htmlFor="invite-phone">
                    Phone <span className="font-normal">(optional)</span>
                  </label>
                  <input
                    id="invite-phone"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    className="input"
                    autoComplete="tel"
                    placeholder="+971 50 000 0000"
                  />
                </div>

                <div>
                  <label className="label" htmlFor="invite-password">
                    Password
                  </label>
                  <div className="relative">
                    <Lock
                      size={15}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
                    />
                    <input
                      id="invite-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      className="input !pl-9 !pr-10"
                      autoComplete="new-password"
                      placeholder="At least 8 characters"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="label" htmlFor="invite-confirm">
                    Confirm password
                  </label>
                  <input
                    id="invite-confirm"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={confirm}
                    onChange={(event) => setConfirm(event.target.value)}
                    className="input"
                    autoComplete="new-password"
                  />
                </div>

                {error && (
                  <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[0.75rem] text-red-700">
                    {error}
                  </p>
                )}

                <button type="submit" disabled={submitting} className="btn btn-brand w-full">
                  {submitting ? <Spinner className="text-white" /> : <CheckCircle2 size={15} />}
                  {submitting ? 'Joining…' : `Join ${info.agency.name}`}
                  {!submitting && <ArrowRight size={15} />}
                </button>

                <p className="flex items-start gap-1.5 text-[0.64rem] leading-5 text-ink-muted">
                  <ShieldCheck size={12} className="mt-0.5 shrink-0 text-brand-dark" />
                  Your account only sees this agency&apos;s leads, viewings and listings.
                </p>
              </form>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
