'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ArrowUpRight,
  BarChart3,
  BookOpen,
  Building2,
  CalendarCheck,
  Clock3,
  Home,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { Logo } from '@/components/logo';
import { Spinner } from '@/components/ui';
import { SessionProvider, useSession } from '@/components/dashboard/session';
import { NotificationBell } from '@/components/dashboard/notification-bell';
import type { Session } from '@/lib/types';

type NavItem = {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  roles?: string[];
  badge?: string;
};

const NAV: Array<{ section: string; items: NavItem[] }> = [
  {
    section: 'Workspace',
    items: [
      { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
      { href: '/dashboard/leads', label: 'Leads', icon: Inbox },
      { href: '/dashboard/viewings', label: 'Viewings', icon: CalendarCheck },
      {
        href: '/dashboard/follow-ups',
        label: 'Follow-ups',
        icon: Clock3,
        roles: ['AGENCY_OWNER', 'MANAGER'],
      },
      { href: '/dashboard/properties', label: 'Properties', icon: Building2 },
      { href: '/dashboard/owner-requests', label: 'Owner requests', icon: Home },
      { href: '/dashboard/knowledge', label: 'Knowledge', icon: BookOpen },
    ],
  },
  {
    section: 'Agency',
    items: [
      {
        href: '/dashboard/analytics',
        label: 'Analytics',
        icon: BarChart3,
        roles: ['AGENCY_OWNER', 'MANAGER'],
      },
      {
        href: '/dashboard/team',
        label: 'Team',
        icon: Users,
        roles: ['AGENCY_OWNER', 'MANAGER'],
      },
      {
        href: '/dashboard/settings',
        label: 'Settings',
        icon: Settings,
        roles: ['AGENCY_OWNER', 'MANAGER'],
      },
    ],
  },
];

const TITLES: Array<{ match: (path: string) => boolean; title: string; subtitle?: string }> = [
  {
    match: (path) => path === '/dashboard',
    title: 'Overview',
    subtitle: 'Your agency at a glance',
  },
  {
    match: (path) => /^\/dashboard\/leads\/.+/.test(path),
    title: 'Lead detail',
    subtitle: 'Conversation, score and next steps',
  },
  {
    match: (path) => path === '/dashboard/leads',
    title: 'Leads',
    subtitle: 'Every enquiry, scored and owned',
  },
  {
    match: (path) => path === '/dashboard/viewings',
    title: 'Viewings',
    subtitle: 'Upcoming and past appointments',
  },
  {
    match: (path) => path === '/dashboard/follow-ups',
    title: 'Follow-ups',
    subtitle: 'Consent-aware sequences and templates',
  },
  {
    match: (path) => path === '/dashboard/properties',
    title: 'Properties',
    subtitle: 'The live listing book',
  },
  {
    match: (path) => path === '/dashboard/owner-requests',
    title: 'Owner requests',
    subtitle: 'Valuation and rental requests routed to your agency',
  },
  {
    match: (path) => path === '/dashboard/knowledge',
    title: 'Knowledge',
    subtitle: 'What the AI is allowed to say',
  },
  {
    match: (path) => path === '/dashboard/analytics',
    title: 'Analytics',
    subtitle: 'Funnel, sources, agents and AI cost',
  },
  {
    match: (path) => path === '/dashboard/team',
    title: 'Team',
    subtitle: 'Members, roles and invitations',
  },
  {
    match: (path) => path === '/dashboard/settings',
    title: 'Settings',
    subtitle: 'Profile, guardrails and audit trail',
  },
];

function roleLabel(role: string) {
  return role.replaceAll('_', ' ').toLowerCase().replace(/^\w/, (letter) => letter.toUpperCase());
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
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
        if (data.user.role === 'PLATFORM_ADMIN') {
          router.replace('/admin');
          return;
        }
        if (data.user.role === 'CLIENT') {
          router.replace('/buyer');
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
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-cream">
        <Logo />
        <Spinner className="text-brand" />
        <p className="text-xs font-medium text-ink-muted">Opening your workspace…</p>
      </div>
    );
  }

  return (
    <SessionProvider session={session}>
      <DashboardShell>{children}</DashboardShell>
    </SessionProvider>
  );
}

