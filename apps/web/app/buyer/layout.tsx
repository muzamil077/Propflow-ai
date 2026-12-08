'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ArrowRight,
  Bell,
  CalendarCheck,
  Heart,
  Home,
  Inbox,
  LogOut,
  Menu,
  RefreshCw,
  Search,
  UserRound,
  X,
} from 'lucide-react';
import { Logo } from '@/components/logo';
import { PublicFooter } from '@/components/public-footer';
import { Spinner } from '@/components/ui';
import { BuyerSessionProvider, useBuyerSession } from '@/components/buyer/session';
import { initials } from '@/lib/format';
import type { Session } from '@/lib/types';

const NAV = [
  { href: '/buyer', label: 'Overview', icon: Home },
  { href: '/buyer/saved-homes', label: 'Saved homes', icon: Heart },
  { href: '/buyer/enquiries', label: 'Enquiries', icon: Inbox },
  { href: '/buyer/viewings', label: 'Viewings', icon: CalendarCheck },
  { href: '/buyer/saved-searches', label: 'Saved searches', icon: Bell },
];

export default function BuyerLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    let redirecting = false;
    setLoading(true);
    setError(null);

    async function load() {
      try {
        const response = await fetch('/api/auth/me', { cache: 'no-store' });
        if (!active) return;
        if (response.status === 401 || response.status === 403) {
          redirecting = true;
          router.replace('/login?next=%2Fbuyer');
          return;
        }
        if (!response.ok) {
          setError('The portal could not verify your account just now. This is usually temporary.');
          return;
        }
        const data = (await response.json()) as Session;
        if (!active) return;
        if (data.user.role === 'PLATFORM_ADMIN') {
          redirecting = true;
          router.replace('/admin');
          return;
        }
        if (data.user.role !== 'CLIENT') {
          redirecting = true;
          router.replace('/dashboard');
          return;
        }
        setSession(data);
      } catch {
        if (active) {
          setError('We could not reach PropFlow. Check your connection and try again.');
        }
      } finally {
        if (active && !redirecting) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [router, attempt]);

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-cream">
        <Logo />
        <Spinner className="text-brand" />
        <p className="text-xs font-medium text-ink-muted">Opening your buyer portal…</p>
      </div>
    );
  }

  if (error || !session) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-cream px-6 text-center">
        <Logo />
        <div className="w-full max-w-sm rounded-2xl border border-line bg-white p-6 shadow-sm">
          <p className="text-sm font-bold text-ink">We couldn’t open your buyer portal</p>
          <p className="mt-2 text-xs leading-5 text-ink-muted">
            {error ?? 'Something interrupted the request. Please try again.'}
          </p>
          <button
            type="button"
            onClick={() => setAttempt((current) => current + 1)}
            className="btn btn-brand mt-4 w-full"
          >
            <RefreshCw size={14} /> Try again
          </button>
          <Link
            href="/"
            className="mt-3 inline-block text-[0.7rem] font-semibold text-ink-muted hover:text-ink"
          >
            Back to the marketplace
          </Link>
        </div>
      </div>
    );
  }

  return (
    <BuyerSessionProvider session={session}>
      <BuyerShell>{children}</BuyerShell>
    </BuyerSessionProvider>
  );
}

function BuyerShell({ children }: { children: ReactNode }) {
  const { session } = useBuyerSession();
  const { user } = session;
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  async function signOut() {
    setSigningOut(true);
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => null);
    window.location.assign('/login');
  }

  const activeFor = (href: string) =>
    href === '/buyer' ? pathname === '/buyer' : pathname.startsWith(href);

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F4EF]">
      <header className="sticky top-0 z-40 border-b border-line/70 bg-white/95 backdrop-blur-xl">
        <div className="container-pf flex h-[70px] items-center gap-5">
          <Logo />

          <nav className="hidden flex-1 items-center gap-1 lg:flex" aria-label="Buyer portal">
            {NAV.map((item) => {
              const active = activeFor(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[0.78rem] font-semibold transition-colors ${
                    active
                      ? 'bg-brand-soft text-brand-dark'
                      : 'text-ink-soft hover:bg-cream hover:text-ink'
                  }`}
                >
                  <item.icon size={14} strokeWidth={2} />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="ms-auto flex items-center gap-2">
            <Link
              href="/properties"
              className="hidden items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-[0.72rem] font-semibold text-ink-soft transition-colors hover:border-brand/40 hover:text-brand-dark sm:inline-flex"
            >
              <Search size={13} /> Browse homes
            </Link>

            <Link
              href="/buyer/account"
              className={`flex items-center gap-2 rounded-full border px-2 py-1.5 pe-3 transition-colors ${
                pathname === '/buyer/account'
                  ? 'border-brand/40 bg-brand-soft'
                  : 'border-line hover:border-brand/40'
              }`}
            >
              <span className="grid h-7 w-7 place-items-center rounded-full bg-ink text-[0.6rem] font-bold text-white">
                {initials(user.name)}
              </span>
              <span className="hidden max-w-[110px] truncate text-[0.72rem] font-semibold text-ink sm:block">
                {user.name.split(' ')[0]}
              </span>
            </Link>

            <button
              type="button"
              onClick={() => void signOut()}
              disabled={signingOut}
              className="hidden h-8 w-8 place-items-center rounded-full text-ink-muted transition-colors hover:bg-cream hover:text-ink lg:grid"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut size={15} />
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="grid h-9 w-9 place-items-center rounded-full border border-line bg-white text-ink lg:hidden"
              aria-label="Open buyer navigation"
            >
              <Menu size={17} />
            </button>
          </div>
        </div>
      </header>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-ink/40 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          />
          <div className="absolute inset-y-0 end-0 flex w-[290px] flex-col bg-white shadow-lift">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <Logo />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="grid h-8 w-8 place-items-center rounded-full text-ink-muted hover:bg-cream hover:text-ink"
                aria-label="Close navigation"
              >
                <X size={17} />
              </button>
            </div>

            <div className="flex items-center gap-3 border-b border-line bg-cream/60 px-5 py-4">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-ink text-[0.65rem] font-bold text-white">
                {initials(user.name)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[0.8rem] font-bold text-ink">{user.name}</p>
                <p className="truncate text-[0.65rem] text-ink-muted">{user.email}</p>
              </div>
            </div>

            <nav className="flex-1 space-y-1 overflow-y-auto p-3">
              {[...NAV, { href: '/buyer/account', label: 'Account', icon: UserRound }].map(
                (item) => {
                  const active = activeFor(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[0.8rem] font-semibold ${
                        active
                          ? 'bg-brand-soft text-brand-dark'
                          : 'text-ink-soft hover:bg-cream hover:text-ink'
                      }`}
                    >
                      <item.icon size={16} />
                      {item.label}
                      {active && <span className="ms-auto h-1.5 w-1.5 rounded-full bg-brand" />}
                    </Link>
                  );
                },
              )}
              <Link
                href="/properties"
                className="mt-2 flex items-center gap-2.5 rounded-xl bg-ink px-3 py-2.5 text-[0.8rem] font-semibold text-white"
              >
                <Search size={16} /> Browse homes
                <ArrowRight size={14} className="ms-auto" />
              </Link>
            </nav>

            <div className="border-t border-line p-3">
              <button
                type="button"
                onClick={() => void signOut()}
                disabled={signingOut}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[0.8rem] font-semibold text-ink-soft hover:bg-cream hover:text-ink"
              >
                <LogOut size={16} /> Sign out
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="container-pf flex-1 py-8 lg:py-10">{children}</main>
      <PublicFooter />
    </div>
  );
}
