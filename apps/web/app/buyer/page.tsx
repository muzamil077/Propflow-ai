'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Bell,
  CalendarCheck,
  ChevronRight,
  Heart,
  Inbox,
  MapPin,
  MessageCircle,
  Search,
  Sparkles,
  UserRound,
} from 'lucide-react';
import { api } from '@/lib/api';
import { formatDate, formatDateTime, timeAgo } from '@/lib/format';
import { useBuyerSession } from '@/components/buyer/session';
import { AgencyMark, BuyerStatus, PropertyThumb } from '@/components/buyer/ui';
import { EmptyState, ErrorNote, SkeletonPage } from '@/components/ui';
import type { BuyerOverviewData } from '@/lib/types';

function greeting() {
  const hour = Number(
    new Intl.DateTimeFormat('en-AE', {
      timeZone: 'Asia/Dubai',
      hour: 'numeric',
      hour12: false,
    }).format(new Date()),
  );
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function BuyerOverviewPage() {
  const { session } = useBuyerSession();
  const { user } = session;
  const [data, setData] = useState<BuyerOverviewData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api<BuyerOverviewData>('/buyer/overview')
      .then((response) => {
        if (active) setData(response);
      })
      .catch((caught) => {
        if (active) {
          setError(caught instanceof Error ? caught.message : 'Could not load your portal.');
        }
      });
    return () => {
      active = false;
    };
  }, []);

  if (!data) {
    return <div>{error ? <ErrorNote message={error} /> : <SkeletonPage />}</div>;
  }

  const firstName = user.name.split(' ')[0];
  const stats = [
    {
      label: 'Saved homes',
      value: data.counts.favorites,
      href: '/buyer/saved-homes',
      icon: Heart,
      tone: 'bg-rose-50 text-rose-600',
    },
    {
      label: 'Enquiries',
      value: data.counts.enquiries,
      href: '/buyer/enquiries',
      icon: Inbox,
      tone: 'bg-sky-50 text-sky-600',
    },
    {
      label: 'Viewings',
      value: data.counts.viewings,
      href: '/buyer/viewings',
      icon: CalendarCheck,
      tone: 'bg-brand-soft text-brand-dark',
    },
    {
      label: 'Saved searches',
      value: data.counts.savedSearches,
      href: '/buyer/saved-searches',
      icon: Bell,
      tone: 'bg-amber-50 text-amber-700',
    },
  ];
  const next = data.nextViewing;

  return (
    <div className="space-y-5">
      <section className="card relative overflow-hidden p-6 sm:p-8">
        <div className="pointer-events-none absolute -end-16 -top-20 h-56 w-56 rounded-full bg-brand/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 start-1/3 h-48 w-48 rounded-full bg-amber-200/20 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-5">
          <div className="max-w-2xl">
            <p className="eyebrow">Your buyer portal</p>
            <h1 className="mt-2 text-3xl font-bold tracking-[-0.035em] text-ink sm:text-[2.4rem]">
              {greeting()}, <span className="display italic text-brand-dark">{firstName}</span>.
            </h1>
            <p className="mt-2 max-w-xl text-[0.86rem] leading-6 text-ink-muted">
              {data.counts.enquiries > 0
                ? `You have ${data.counts.enquiries} ${
                    data.counts.enquiries === 1 ? 'enquiry' : 'enquiries'
                  } with Dubai agencies. Everything you saved, asked and booked lives here — not in an agency workspace.`
                : 'Save the homes you like, message agencies and keep every viewing and search alert in one place.'}
            </p>
          </div>
          <Link href="/properties" className="btn btn-brand">
            <Search size={15} /> Find your next home
          </Link>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className="card card-lift group flex items-center gap-3 p-4"
          >
            <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${stat.tone}`}>
              <stat.icon size={18} />
            </span>
            <span className="min-w-0">
              <span className="block text-xl font-extrabold tracking-tight text-ink">
                {stat.value}
              </span>
              <span className="block truncate text-[0.68rem] font-semibold text-ink-muted">
                {stat.label}
              </span>
            </span>
            <ChevronRight
              size={14}
              className="ms-auto hidden shrink-0 text-ink-muted/50 transition-transform group-hover:translate-x-0.5 sm:block"
            />
          </Link>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.45fr_0.85fr]">
        <div className="space-y-5">
          <section className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-line/70 px-5 py-4">
              <div>
                <h2 className="text-sm font-bold text-ink">Next viewing</h2>
                <p className="mt-0.5 text-[0.68rem] text-ink-muted">
                  Your upcoming appointments with agencies
                </p>
              </div>
              <Link
                href="/buyer/viewings"
                className="inline-flex items-center gap-1 text-[0.7rem] font-semibold text-brand-dark hover:underline"
              >
                All viewings <ArrowRight size={12} />
              </Link>
            </div>

            {next ? (
              <div className="flex flex-col gap-4 p-5 sm:flex-row">
                <PropertyThumb
                  src={next.property?.image}
                  alt={next.property?.title ?? 'Viewing'}
                  className="h-40 w-full sm:h-28 sm:w-36"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <BuyerStatus status={next.status} />
                    <span className="text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                      {next.reference}
                    </span>
                  </div>
                  <p className="mt-2 text-[0.95rem] font-bold leading-snug text-ink">
                    {next.property?.title ?? 'Property viewing'}
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-[0.72rem] text-ink-muted">
                    <MapPin size={12} className="text-brand" />
                    {next.property?.community ?? 'Dubai'}
                  </p>
                  <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.72rem] text-ink-soft">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                      <CalendarCheck size={13} className="text-brand" />
                      {formatDateTime(next.startsAt)}
                    </span>
                    <span className="text-ink-muted">with {next.agent?.name ?? next.agency.name}</span>
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Link
                      href={`/viewing/${next.manageToken}`}
                      className="btn btn-primary btn-sm"
                    >
                      Manage viewing
                    </Link>
                    {next.property && (
                      <Link
                        href={`/properties/${next.property.id}`}
                        className="btn btn-ghost btn-sm"
                      >
                        View home
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-5">
                <EmptyState
                  icon={<CalendarCheck size={20} />}
                  title="No viewings booked yet"
                  body="When you ask an agency to view a home, the appointment and its status will appear here."
                  action={
                    <Link href="/properties" className="btn btn-primary btn-sm">
                      Browse homes
                    </Link>
                  }
                />
              </div>
            )}
          </section>

          <section className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-line/70 px-5 py-4">
              <div>
                <h2 className="text-sm font-bold text-ink">Recent enquiries</h2>
                <p className="mt-0.5 text-[0.68rem] text-ink-muted">
                  Chats and requests you started with agencies
                </p>
              </div>
              <Link
                href="/buyer/enquiries"
                className="inline-flex items-center gap-1 text-[0.7rem] font-semibold text-brand-dark hover:underline"
              >
                All enquiries <ArrowRight size={12} />
              </Link>
            </div>

            {data.recentEnquiries.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  icon={<MessageCircle size={20} />}
                  title="No enquiries yet"
                  body="Message an agency or ask the marketplace AI about a home. Your conversation will be linked to this account."
                  action={
                    <Link href="/properties?ask=1" className="btn btn-primary btn-sm">
                      Start with a home
                    </Link>
                  }
                />
              </div>
            ) : (
              <div className="divide-y divide-line/70">
                {data.recentEnquiries.map((enquiry) => (
                  <Link
                    key={enquiry.id}
                    href={`/buyer/enquiries/${enquiry.id}`}
                    className="group flex items-start gap-3 px-5 py-4 transition-colors hover:bg-cream/60"
                  >
                    <AgencyMark
                      name={enquiry.agency.name}
                      brandColor={enquiry.agency.brandColor}
                      className="mt-0.5 h-9 w-9 text-[0.6rem]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-[0.8rem] font-bold text-ink group-hover:text-brand-dark">
                          {enquiry.property?.title ?? `${enquiry.agency.name} enquiry`}
                        </p>
                        <BuyerStatus status={enquiry.status} />
                      </div>
                      <p className="mt-0.5 text-[0.66rem] text-ink-muted">
                        {enquiry.agency.name}
                        {enquiry.property ? ` · ${enquiry.property.community}` : ''} ·{' '}
                        {timeAgo(enquiry.lastActivityAt)}
                      </p>
                      {enquiry.conversation?.lastMessage && (
                        <p className="mt-1.5 line-clamp-1 text-[0.7rem] leading-5 text-ink-soft">
                          <span className="font-semibold">
                            {enquiry.conversation.lastMessage.role === 'USER'
                              ? 'You: '
                              : enquiry.conversation.lastMessage.role === 'AGENT'
                                ? 'Agent: '
                                : 'AI: '}
                          </span>
                          {enquiry.conversation.lastMessage.content}
                        </p>
                      )}
                    </div>
                    <ChevronRight
                      size={15}
                      className="mt-2 shrink-0 text-ink-muted/50 transition-transform group-hover:translate-x-0.5"
                    />
                  </Link>
                ))}
              </div>
            )}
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
                <p className="truncate text-[0.82rem] font-bold text-ink">{user.name}</p>
                <p className="truncate text-[0.66rem] text-ink-muted">{user.email}</p>
              </div>
            </div>
            <dl className="mt-4 space-y-2.5 border-t border-line/70 pt-4 text-[0.7rem]">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-ink-muted">Member since</dt>
                <dd className="font-semibold text-ink">
                  {formatDate(data.profile.createdAt ?? new Date().toISOString())}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-ink-muted">Phone</dt>
                <dd className="truncate font-semibold text-ink">{data.profile.phone ?? 'Not added'}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-ink-muted">Account type</dt>
                <dd className="font-semibold text-brand-dark">Buyer</dd>
              </div>
            </dl>
            <Link href="/buyer/account" className="btn btn-secondary btn-sm mt-4 w-full">
              <UserRound size={13} /> Manage account
            </Link>
          </section>

          <section className="card overflow-hidden">
            <div className="border-b border-line/70 px-5 py-4">
              <h2 className="text-sm font-bold text-ink">Make the portal yours</h2>
            </div>
            <div className="space-y-1 p-2.5">
              {[
                {
                  href: '/buyer/saved-homes',
                  icon: Heart,
                  title: 'Shortlist homes',
                  body: 'Tap the heart on any listing to save it here.',
                },
                {
                  href: '/properties',
                  icon: Bell,
                  title: 'Save a search',
                  body: 'Get one email when a new verified home matches.',
                },
                {
                  href: '/buyer/account',
                  icon: Sparkles,
                  title: 'Keep details current',
                  body: 'Add a phone number so agencies can reach you.',
                },
              ].map((item) => (
                <Link
                  key={item.title}
                  href={item.href}
                  className="group flex items-start gap-3 rounded-xl px-2.5 py-2.5 transition-colors hover:bg-cream"
                >
                  <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand-dark">
                    <item.icon size={13} />
                  </span>
                  <span>
                    <span className="flex items-center gap-1 text-[0.74rem] font-bold text-ink group-hover:text-brand-dark">
                      {item.title}
                    </span>
                    <span className="mt-0.5 block text-[0.66rem] leading-5 text-ink-muted">
                      {item.body}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </section>

          <p className="px-1 text-[0.62rem] leading-5 text-ink-muted">
            Your buyer account is separate from every agency workspace. Agencies only see the
            enquiries and viewings you send them.
          </p>
        </div>
      </div>
    </div>
  );
}
