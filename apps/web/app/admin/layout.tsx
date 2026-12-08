'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Building2,
  History,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { Logo } from '@/components/logo';
import { Spinner } from '@/components/ui';
import { SessionProvider, useSession } from '@/components/dashboard/session';
import type { Session } from '@/lib/types';

const NAV = [
  { href: '/admin', label: 'Overview', icon: LayoutDashboard },
  { href: '/admin/agencies', label: 'Agencies', icon: Building2 },
  { href: '/admin/users', label: 'Users', icon: Users },
  { href: '/admin/tickets', label: 'Support', icon: LifeBuoy },
  { href: '/admin/audit', label: 'Audit', icon: History },
  { href: '/admin/account', label: 'Account', icon: ShieldCheck },
];

const TITLES: Array<{ match: (path: string) => boolean; title: string; subtitle?: string }> = [
  { match: (path) => path === '/admin', title: 'Platform overview', subtitle: 'Agencies, adoption and health' },
  { match: (path) => /^\/admin\/agencies\/.+/.test(path), title: 'Agency detail', subtitle: 'Account, team and audit' },
  { match: (path) => path === '/admin/agencies', title: 'Agencies', subtitle: 'Approve, suspend and manage plans' },
  { match: (path) => path === '/admin/users', title: 'Users', subtitle: 'Everyone across the platform' },
  { match: (path) => path === '/admin/tickets', title: 'Support', subtitle: 'Escalations raised by agencies' },
  { match: (path) => path === '/admin/audit', title: 'Audit trail', subtitle: 'Platform-wide activity' },
  { match: (path) => path === '/admin/account', title: 'Account', subtitle: 'Your platform admin sign-in' },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const response = await fetch('/api/auth/me', { cache: 'no-store' });
        if (!response.ok) {
          router.replace('/login');
          return;
        }
        const data = (await response.json()) as Session;
        if (!active) return;
        if (data.user.role !== 'PLATFORM_ADMIN') {
          router.replace(data.user.role === 'CLIENT' ? '/buyer' : '/dashboard');
          return;
        }
        setSession(data);
      } catch {
        router.replace('/login');
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [router]);

  if (loading || !session) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#040B10]">
        <Logo light />
        <Spinner className="text-emerald-300" />
        <p className="text-xs font-medium text-white/40">Opening the platform console…</p>
      </div>
    );
  }

  return (
    <SessionProvider session={session}>
      <AdminShell>{children}</AdminShell>
    </SessionProvider>
  );
}

function AdminShell({ children }: { children: ReactNode }) {
  const { user } = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const meta = TITLES.find((entry) => entry.match(pathname)) ?? {
    title: 'Admin console',
    subtitle: undefined,
  };

  async function signOut() {
    setSigningOut(true);
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/login');
  }

  const initials = user.name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen bg-[#F4F1EA]">
      {mobileOpen && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-ink/50 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[252px] flex-col bg-[#040B10] text-white transition-transform duration-200 lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <div className="flex items-center gap-2">
            <Logo light />
            <span className="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-1.5 py-0.5 text-[0.5rem] font-bold uppercase tracking-[0.1em] text-emerald-300">
              Admin
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="grid h-8 w-8 place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close navigation"
          >
            <X size={17} />
          </button>
        </div>

        <div className="px-4 pt-4">
          <div className="rounded-xl border border-emerald-400/15 bg-emerald-400/[0.06] p-3">
            <p className="flex items-center gap-1.5 text-[0.62rem] font-bold uppercase tracking-[0.12em] text-emerald-300">
              <ShieldCheck size={11} /> Platform admin
            </p>
            <p className="mt-1 text-[0.64rem] leading-4 text-white/45">
              Cross-agency controls. Lead content stays inside each agency.
            </p>
          </div>
        </div>

        <nav className="mt-4 flex-1 overflow-y-auto px-3 pb-4">
          <p className="px-3 pb-1.5 text-[0.58rem] font-bold uppercase tracking-[0.16em] text-white/30">
            Console
          </p>
          <div className="space-y-0.5">
            {NAV.map((item) => {
              const active =
                item.href === '/admin' ? pathname === '/admin' : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-[0.78rem] font-medium transition-colors ${
                    active
                      ? 'bg-white/[0.09] text-white'
                      : 'text-white/55 hover:bg-white/[0.05] hover:text-white'
                  }`}
                >
                  <item.icon
                    size={16}
                    strokeWidth={1.9}
                    className={active ? 'text-emerald-300' : ''}
                  />
                  {item.label}
                  {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-emerald-300" />}
                </Link>
              );
            })}
          </div>

          <div className="mt-5 border-t border-white/10 pt-4">
            <Link
              href="/admin/account"
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[0.78rem] font-medium text-white/40 transition-colors hover:bg-white/[0.05] hover:text-white/80"
            >
              <ShieldCheck size={15} strokeWidth={1.9} /> Account & password
            </Link>
          </div>
        </nav>

        <div className="border-t border-white/10 p-3">
          <div className="flex items-center gap-2.5 rounded-lg px-2 py-2">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-emerald-500 text-[0.62rem] font-bold text-white">
              {initials}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[0.74rem] font-semibold">{user.name}</p>
              <p className="truncate text-[0.58rem] text-white/40">Platform admin</p>
            </div>
            <button
              type="button"
              onClick={() => void signOut()}
              disabled={signingOut}
              className="grid h-8 w-8 place-items-center rounded-full text-white/45 transition-colors hover:bg-white/10 hover:text-white"
              aria-label="Sign out"
            >
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </aside>

      <div className="lg:pl-[252px]">
        <header className="sticky top-0 z-30 border-b border-line/70 bg-cream/85 backdrop-blur-xl">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="grid h-9 w-9 place-items-center rounded-full border border-line bg-white text-ink lg:hidden"
              aria-label="Open navigation"
            >
              <Menu size={17} />
            </button>
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-[1.02rem] font-bold leading-tight text-ink">{meta.title}</h1>
              {meta.subtitle && (
                <p className="hidden truncate text-[0.68rem] text-ink-muted sm:block">{meta.subtitle}</p>
              )}
            </div>
            <Link
              href="/"
              target="_blank"
              className="hidden rounded-full border border-line bg-white px-3 py-1.5 text-[0.68rem] font-semibold text-ink-muted transition-colors hover:text-ink sm:block"
            >
              Public site
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1420px] px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
          {children}
        </main>
      </div>
    </div>
  );
}
