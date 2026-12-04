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
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  UserRound,
} from 'lucide-react';
import { Logo } from '@/components/logo';
import { Spinner } from '@/components/ui';
import { api } from '@/lib/api';

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    agencyName: '',
    name: '',
    email: '',
    phone: '',
    city: 'Dubai',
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
      await api('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          agencyName: form.agencyName.trim(),
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim() || undefined,
          city: form.city.trim() || undefined,
          password: form.password,
        }),
      });
      router.push('/dashboard');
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
              <Sparkles size={11} /> 14-day agency trial
            </span>
            <h1 className="mt-5 text-4xl font-bold leading-[1.05] tracking-[-0.04em] xl:text-[3.1rem]">
              Your agency,
              <span className="display italic text-emerald-300"> AI-ready in minutes.</span>
            </h1>
            <p className="mt-5 text-[0.95rem] leading-7 text-white/60">
              Bring your own Dubai listings, invite your agents and let the AI answer buyers with
              verified facts only. Human agents stay in control of every deal.
            </p>

            <div className="mt-8 space-y-3.5">
              {[
                'Marketplace microsite and property pages included',
                'Deterministic AI grounded in your live listings',
                'Lead scoring, viewings and consent-aware follow-up',
                'Your agency starts pending review — data stays private',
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
        </div>
      </aside>

      <main className="flex flex-col">
        <div className="flex items-center justify-between border-b border-line/70 px-5 py-4 lg:justify-end lg:border-0 lg:px-10 lg:py-6">
          <div className="lg:hidden">
            <Logo />
          </div>
          <Link
            href="/for-agencies"
            className="flex items-center gap-1.5 text-[0.75rem] font-semibold text-ink-muted hover:text-ink"
          >
            <ArrowLeft size={14} /> Back to overview
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center px-5 py-8 lg:px-10">
          <div className="w-full max-w-[480px]">
            <p className="eyebrow">Create your agency</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink">
              Start with a private workspace
            </h2>
            <p className="mt-1.5 text-[0.82rem] leading-6 text-ink-muted">
              Your dashboard is ready immediately. Listings and your public microsite stay hidden
              until the PropFlow team approves the account.
            </p>

            <form onSubmit={register} className="mt-5 space-y-3">
              <div>
                <label className="label" htmlFor="register-agency">
                  Agency name
                </label>
                <div className="relative">
                  <Building2
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
                  />
                  <input
                    id="register-agency"
                    required
                    minLength={2}
                    value={form.agencyName}
                    onChange={(event) => setForm({ ...form, agencyName: event.target.value })}
                    className="input !pl-9"
                    autoComplete="organization"
                    placeholder="Marina & Co."
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="register-name">
                    Your name
                  </label>
                  <div className="relative">
                    <UserRound
                      size={15}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
                    />
                    <input
                      id="register-name"
                      required
                      minLength={2}
                      value={form.name}
                      onChange={(event) => setForm({ ...form, name: event.target.value })}
                      className="input !pl-9"
                      autoComplete="name"
                    />
                  </div>
                </div>
                <div>
                  <label className="label" htmlFor="register-city">
                    City
                  </label>
                  <div className="relative">
                    <MapPin
                      size={15}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
                    />
                    <input
                      id="register-city"
                      value={form.city}
                      onChange={(event) => setForm({ ...form, city: event.target.value })}
                      className="input !pl-9"
                      autoComplete="address-level2"
                    />
                  </div>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="register-email">
                    Work email
                  </label>
                  <div className="relative">
                    <Mail
                      size={15}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
                    />
                    <input
                      id="register-email"
                      type="email"
                      required
                      value={form.email}
                      onChange={(event) => setForm({ ...form, email: event.target.value })}
                      className="input !pl-9"
                      autoComplete="email"
                      placeholder="you@agency.ae"
                    />
                  </div>
                </div>
                <div>
                  <label className="label" htmlFor="register-phone">
                    Phone <span className="font-normal">(optional)</span>
                  </label>
                  <div className="relative">
                    <Phone
                      size={15}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
                    />
                    <input
                      id="register-phone"
                      value={form.phone}
                      onChange={(event) => setForm({ ...form, phone: event.target.value })}
                      className="input !pl-9"
                      autoComplete="tel"
                      placeholder="+971 4 000 0000"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="label" htmlFor="register-password">
                  Password
                </label>
                <div className="relative">
                  <Lock
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
                  />
                  <input
                    id="register-password"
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
                <label className="label" htmlFor="register-confirm">
                  Confirm password
                </label>
                <input
                  id="register-confirm"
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
                  I agree to the demo terms and privacy policy. I understand this is a fictional
                  demo environment and my agency will be reviewed before it is published.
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
                {submitting ? 'Creating your agency…' : 'Create agency account'}
                {!submitting && <ArrowRight size={15} />}
              </button>

              <p className="flex items-start gap-1.5 text-[0.64rem] leading-5 text-ink-muted">
                <ShieldCheck size={12} className="mt-0.5 shrink-0 text-brand-dark" />
                No card required. You can explore the dashboard while approval is pending.
              </p>
            </form>

            <p className="mt-4 text-center text-[0.72rem] text-ink-muted">
              Already have an account?{' '}
              <Link href="/login" className="font-semibold text-brand-dark hover:underline">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
