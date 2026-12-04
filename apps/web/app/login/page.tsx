'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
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

const DEMO_PASSWORD = 'Demo1234!';

const ACCOUNTS: Array<{
  email: string;
  name: string;
  role: string;
  label: string;
  group: string;
  accent: string;
}> = [
  {
    email: 'admin@propflow.ai',
    name: 'Layla Hassan',
    role: 'Platform admin',
    label: 'PropFlow platform',
    group: 'Platform',
    accent: '#0B1B26',
  },
  {
    email: 'owner@marinaandco.ae',
    name: 'Rashid Al Mansoori',
    role: 'Agency owner',
    label: 'Marina & Co.',
    group: 'Marina & Co.',
    accent: '#0E9F6E',
  },
  {
    email: 'manager@marinaandco.ae',
    name: 'Nadia Rahman',
    role: 'Sales manager',
    label: 'Marina & Co.',
    group: 'Marina & Co.',
    accent: '#0E9F6E',
  },
  {
    email: 'sarah@marinaandco.ae',
    name: 'Sarah Thompson',
    role: 'Senior agent',
    label: 'Marina & Co.',
    group: 'Marina & Co.',
    accent: '#0E9F6E',
  },
  {
    email: 'owner@palmgate.ae',
    name: 'Omar Al Farsi',
    role: 'Agency owner',
    label: 'Palm Gate Properties',
    group: 'Palm Gate',
    accent: '#0B6E69',
  },
  {
    email: 'manager@palmgate.ae',
    name: 'Mariam Al Qasimi',
    role: 'Sales manager',
    label: 'Palm Gate Properties',
    group: 'Palm Gate',
    accent: '#0B6E69',
  },
  {
    email: 'fatima@palmgate.ae',
    name: 'Fatima Al Marri',
    role: 'Senior agent',
    label: 'Palm Gate Properties',
    group: 'Palm Gate',
    accent: '#0B6E69',
  },
  {
    email: 'owner@jvchomes.ae',
    name: 'Rohit Malhotra',
    role: 'Agency owner',
    label: 'JVC Homes (pending)',
    group: 'JVC Homes',
    accent: '#B45309',
  },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('manager@marinaandco.ae');
  const [password, setPassword] = useState(DEMO_PASSWORD);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signIn(nextEmail = email, nextPassword = password) {
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: nextEmail, password: nextPassword }),
      });
      const data = (await response.json()) as Session & { message?: string };
      if (!response.ok) {
        throw new Error(
          typeof data.message === 'string' ? data.message : 'Incorrect email or password.',
        );
      }
      const requested = new URLSearchParams(window.location.search).get('next');
      const fallback = data.user.role === 'PLATFORM_ADMIN' ? '/admin' : '/dashboard';
      const destination =
        requested &&
        (data.user.role === 'PLATFORM_ADMIN'
          ? requested.startsWith('/admin')
          : requested.startsWith('/dashboard'))
          ? requested
          : fallback;
      router.push(destination);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not sign in.');
      setSubmitting(false);
    }
  }

  const selected = ACCOUNTS.find((account) => account.email === email);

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
              <Sparkles size={11} /> Interactive demo
            </span>
            <h1 className="mt-5 text-4xl font-bold leading-[1.05] tracking-[-0.04em] xl:text-[3.2rem]">
              The whole lead journey,
              <span className="display italic text-emerald-300"> already running.</span>
            </h1>
            <p className="mt-5 text-[0.95rem] leading-7 text-white/60">
              Sign in as a Dubai agency owner, manager, agent or the platform admin. Every account
              shares the same seeded data and demo password.
            </p>

            <div className="mt-8 space-y-3.5">
              {[
                '23 seeded leads with full AI transcripts and scores',
                '10 viewings, 4 follow-up sequences and consent history',
                'Agency-scoped data — Palm Gate never sees Marina leads',
                'Platform admin approval flow for a pending agency',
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
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand text-white">
                  <Building2 size={16} />
                </span>
                <div>
                  <p className="text-[0.75rem] font-bold">Marina & Co. · today</p>
                  <p className="text-[0.62rem] text-white/50">AI activity is up 18% week on week</p>
                </div>
              </div>
              <span className="badge bg-emerald-400/15 text-emerald-300">Live</span>
            </div>
            <div className="mt-4 flex items-end gap-1">
              {[28, 42, 36, 54, 46, 68, 60, 82, 72, 88, 66, 94].map((height, index) => (
                <span
                  key={index}
                  className="flex-1 rounded-sm bg-brand/70"
                  style={{ height: `${height * 0.42}px` }}
                />
              ))}
            </div>
            <p className="mt-3 text-[0.64rem] text-white/40">
              Seeded demo metrics · fictional agencies and listings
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
          <div className="w-full max-w-[440px]">
            <p className="eyebrow">Demo sign in</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink">
              Choose an account to explore
            </h2>
            <p className="mt-1.5 text-[0.82rem] leading-6 text-ink-muted">
              Click any demo account to fill the form, then sign in. The password is the same for
              all accounts.
            </p>

            <div className="mt-5 max-h-[286px] space-y-4 overflow-y-auto pr-1">
              {['Platform', 'Marina & Co.', 'Palm Gate', 'JVC Homes'].map((group) => {
                const accounts = ACCOUNTS.filter((account) => account.group === group);
                if (accounts.length === 0) return null;
                return (
                  <div key={group}>
                    <p className="mb-1.5 text-[0.62rem] font-bold uppercase tracking-[0.14em] text-ink-muted">
                      {group}
                    </p>
                    <div className="space-y-1.5">
                      {accounts.map((account) => {
                        const active = account.email === email;
                        return (
                          <button
                            key={account.email}
                            type="button"
                            onClick={() => {
                              setEmail(account.email);
                              setPassword(DEMO_PASSWORD);
                              setError(null);
                            }}
                            className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                              active
                                ? 'border-brand bg-brand-soft/60'
                                : 'border-line bg-white hover:border-brand/40'
                            }`}
                          >
                            <span
                              className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-[0.62rem] font-extrabold text-white"
                              style={{ backgroundColor: account.accent }}
                            >
                              {account.name
                                .split(' ')
                                .map((part) => part[0])
                                .join('')
                                .slice(0, 2)}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[0.78rem] font-bold text-ink">
                                {account.name}
                                <span className="ml-1.5 font-medium text-ink-muted">
                                  · {account.role}
                                </span>
                              </span>
                              <span className="block truncate text-[0.66rem] text-ink-muted">
                                {account.email}
                              </span>
                            </span>
                            {active && <Check size={15} className="shrink-0 text-brand-dark" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                void signIn();
              }}
              className="mt-5 space-y-3 border-t border-line/70 pt-5"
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
                {submitting
                  ? 'Signing in…'
                  : selected
                    ? `Sign in as ${selected.name.split(' ')[0]}`
                    : 'Sign in'}
                {!submitting && <ArrowRight size={15} />}
              </button>
            </form>

            <p className="mt-4 text-center text-[0.72rem] text-ink-muted">
              New agency?{' '}
              <Link href="/register" className="font-semibold text-brand-dark hover:underline">
                Create an account
              </Link>
            </p>

            <div className="mt-4 flex items-start gap-2 rounded-xl bg-sand/70 px-3.5 py-3">
              <ShieldCheck size={14} className="mt-0.5 shrink-0 text-brand-dark" />
              <p className="text-[0.66rem] leading-5 text-ink-muted">
                Demo environment with fictional data. Sessions use an httpOnly cookie. JVC Homes is
                pending approval — its owner sees the dashboard but not a public microsite.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
