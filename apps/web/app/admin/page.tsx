'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Clock3,
  History,
  Inbox,
  LifeBuoy,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { api } from '@/lib/api';
import { formatDateTime, number, timeAgo } from '@/lib/format';
import { EmptyState, ErrorNote, PageHeader, SkeletonPage } from '@/components/ui';
import { SectionCard, StatCard } from '@/components/dashboard/ui';
import type { AdminOverview } from '@/lib/types';

const STATUS_STYLES: Record<string, string> = {
  APPROVED: 'bg-brand-soft text-brand-dark',
  PENDING: 'bg-amber-50 text-amber-800',
  SUSPENDED: 'bg-red-50 text-red-700',
  REJECTED: 'bg-slate-100 text-slate-600',
};

export default function AdminOverviewPage() {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await api<AdminOverview>('/admin/overview'));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load the platform overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading && !data) return <SkeletonPage />;

  const kpis = data?.kpis;
  const pending = (data?.recentAgencies ?? []).filter((agency) => agency.status === 'PENDING');
  const totalPlanAgencies = data?.plans.reduce((total, plan) => total + plan.count, 0) ?? 0;

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Platform"
        title="Everything on PropFlow AI"
        description="Every agency, user and support thread across the platform — without exposing the leads inside them."
        action={
          <div className="flex items-center gap-2 rounded-xl border border-line bg-white px-3 py-2">
            <ShieldCheck size={15} className="text-brand-dark" />
            <span className="text-[0.72rem] font-semibold text-ink">Super-admin view</span>
          </div>
        }
      />

      {error && <ErrorNote message={error} />}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Agencies"
          value={kpis?.totalAgencies ?? 0}
          hint={`${kpis?.approvedAgencies ?? 0} approved · ${kpis?.suspendedAgencies ?? 0} suspended`}
          icon={<Building2 size={15} />}
          tone="brand"
        />
        <StatCard
          label="Awaiting approval"
          value={kpis?.pendingAgencies ?? 0}
          hint="Needs a platform decision"
          icon={<Clock3 size={15} />}
          tone="amber"
        />
        <StatCard
          label="Users"
          value={number(kpis?.totalUsers ?? 0)}
          hint={`${number(kpis?.totalProperties ?? 0)} listings across agencies`}
          icon={<Users size={15} />}
          tone="ink"
        />
        <StatCard
          label="Open tickets"
          value={kpis?.openTickets ?? 0}
          hint="Support escalations"
          icon={<LifeBuoy size={15} />}
          tone={(kpis?.openTickets ?? 0) > 0 ? 'red' : 'default'}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.55fr_1fr]">
        <div className="space-y-4">
          <SectionCard
            title="Pending approvals"
            description="Agencies that cannot go live until reviewed"
            action={
              <Link
                href="/admin/agencies?status=PENDING"
                className="flex items-center gap-1 text-[0.66rem] font-semibold text-brand-dark hover:underline"
              >
                View queue <ArrowUpRight size={11} />
              </Link>
            }
          >
            {pending.length === 0 ? (
              <div className="rounded-xl border border-brand/20 bg-brand-soft/40 px-3 py-3">
                <p className="flex items-center gap-2 text-[0.74rem] font-semibold text-ink">
                  <CheckCircle2 size={14} className="text-brand-dark" /> No agencies waiting
                </p>
                <p className="mt-1 text-[0.66rem] text-ink-muted">
                  Every agency has been reviewed. New signups will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {pending.map((agency) => (
                  <Link
                    key={agency.id}
                    href={`/admin/agencies/${agency.id}`}
                    className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50/60 px-3 py-2.5 transition-colors hover:border-amber-300"
                  >
                    <span
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-[0.66rem] font-extrabold text-white"
                      style={{ backgroundColor: agency.brandColor }}
                    >
                      {agency.name.slice(0, 2).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[0.8rem] font-bold text-ink">{agency.name}</p>
                      <p className="truncate text-[0.64rem] text-ink-muted">
                        {agency.members[0]?.user.email ?? 'No owner yet'} · signed up{' '}
                        {timeAgo(agency.createdAt)}
                      </p>
                    </div>
                    <span className="badge shrink-0 bg-amber-100 text-amber-800">review</span>
                  </Link>
                ))}
              </div>
            )}
          </SectionCard>

          <SectionCard
            title="Recent agencies"
            description="Newest accounts on the platform"
            action={
              <Link
                href="/admin/agencies"
                className="flex items-center gap-1 text-[0.66rem] font-semibold text-brand-dark hover:underline"
              >
                All agencies <ArrowUpRight size={11} />
              </Link>
            }
            bodyClassName="p-0"
          >
            <div className="overflow-x-auto">
              <table className="table-pf">
                <thead>
                  <tr>
                    <th>Agency</th>
                    <th>Status</th>
                    <th>Plan</th>
                    <th>Team</th>
                    <th>Leads</th>
                    <th>Listings</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {(data?.recentAgencies ?? []).map((agency) => (
                    <tr key={agency.id}>
                      <td>
                        <div className="flex items-center gap-2.5">
                          <span
                            className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-[0.56rem] font-extrabold text-white"
                            style={{ backgroundColor: agency.brandColor }}
                          >
                            {agency.name.slice(0, 2).toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-[0.76rem] font-semibold text-ink">{agency.name}</p>
                            <p className="truncate text-[0.6rem] text-ink-muted">{agency.slug}</p>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className={`badge ${STATUS_STYLES[agency.status] ?? 'bg-slate-100 text-slate-600'}`}>
                          {agency.status.toLowerCase()}
                        </span>
                      </td>
                      <td className="text-[0.68rem] capitalize text-ink-soft">
                        {agency.plan.toLowerCase()}
                      </td>
                      <td className="text-[0.7rem] text-ink-soft">{agency._count.members}</td>
                      <td className="text-[0.7rem] text-ink-soft">{agency._count.leads}</td>
                      <td className="text-[0.7rem] text-ink-soft">{agency._count.properties}</td>
                      <td>
                        <Link
                          href={`/admin/agencies/${agency.id}`}
                          className="text-[0.66rem] font-semibold text-brand-dark hover:underline"
                        >
                          Open
                        </Link>
                      </td>
                    </tr>
                  ))}
                  {!data?.recentAgencies.length && (
                    <tr>
                      <td colSpan={7} className="py-6 text-center text-[0.72rem] text-ink-muted">
                        No agencies yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </SectionCard>
        </div>

        <div className="space-y-4">
          <SectionCard title="Plan mix" description={`${totalPlanAgencies} agencies on a plan`}>
            <div className="space-y-3">
              {(data?.plans ?? []).map((plan) => (
                <div key={plan.plan}>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[0.72rem] font-semibold capitalize text-ink">
                      {plan.plan.toLowerCase()}
                    </p>
                    <p className="text-[0.66rem] text-ink-muted">
                      {plan.count} · {Math.round((plan.count / Math.max(1, totalPlanAgencies)) * 100)}%
                    </p>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-cream">
                    <div
                      className={`h-full rounded-full ${
                        plan.plan === 'ENTERPRISE'
                          ? 'bg-ink'
                          : plan.plan === 'PROFESSIONAL'
                            ? 'bg-brand'
                            : plan.plan === 'STARTER'
                              ? 'bg-brand/60'
                              : 'bg-amber-400'
                      }`}
                      style={{ width: `${(plan.count / Math.max(1, totalPlanAgencies)) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
              {!data?.plans.length && (
                <p className="text-[0.72rem] text-ink-muted">No plans assigned yet.</p>
              )}
            </div>
          </SectionCard>

          <SectionCard title="Platform activity" description="Live totals">
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: 'Leads', value: kpis?.totalLeads ?? 0, Icon: Inbox },
                { label: 'AI chats', value: kpis?.totalConversations ?? 0, Icon: Sparkles },
                { label: 'Viewings', value: kpis?.totalViewings ?? 0, Icon: CalendarCheck },
                { label: 'Listings', value: kpis?.totalProperties ?? 0, Icon: Building2 },
              ].map((stat) => (
                <div key={stat.label} className="rounded-xl bg-cream px-3 py-2">
                  <stat.Icon size={12} className="text-ink-muted" />
                  <p className="mt-1 text-[0.95rem] font-extrabold leading-none text-ink">
                    {number(stat.value)}
                  </p>
                  <p className="mt-0.5 text-[0.55rem] font-bold uppercase tracking-wide text-ink-muted">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
            <p className="mt-3 border-t border-line/70 pt-3 text-[0.62rem] leading-4 text-ink-muted">
              Counts are aggregate only. Admins cannot open a lead, transcript or contact record
              from the platform console.
            </p>
          </SectionCard>

          <SectionCard
            title="Recent platform activity"
            description="Last actions with an audit record"
            action={
              <Link
                href="/admin/audit"
                className="flex items-center gap-1 text-[0.66rem] font-semibold text-brand-dark hover:underline"
              >
                Full log <History size={11} />
              </Link>
            }
            bodyClassName="p-0"
          >
            <div className="divide-y divide-line/70">
              {(data?.recentAudit ?? []).slice(0, 8).map((record) => (
                <div key={record.id} className="flex items-start gap-2.5 px-4 py-2.5">
                  <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-sand text-ink-muted">
                    <History size={10} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[0.7rem] font-semibold text-ink">
                      {record.action.replaceAll('_', ' ').replaceAll('.', ' · ')}
                    </p>
                    <p className="truncate text-[0.6rem] text-ink-muted">
                      {record.actor?.name ?? 'System'}
                      {record.agency ? ` · ${record.agency.name}` : ''}
                    </p>
                  </div>
                  <span className="shrink-0 text-[0.56rem] text-ink-muted">
                    {timeAgo(record.createdAt)}
                  </span>
                </div>
              ))}
              {!data?.recentAudit.length && (
                <p className="px-4 py-6 text-center text-[0.7rem] text-ink-muted">
                  No audit records yet.
                </p>
              )}
            </div>
          </SectionCard>
        </div>
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-brand/20 bg-brand-soft/40 px-4 py-3">
        <ShieldCheck size={14} className="mt-0.5 shrink-0 text-brand-dark" />
        <p className="text-[0.68rem] leading-5 text-ink">
          <strong>Isolation guarantee.</strong> This console can change an agency&apos;s status, plan
          and team, but it never returns lead names, messages or contact details. Those remain
          readable only inside the owning agency.
        </p>
      </div>
    </div>
  );
}
