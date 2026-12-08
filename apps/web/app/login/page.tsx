'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Logo } from '@/components/logo';
import { Spinner } from '@/components/ui';
import type { Session } from '@/lib/types';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signIn() {
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = (await response.json()) as Session & { message?: string };
      if (!response.ok) {
        throw new Error(
          typeof data.message === 'string' ? data.message : 'Incorrect email or password.',
        );
      }
      const requested = new URLSearchParams(window.location.search).get('next');
      const safeRequested =
        requested &&
        requested.startsWith('/') &&
        !requested.startsWith('//') &&
        !requested.startsWith('/login')
          ? requested
          : null;
      let destination: string;
      if (data.user.role === 'PLATFORM_ADMIN') {
        destination = safeRequested?.startsWith('/admin') ? safeRequested : '/admin';
      } else if (data.user.role === 'CLIENT') {
        destination =
          safeRequested &&
          !safeRequested.startsWith('/dashboard') &&
          !safeRequested.startsWith('/admin')
            ? safeRequested
            : '/buyer';
      } else {
        destination = safeRequested?.startsWith('/dashboard') ? safeRequested : '/dashboard';
      }
      router.push(destination);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not sign in.');
      setSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-screen bg-cream lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-ink text-white lg:flex lg:flex-col">
        <div className="absolute inset-0 bg-grain opacity-25" />
        <div className="absolute -left-24 top-1/3 h-80 w-80 rounded-full bg-brand/20 blur-3xl" />
        <div className="absolute -right-20 bottom-0 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl" />

        <div className="relative flex flex-1 flex-col p-10 xl:p-14">
          <Logo light />

          <div className="mt-16 max-w-md">
            <span className="badge bg-white/10 text-emerald-200">
              <Sparkles size={11} /> Agency workspace & buyer portal
            </span>
            <h1 className="mt-5 text-4xl font-bold leading-[1.05] tracking-[-0.04em] xl:text-[3.2rem]">
              Every lead answered.
              <span className="display italic text-emerald-300"> Every viewing booked.</span>
            </h1>
            <p className="mt-5 text-[0.95rem] leading-7 text-white/60">
              Sign in to manage your agency’s leads, AI conversations, viewings and follow-ups —
              with role-based access for owners, managers and agents.
            </p>

            <div className="mt-8 space-y-3.5">
              {[
                'AI replies grounded in your live listings',
                'Leads qualified, scored and assigned automatically',
                'Viewings booked against real agent availability',
                'Agency-scoped data — one team never sees another',
              ].map((item) => (
                <p key={item} className="flex items-start gap-2.5 text-[0.83rem] text-white/70">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand/20 text-emerald-300">
                    <Check size={11} />
                  </span>
                  {item}
                </p>
              ))}
            </div>
          </div>

          <div className="relative mt-auto rounded-2xl border border-white/10 bg-white/[0.05] p-5 backdrop-blur">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand text-white">
                <ShieldCheck size={16} />
              </span>
              <div>
                <p className="text-[0.75rem] font-bold">Secure, agency-scoped access</p>
                <p className="text-[0.62rem] text-white/50">
                  httpOnly sessions · role-based permissions
                </p>
              </div>
            </div>
            <p className="mt-3 text-[0.68rem] leading-5 text-white/50">
              Your team only sees its own leads, conversations and listings. Platform admins
              handle agency approvals and audit activity.
            </p>
          </div>
        </div>
      </aside>

      <main className="flex flex-col">
        <div className="flex items-center justify-between border-b border-line/70 px-5 py-4 lg:justify-end lg:border-0 lg:px-10 lg:py-6">
          <div className="lg:hidden">
            <Logo />
          </div>
          <Link
            href="/"
            className="flex items-center gap-1.5 text-[0.75rem] font-semibold text-ink-muted hover:text-ink"
          >
            <ArrowLeft size={14} /> Back to site
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center px-5 py-8 lg:px-10">
          <div className="w-full max-w-[420px]">
            <p className="eyebrow">Welcome back</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink">
              Sign in to PropFlow
            </h2>
            <p className="mt-1.5 text-[0.82rem] leading-6 text-ink-muted">
              Use the email and password for your PropFlow account.
            </p>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                void signIn();
              }}
              className="mt-6 space-y-3"
            >
              <div>
                <label className="label" htmlFor="email">
                  Email
                </label>
                <div className="relative">
                  <Mail
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
                  />
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="input !pl-9"
                    autoComplete="email"
                    placeholder="you@agency.ae"
                  />
                </div>
              </div>
              <div>
                <label className="label" htmlFor="password">
                  Password
                </label>
                <div className="relative">
                  <Lock
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
                  />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="input !pl-9 !pr-10"
                    autoComplete="current-password"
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

              {error && (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[0.75rem] text-red-700">
                  {error}
                </p>
              )}

              <button type="submit" disabled={submitting} className="btn btn-brand w-full">
                {submitting ? <Spinner className="text-white" /> : null}
                {submitting ? 'Signing in…' : 'Sign in'}
                {!submitting && <ArrowRight size={15} />}
              </button>
            </form>

            <p className="mt-5 text-center text-[0.72rem] text-ink-muted">
              New agency?{' '}
              <Link href="/register" className="font-semibold text-brand-dark hover:underline">
                Create an agency account
              </Link>
            </p>
            <p className="mt-1.5 text-center text-[0.72rem] text-ink-muted">
              Looking for a home?{' '}
              <Link href="/register/buyer" className="font-semibold text-brand-dark hover:underline">
                Create a buyer account
              </Link>
            </p>
            <p className="mt-1.5 text-center text-[0.72rem] text-ink-muted">
              Joining a team? Open the invitation link your agency sent you.
            </p>

            <div className="mt-5 flex items-start gap-2 rounded-xl bg-sand/70 px-3.5 py-3">
              <ShieldCheck size={14} className="mt-0.5 shrink-0 text-brand-dark" />
              <p className="text-[0.66rem] leading-5 text-ink-muted">
                Protected by role-based access. Need help signing in? Contact your agency owner
                or the platform admin.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
