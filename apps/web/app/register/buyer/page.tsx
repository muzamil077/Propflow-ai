'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  CalendarCheck,
  Check,
  Eye,
  EyeOff,
  Heart,
  Lock,
  Mail,
  Phone,
  Search,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { Logo } from '@/components/logo';
import { Spinner } from '@/components/ui';
import { api } from '@/lib/api';

export default function BuyerRegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirm: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function register(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (form.password !== form.confirm) {
      setError('The two passwords do not match.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await api('/auth/buyer/register', {
        method: 'POST',
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim() || undefined,
          password: form.password,
        }),
      });
      router.push('/buyer');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The account could not be created.');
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
              <Heart size={11} /> Your property search, in one place
            </span>
            <h1 className="mt-5 text-4xl font-bold leading-[1.05] tracking-[-0.04em] xl:text-[3.1rem]">
              Find a home.
              <span className="display italic text-emerald-300"> Keep every detail.</span>
            </h1>
            <p className="mt-5 text-[0.95rem] leading-7 text-white/60">
              Save the homes you love, revisit every enquiry and keep your viewings and search
              alerts together — free, and separate from any agency workspace.
            </p>

            <div className="mt-8 space-y-3.5">
              {[
                {
                  icon: Heart,
                  text: 'Save homes and shortlist them later',
                },
                {
                  icon: Search,
                  text: 'See every enquiry you sent to any agency',
                },
                {
                  icon: CalendarCheck,
                  text: 'Track upcoming viewings and manage them',
                },
                {
                  icon: Bell,
                  text: 'Keep saved searches and email alerts in one place',
                },
              ].map((item) => (
                <p
                  key={item.text}
                  className="flex items-start gap-2.5 text-[0.83rem] text-white/70"
                >
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand/20 text-emerald-300">
                    <item.icon size={11} />
                  </span>
                  {item.text}
                </p>
              ))}
            </div>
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
            <ArrowLeft size={14} /> Back to the marketplace
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center px-5 py-8 lg:px-10">
          <div className="w-full max-w-[460px]">
            <p className="eyebrow">Buyer account</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink">
              Save homes and track your search
            </h2>
            <p className="mt-1.5 text-[0.82rem] leading-6 text-ink-muted">
              This is a buyer account, not an agency workspace. It only shows your own saved homes,
              enquiries, viewings and searches.
            </p>

            <form onSubmit={register} className="mt-5 space-y-3">
              <div>
                <label className="label" htmlFor="buyer-name">
                  Your name
                </label>
                <div className="relative">
                  <UserRound
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
                  />
                  <input
                    id="buyer-name"
                    required
                    minLength={2}
                    value={form.name}
                    onChange={(event) => setForm({ ...form, name: event.target.value })}
                    className="input !pl-9"
                    autoComplete="name"
                    placeholder="Aisha Al Nuaimi"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="buyer-email">
                    Email
                  </label>
                  <div className="relative">
                    <Mail
                      size={15}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
                    />
                    <input
                      id="buyer-email"
                      type="email"
                      required
                      value={form.email}
                      onChange={(event) => setForm({ ...form, email: event.target.value })}
                      className="input !pl-9"
                      autoComplete="email"
                      placeholder="you@example.com"
                    />
                  </div>
                </div>
                <div>
                  <label className="label" htmlFor="buyer-phone">
                    Phone <span className="font-normal">(optional)</span>
                  </label>
                  <div className="relative">
                    <Phone
                      size={15}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
                    />
                    <input
                      id="buyer-phone"
                      value={form.phone}
                      onChange={(event) => setForm({ ...form, phone: event.target.value })}
                      className="input !pl-9"
                      autoComplete="tel"
                      placeholder="+971 50 000 0000"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="label" htmlFor="buyer-password">
                  Password
                </label>
                <div className="relative">
                  <Lock
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
                  />
                  <input
                    id="buyer-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={form.password}
                    onChange={(event) => setForm({ ...form, password: event.target.value })}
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
                <label className="label" htmlFor="buyer-confirm">
                  Confirm password
                </label>
                <input
                  id="buyer-confirm"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={form.confirm}
                  onChange={(event) => setForm({ ...form, confirm: event.target.value })}
                  className="input"
                  autoComplete="new-password"
                />
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-line bg-white px-3 py-3">
                <input
                  type="checkbox"
                  required
                  checked={accepted}
                  onChange={(event) => setAccepted(event.target.checked)}
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-[#0E9F6E]"
                />
                <span className="text-[0.68rem] leading-5 text-ink-soft">
                  I agree to the terms and privacy policy. I understand this is a buyer account and
                  does not create an agency.
                </span>
              </label>

              {error && (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[0.75rem] text-red-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting || !accepted}
                className="btn btn-brand w-full"
              >
                {submitting ? <Spinner className="text-white" /> : null}
                {submitting ? 'Creating your account…' : 'Create buyer account'}
                {!submitting && <ArrowRight size={15} />}
              </button>

              <p className="flex items-start gap-1.5 text-[0.64rem] leading-5 text-ink-muted">
                <ShieldCheck size={12} className="mt-0.5 shrink-0 text-brand-dark" />
                Free. Your details are only shared with an agency when you send that agency an
                enquiry or start a chat.
              </p>
            </form>

            <p className="mt-4 text-center text-[0.72rem] text-ink-muted">
              Already have an account?{' '}
              <Link href="/login" className="font-semibold text-brand-dark hover:underline">
                Sign in
              </Link>
            </p>
            <p className="mt-1.5 text-center text-[0.72rem] text-ink-muted">
              Work for an agency?{' '}
              <Link href="/register" className="font-semibold text-brand-dark hover:underline">
                Create an agency account
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
