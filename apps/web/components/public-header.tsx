'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Building2,
  ChevronDown,
  Heart,
  LayoutDashboard,
  Menu,
  Plus,
  Sparkles,
  UserRound,
  X,
} from 'lucide-react';
import { Logo } from './logo';
import { LanguageSwitcher, useI18n } from './language';
import { usePublicSession } from './auth/session-store';

export function PublicHeader({ transparent = false }: { transparent?: boolean }) {
  const [open, setOpen] = useState(false);
  const { t } = useI18n();
  const { session } = usePublicSession();

  const buyer = session?.user.role === 'CLIENT';
  const accountHref = buyer
    ? '/buyer'
    : session
      ? session.user.role === 'PLATFORM_ADMIN'
        ? '/admin'
        : '/dashboard'
      : '/login';
  const accountLabel = buyer
    ? 'My saved homes'
    : session
      ? session.user.role === 'PLATFORM_ADMIN'
        ? 'Admin console'
        : 'Dashboard'
      : t['nav.signin'];
  const AccountIcon = buyer ? Heart : session ? LayoutDashboard : UserRound;

  const primary = [
    { href: '/properties?purpose=SALE', label: t['nav.buy'] },
    { href: '/properties?purpose=RENT', label: t['nav.rent'] },
    { href: '/new-projects', label: t['nav.projects'] },
    { href: '/agents', label: t['nav.agents'] },
  ];

  const secondary = [
    {
      href: '/guides',
      label: t['nav.guides'],
      body: 'Area guides, costs and honest market explainers.',
      icon: BookOpen,
    },
    {
      href: '/agencies',
      label: t['nav.agencies'],
      body: 'Browse approved Dubai brokerages and their teams.',
      icon: Building2,
    },
    {
      href: '/for-agencies',
      label: 'For agencies',
      body: 'Leads, AI follow-up and a verified marketplace presence.',
      icon: Sparkles,
    },
  ];

  return (
    <header
      className={`sticky top-0 z-40 border-b backdrop-blur-xl ${
        transparent
          ? 'border-white/10 bg-ink/85 text-white'
          : 'border-line/70 bg-white/95'
      }`}
    >
      <div className="container-pf flex h-[72px] items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-8">
          <Logo light={transparent} />
          <nav className="hidden items-center gap-6 lg:flex" aria-label="Primary">
            {primary.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`text-[0.8rem] font-semibold transition-colors ${
                  transparent ? 'text-white/75 hover:text-white' : 'text-ink-soft hover:text-ink'
                }`}
              >
                {link.label}
              </Link>
            ))}
            <button
              type="button"
              onClick={() => setOpen((value) => !value)}
              className={`inline-flex items-center gap-1 text-[0.8rem] font-semibold transition-colors ${
                transparent ? 'text-white/75 hover:text-white' : 'text-ink-soft hover:text-ink'
              }`}
              aria-expanded={open}
            >
              More <ChevronDown size={13} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
            </button>
          </nav>
        </div>

        <div className="hidden items-center gap-3 sm:flex">
          <LanguageSwitcher light={transparent} />
          <Link
            href={accountHref}
            className={`inline-flex items-center gap-1.5 px-1 text-[0.76rem] font-semibold transition-colors ${
              transparent ? 'text-white/75 hover:text-white' : 'text-ink-soft hover:text-ink'
            }`}
          >
            <AccountIcon size={14} /> {accountLabel}
          </Link>
          <Link href="/list-your-property" className="btn btn-primary btn-sm">
            <Plus size={13} /> {t['nav.list']}
          </Link>
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            className={`grid h-9 w-9 place-items-center rounded-full border transition-colors ${
              transparent
                ? 'border-white/20 text-white hover:bg-white/10'
                : 'border-line text-ink hover:border-brand/40 hover:text-brand-dark'
            }`}
            aria-label={open ? t['common.close'] : t['nav.menu']}
            aria-expanded={open}
          >
            {open ? <X size={17} /> : <Menu size={17} />}
          </button>
        </div>

        <div className="flex items-center gap-2 sm:hidden">
          <Link href="/list-your-property" className="btn btn-primary btn-sm !px-2.5">
            <Plus size={13} /> {t['nav.list']}
          </Link>
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            className={`grid h-9 w-9 place-items-center rounded-full border ${
              transparent ? 'border-white/20 text-white' : 'border-line text-ink'
            }`}
            aria-label={open ? t['common.close'] : t['nav.menu']}
            aria-expanded={open}
          >
            {open ? <X size={17} /> : <Menu size={17} />}
          </button>
        </div>
      </div>

      {open && (
        <div
          className={`border-t ${
            transparent ? 'border-white/10 bg-ink text-white' : 'border-line bg-white'
          }`}
        >
          <div className="container-pf grid gap-6 py-6 lg:grid-cols-[1.2fr_0.8fr]">
            <div>
              <p className="text-[0.62rem] font-bold uppercase tracking-[0.16em] text-ink-muted">
                Explore PropFlow
              </p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {[...primary, ...secondary.map(({ href, label }) => ({ href, label }))].map((link) => (
                  <Link
                    key={`${link.href}-${link.label}`}
                    href={link.href}
                    onClick={() => setOpen(false)}
                    className={`flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                      transparent
                        ? 'text-white/80 hover:bg-white/10'
                        : 'text-ink-soft hover:bg-cream hover:text-ink'
                    }`}
                  >
                    {link.label}
                    <ArrowUpRight size={13} className="opacity-50" />
                  </Link>
                ))}
              </div>
            </div>

            <div className={`rounded-2xl border p-5 ${transparent ? 'border-white/10 bg-white/5' : 'border-line bg-cream'}`}>
              <p className="text-[0.62rem] font-bold uppercase tracking-[0.16em] text-brand-dark">
                Popular right now
              </p>
              <div className="mt-3 grid gap-3">
                {secondary.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className="group flex items-start gap-3"
                  >
                    <span
                      className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${
                        transparent ? 'bg-white/10 text-emerald-300' : 'bg-white text-brand-dark'
                      }`}
                    >
                      <item.icon size={15} />
                    </span>
                    <span>
                      <span className="flex items-center gap-1 text-[0.78rem] font-bold group-hover:text-brand-dark">
                        {item.label}
                        <ArrowUpRight size={11} className="opacity-50" />
                      </span>
                      <span className="mt-0.5 block text-[0.66rem] leading-5 text-ink-muted">
                        {item.body}
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line/70 pt-4">
                <LanguageSwitcher light={transparent} />
                <Link
                  href={accountHref}
                  onClick={() => setOpen(false)}
                  className="btn btn-secondary btn-sm"
                >
                  <AccountIcon size={13} /> {accountLabel}
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
