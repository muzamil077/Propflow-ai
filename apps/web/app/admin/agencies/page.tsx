'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowUpRight,
  Ban,
  Building2,
  Check,
  CheckCircle2,
  Clock3,
  Play,
  Search,
  ShieldOff,
  XCircle,
} from 'lucide-react';
import { api } from '@/lib/api';
import { formatDate, timeAgo } from '@/lib/format';
import { EmptyState, ErrorNote, PageHeader, SkeletonPage } from '@/components/ui';
import { SectionCard } from '@/components/dashboard/ui';
import type { AdminAgencyListItem } from '@/lib/types';

const STATUSES = ['PENDING', 'APPROVED', 'SUSPENDED', 'REJECTED'] as const;
const PLANS = ['TRIAL', 'STARTER', 'PROFESSIONAL', 'ENTERPRISE'] as const;

const STATUS_STYLES: Record<string, string> = {
  APPROVED: 'bg-brand-soft text-brand-dark',
  PENDING: 'bg-amber-50 text-amber-800',
  SUSPENDED: 'bg-red-50 text-red-700',
  REJECTED: 'bg-slate-100 text-slate-600',
};

export default function AdminAgenciesPage() {
  const searchParams = useSearchParams();
  const initialStatus = searchParams.get('status') ?? '';
  const [agencies, setAgencies] = useState<AdminAgencyListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState(searchParams.get('search') ?? '');
  const [search, setSearch] = useState(searchParams.get('search') ?? '');
  const [status, setStatus] = useState(initialStatus);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(searchInput), 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (status) params.set('status', status);
      if (search) params.set('search', search);
      setAgencies(
        await api<AdminAgencyListItem[]>(`/admin/agencies${params.size ? `?${params.toString()}` : ''}`),
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load agencies.');
    } finally {
      setLoading(false);
    }
  }, [status, search]);

  useEffect(() => {
    void load();
  }, [load]);

  async function act(label: string, agency: AdminAgencyListItem, path: string, body?: object) {
    setBusyId(agency.id);
    setError(null);
    setNotice(null);
    try {
      await api(`/admin/agencies/${agency.id}/${path}`, {
        method: 'POST',
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      setNotice(label);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'That action could not be completed.');
    } finally {
      setBusyId(null);
    }
  }

  async function changePlan(agency: AdminAgencyListItem, plan: string) {
    setBusyId(agency.id);
    setError(null);
    setNotice(null);
    try {
      await api(`/admin/agencies/${agency.id}/plan`, {
        method: 'PATCH',
        body: JSON.stringify({ plan }),
      });
      setNotice(`${agency.name} moved to the ${plan.toLowerCase()} plan.`);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The plan could not be changed.');
    } finally {
      setBusyId(null);
    }
  }

  const pending = agencies.filter((agency) => agency.status === 'PENDING').length;

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Accounts"
        title="Agencies"
        description="Approve who goes live, manage plans and suspend accounts. Listing and lead data stays inside each agency."
      />

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-brand/25 bg-brand-soft/60 px-4 py-2.5 text-[0.75rem] text-ink">
          <Check size={14} className="text-brand-dark" /> {notice}
        </div>
      )}
      {error && <ErrorNote message={error} />}

      <div className="card grid gap-2.5 p-3 md:grid-cols-[1.8fr_1fr]">
        <div className="relative">
          <Search
            size={15}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
          />
          <input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search agency name, slug or owner email"
            className="input !pl-9"
          />
        </div>
        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          className="select"
          aria-label="Filter by status"
        >
          <option value="">All statuses</option>
          {STATUSES.map((key) => (
            <option key={key} value={key}>
              {key.toLowerCase()}
            </option>
          ))}
        </select>
      </div>

      {pending > 0 && status !== 'PENDING' && (
        <button
          type="button"
          onClick={() => setStatus('PENDING')}
          className="flex w-full items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-left text-[0.72rem] font-semibold text-amber-900 hover:bg-amber-100/70"
        >
          <Clock3 size={14} /> {pending} agenc{pending === 1 ? 'y' : 'ies'} waiting for approval
          <ArrowUpRight size={12} className="ml-auto" />
        </button>
      )}

      {loading && agencies.length === 0 ? (
        <SkeletonPage />
      ) : agencies.length === 0 ? (
        <EmptyState
          icon={<Building2 size={20} />}
          title="No agencies match"
          body="Try clearing the search or status filter."
        />
      ) : (
        <div className="space-y-2.5">
          {agencies.map((agency) => (
            <div key={agency.id} className="card p-4">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <span
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-[0.72rem] font-extrabold text-white"
                    style={{ backgroundColor: agency.brandColor }}
                  >
                    {agency.name.slice(0, 2).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Link
                        href={`/admin/agencies/${agency.id}`}
                        className="text-[0.88rem] font-bold text-ink hover:text-brand-dark"
                      >
                        {agency.name}
                      </Link>
                      <span className={`badge ${STATUS_STYLES[agency.status] ?? 'bg-slate-100 text-slate-600'}`}>
                        {agency.status.toLowerCase()}
                      </span>
                      <span className="badge bg-cream text-ink-muted">
                        {agency.plan.toLowerCase()}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[0.66rem] text-ink-muted">
                      {agency.slug} · {agency.city} · joined {formatDate(agency.createdAt)}
                    </p>
                    <p className="mt-0.5 text-[0.66rem] text-ink-muted">
                      {agency.owner ? (
                        <>
                          Owner {agency.owner.name} · {agency.owner.email}
                          {agency.owner.lastLoginAt ? ` · last login ${timeAgo(agency.owner.lastLoginAt)}` : ' · never signed in'}
                        </>
                      ) : (
                        'No owner account'
                      )}
                    </p>
                    {agency.rejectionReason && (
                      <p className="mt-1 rounded-lg bg-red-50 px-2 py-1 text-[0.62rem] text-red-700">
                        Rejected: {agency.rejectionReason}
                      </p>
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-[0.62rem] text-ink-muted">
                      <span>
                        <strong className="text-ink">{agency._count.members}</strong> team
                      </span>
                      <span>
                        <strong className="text-ink">{agency._count.properties}</strong> listings
                      </span>
                      <span>
                        <strong className="text-ink">{agency._count.leads}</strong> leads
                      </span>
                      <span>
                        <strong className="text-ink">{agency._count.viewings}</strong> viewings
                      </span>
                      <span>
                        <strong className="text-ink">{agency._count.conversations}</strong> AI chats
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                  <select
                    value={agency.plan}
                    onChange={(event) => void changePlan(agency, event.target.value)}
                    disabled={busyId !== null}
                    className="rounded-lg border border-line bg-white px-2 py-1.5 text-[0.66rem] font-semibold text-ink"
                    aria-label={`Plan for ${agency.name}`}
                  >
                    {PLANS.map((plan) => (
                      <option key={plan} value={plan}>
                        {plan.toLowerCase()}
                      </option>
                    ))}
                  </select>

                  {agency.status === 'PENDING' && (
                    <>
                      <button
                        type="button"
                        onClick={() => void act('Agency approved and notified.', agency, 'approve')}
                        disabled={busyId !== null}
                        className="btn btn-brand btn-sm"
                      >
                        <CheckCircle2 size={13} /> Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const reason = window.prompt('Reason for rejecting this agency?');
                          if (!reason) return;
                          void act('Agency rejected and notified.', agency, 'reject', { reason });
                        }}
                        disabled={busyId !== null}
                        className="btn btn-secondary btn-sm"
                      >
                        <XCircle size={13} /> Reject
                      </button>
                    </>
                  )}

                  {agency.status === 'APPROVED' && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!window.confirm(`Suspend ${agency.name}? Their microsite and AI chat will stop.`))
                          return;
                        void act('Agency suspended.', agency, 'suspend');
                      }}
                      disabled={busyId !== null}
                      className="btn btn-danger btn-sm"
                    >
                      <ShieldOff size={13} /> Suspend
                    </button>
                  )}

                  {agency.status === 'SUSPENDED' && (
                    <button
                      type="button"
                      onClick={() => void act('Agency reactivated.', agency, 'reactivate')}
                      disabled={busyId !== null}
                      className="btn btn-brand btn-sm"
                    >
                      <Play size={13} /> Reactivate
                    </button>
                  )}

                  {agency.status === 'REJECTED' && (
                    <button
                      type="button"
                      onClick={() => void act('Agency approved.', agency, 'approve')}
                      disabled={busyId !== null}
                      className="btn btn-secondary btn-sm"
                    >
                      <CheckCircle2 size={13} /> Approve
                    </button>
                  )}

                  <Link href={`/admin/agencies/${agency.id}`} className="btn btn-ghost btn-sm">
                    Details <ArrowUpRight size={12} />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <SectionCard title="Approval policy" description="What happens on each action">
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            {
              title: 'Approve',
              body: 'The agency microsite and AI chat go live. The owner receives an in-app notification.',
              Icon: CheckCircle2,
            },
            {
              title: 'Suspend',
              body: 'Public pages and AI chat stop immediately. Workspace access is retained for review.',
              Icon: Ban,
            },
            {
              title: 'Reject',
              body: 'A written reason is required. The account stays in the platform with a rejected status.',
              Icon: XCircle,
            },
          ].map((item) => (
            <div key={item.title} className="flex items-start gap-2.5">
              <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-dark">
                <item.Icon size={11} />
              </span>
              <div>
                <p className="text-[0.76rem] font-bold text-ink">{item.title}</p>
                <p className="mt-0.5 text-[0.68rem] leading-5 text-ink-muted">{item.body}</p>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