function DashboardShell({ children }: { children: ReactNode }) {
  const { user, agency } = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const meta =
    TITLES.find((entry) => entry.match(pathname)) ?? {
      title: 'Workspace',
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
    <div className="min-h-screen bg-[#F6F4EF]">
      {mobileOpen && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-ink/40 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[252px] flex-col bg-ink text-white transition-transform duration-200 lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <Logo light />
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
          <div className="rounded-xl border border-white/10 bg-white/[0.05] p-3">
            <div className="flex items-center gap-2.5">
              <span
                className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-[0.68rem] font-extrabold text-white"
                style={{ backgroundColor: agency?.brandColor ?? '#0E9F6E' }}
              >
                {agency?.name
                  .split(' ')
                  .map((part) => part[0])
                  .join('')
                  .slice(0, 2) ?? 'PF'}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[0.78rem] font-bold">{agency?.name ?? 'PropFlow'}</p>
                <p className="text-[0.6rem] uppercase tracking-[0.1em] text-white/45">
                  {agency?.plan.toLowerCase()} plan
                </p>
              </div>
              {agency?.status === 'PENDING' && (
                <span className="badge bg-amber-400/20 text-amber-200">Pending</span>
              )}
            </div>
            {agency && (
              <Link
                href={`/agencies/${agency.slug}`}
                target="_blank"
                className="mt-2.5 flex items-center justify-between rounded-lg bg-white/[0.06] px-2.5 py-1.5 text-[0.64rem] font-semibold text-white/60 transition-colors hover:bg-white/10 hover:text-white"
              >
                View public microsite
                <ArrowUpRight size={11} />
              </Link>
            )}
          </div>
        </div>

        <nav className="mt-4 flex-1 overflow-y-auto px-3 pb-4">
          {NAV.map((group) => {
            const items = group.items.filter(
              (item) => !item.roles || item.roles.includes(user.role),
            );
            if (items.length === 0) return null;
            return (
              <div key={group.section} className="mb-4">
                <p className="px-3 pb-1.5 text-[0.58rem] font-bold uppercase tracking-[0.16em] text-white/30">
                  {group.section}
                </p>
                <div className="space-y-0.5">
                  {items.map((item) => {
                    const active =
                      item.href === '/dashboard'
                        ? pathname === '/dashboard'
                        : pathname.startsWith(item.href);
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
                        {active && (
                          <span className="ml-auto h-1.5 w-1.5 rounded-full bg-emerald-300" />
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {user.isPlatformAdmin && (
            <div className="mb-4">
              <p className="px-3 pb-1.5 text-[0.58rem] font-bold uppercase tracking-[0.16em] text-white/30">
                Platform
              </p>
              <Link
                href="/admin"
                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[0.78rem] font-medium text-white/55 transition-colors hover:bg-white/[0.05] hover:text-white"
              >
                <ShieldCheck size={16} strokeWidth={1.9} /> Admin console
              </Link>
            </div>
          )}

          <div className="mx-1 mt-2 rounded-xl border border-emerald-400/15 bg-emerald-400/[0.07] p-3">
            <p className="flex items-center gap-1.5 text-[0.64rem] font-bold text-emerald-300">
              <Sparkles size={11} /> Quick tip
            </p>
            <p className="mt-1 text-[0.62rem] leading-4 text-white/45">
              Open a lead and use <strong className="text-white/70">Take over</strong> to pause the
              AI, then reply as the agent.
            </p>
          </div>
        </nav>

        <div className="border-t border-white/10 p-3">
          <div className="flex items-center gap-2.5 rounded-lg px-2 py-2">
            {user.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.avatarUrl}
                alt={user.name}
                className="h-8 w-8 rounded-full object-cover ring-2 ring-white/10"
              />
            ) : (
              <span className="grid h-8 w-8 place-items-center rounded-full bg-brand text-[0.62rem] font-bold text-white">
                {initials}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-[0.74rem] font-semibold">{user.name}</p>
              <p className="truncate text-[0.58rem] text-white/40">{roleLabel(user.role)}</p>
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
              <h1 className="truncate text-[1.02rem] font-bold leading-tight text-ink">
                {meta.title}
              </h1>
              {meta.subtitle && (
                <p className="hidden truncate text-[0.68rem] text-ink-muted sm:block">
                  {meta.subtitle}
                </p>
              )}
            </div>
            <Link
              href="/"
              target="_blank"
              className="hidden items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-[0.68rem] font-semibold text-ink-muted transition-colors hover:text-ink sm:flex"
            >
              Public site <ArrowUpRight size={12} />
            </Link>
            <NotificationBell />
            <div className="flex items-center gap-2 rounded-full border border-line bg-white py-1 pl-1 pr-3">
              {user.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  className="h-7 w-7 rounded-full object-cover"
                />
              ) : (
                <span className="grid h-7 w-7 place-items-center rounded-full bg-ink text-[0.58rem] font-bold text-white">
                  {initials}
                </span>
              )}
              <span className="hidden text-[0.7rem] font-semibold text-ink md:block">
                {user.name.split(' ')[0]}
              </span>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1420px] px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
          {agency?.status === 'PENDING' && (
            <div className="mb-5 flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5">
                <ShieldCheck size={16} className="mt-0.5 shrink-0 text-amber-700" />
                <p className="text-[0.76rem] leading-5 text-amber-900">
                  <strong>Your agency is pending approval.</strong> You can explore the workspace,
                  but your public microsite and AI chat are not live until a platform admin
                  approves you.
                </p>
              </div>
              <Link
                href="/dashboard/settings"
                className="btn btn-secondary btn-sm shrink-0 self-start sm:self-auto"
              >
                Review profile
              </Link>
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
