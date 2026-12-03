'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock3,
  Globe,
  History,
  Mail,
  MapPin,
  Phone,
  Play,
  ShieldCheck,
  ShieldOff,
  Users,
  XCircle,
} from 'lucide-react';
import { api } from '@/lib/api';
import { formatDate, formatDateTime, timeAgo } from '@/lib/format';
import { Avatar } from '@/components/badges';
import { ErrorNote, SkeletonPage } from '@/components/ui';
import { SectionCard } from '@/components/dashboard/ui';
import type { AdminAgencyDetail } from '@/lib/types';

const STATUS_STYLES: Record<string, string> = {
  APPROVED: 'bg-brand-soft text-brand-dark',
  PENDING: 'bg-amber-50 text-amber-800',
  SUSPENDED: 'bg-red-50 text-red-700',
  REJECTED: 'bg-slate-100 text-slate-600',
};

export default function AdminAgencyDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [agency, setAgency] = useState<AdminAgencyDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setAgency(await api<AdminAgencyDetail>(`/admin/agencies/${id}`));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load this agency.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function act(label: string, path: string, body?: object) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await api(`/admin/agencies/${id}/${path}`, {
        method: 'POST',
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      setNotice(label);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'That action could not be completed.');
    } finally {
      setBusy(false);
    }
  }

  if (loading && !agency) return <SkeletonPage />;

  if (!agency) {
    return (
      <div className="space-y-4">
        <Link href="/admin/agencies" className="btn btn-secondary btn-sm">
          <ArrowLeft size={14} /> All agencies
        </Link>
        <ErrorNote message={error ?? 'This agency could not be found.'} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Link
        href="/admin/agencies"
        className="flex items-center gap-1.5 text-[0.75rem] font-semibold text-ink-muted hover:text-ink"
      >
        <ArrowLeft size={14} /> All agencies
      </Link>

      <div className="card p-5">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <span
              className="grid h-14 w-14 shrink-0 place-items-center rounded-xl text-[0.88rem] font-extrabold text-white"
              style={{ backgroundColor: agency.brandColor }}
            >
              {agency.name.slice(0, 2).toUpperCase()}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-ink">{agency.name}</h1>
                <span className={`badge ${STATUS_STYLES[agency.status] ?? 'bg-slate-100 text-slate-600'}`}>
                  {agency.status.toLowerCase()}
                </span>
                <span className="badge bg-cream capitalize text-ink-muted">
                  {agency.plan.toLowerCase()}
                </span>
              </div>
              <p className="mt-1 text-[0.72rem] text-ink-muted">
                {agency.slug} · {agency.timezone} · joined {formatDate(agency.createdAt)}
                {agency.approvedAt ? ` · approved ${formatDate(agency.approvedAt)}` : ''}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.68rem] text-ink-muted">
                {agency.email && (
                  <span className="flex items-center gap-1">
                    <Mail size={11} /> {agency.email}
                  </span>
                )}
                {agency.phone && (
                  <span className="flex items-center gap-1">
                    <Phone size={11} /> {agency.phone}
                  </span>
                )}
                {agency.website && (
                  <span className="flex items-center gap-1">
                    <Globe size={11} /> {agency.website}
                  </span>
                )}
                <span className="flex items-center gap-1">
                  <MapPin size={11} /> {agency.city}
                </span>
              </div>
              {agency.description && (
                <p className="mt-2 max-w-2xl text-[0.72rem] leading-5 text-ink-soft">
                  {agency.description}
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {agency.status === 'PENDING' && (
              <>
                <button
                  type="button"
                  onClick={() => void act('Agency approved and owner notified.', 'approve')}
                  disabled={busy}
                  className="btn btn-brand btn-sm"
                >
                  <CheckCircle2 size={13} /> Approve
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const reason = window.prompt('Reason for rejecting this agency?');
                    if (!reason) return;
                    void act('Agency rejected.', 'reject', { reason });
                  }}
                  disabled={busy}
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
                  if (!window.confirm(`Suspend ${agency.name}? Public pages and AI chat stop.`)) return;
                  void act('Agency suspended.', 'suspend');
                }}
                disabled={busy}
                className="btn btn-danger btn-sm"
              >
                <ShieldOff size={13} /> Suspend
              </button>
            )}
            {agency.status === 'SUSPENDED' && (
              <button
                type="button"
                onClick={() => void act('Agency reactivated.', 'reactivate')}
                disabled={busy}
                className="btn btn-brand btn-sm"
              >
                <Play size={13} /> Reactivate
              </button>
            )}
            <Link
              href={`/agencies/${agency.slug}`}
              target="_blank"
              className="btn btn-secondary btn-sm"
            >
              Public site
            </Link>
          </div>
        </div>

        {notice && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-brand/25 bg-brand-soft/60 px-3.5 py-2.5 text-[0.74rem] text-ink">
            <Check size={14} className="text-brand-dark" /> {notice}
          </div>
        )}
        {error && <div className="mt-4"><ErrorNote message={error} /></div>}

        <div className="mt-5 grid grid-cols-2 gap-2 border-t border-line/70 pt-4 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { label: 'Team', value: agency._count.members },
            { label: 'Listings', value: agency._count.properties },
            { label: 'Leads', value: agency._count.leads },
            { label: 'AI chats', value: agency._count.conversations },
            { label: 'Viewings', value: agency._count.viewings },
            { label: 'Sequences', value: agency._count.followUpSequences },
          ].map((stat) => (
            <div key={stat.label} className="rounded-lg bg-cream px-3 py-2">
              <p className="text-[1rem] font-extrabold leading-none text-ink">{stat.value}</p>
              <p className="mt-1 text-[0.56rem] font-bold uppercase tracking-wide text-ink-muted">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-4">
          <SectionCard
            title="Team"
            description={`${agency.members.length} members with access to this agency`}
            action={
              <span className="badge bg-cream text-ink-muted">
                <Users size={10} /> {agency.members.filter((member) => member.isActive).length} active
              </span>
            }
            bodyClassName="p-0"
          >
            <div className="divide-y divide-line/70">
              {agency.members.map((member) => (
                <div key={member.id} className="flex items-center gap-3 px-4 py-2.5">
                  <Avatar name={member.user.name} size={30} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[0.76rem] font-semibold text-ink">
                      {member.user.name}
                      {!member.isActive && (
                        <span className="ml-1.5 text-[0.56rem] font-bold uppercase text-red-500">
                          inactive
                        </span>
                      )}
                    </p>
                    <p className="truncate text-[0.62rem] text-ink-muted">
                      {member.user.email} · {member.title ?? member.role.toLowerCase()}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="badge bg-cream text-ink-muted">
                      {member.role.toLowerCase().replace('_', ' ')}
                    </span>
                    <p className="mt-0.5 text-[0.56rem] text-ink-muted">
                      {member.user.lastLoginAt ? timeAgo(member.user.lastLoginAt) : 'never signed in'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="Audit trail" description="Last 20 actions in this agency" bodyClassName="p-0">
            <div className="divide-y divide-line/70">
              {agency.auditLogs.map((record) => (
                <div key={record.id} className="flex items-start gap-2.5 px-4 py-2.5">
                  <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-sand text-ink-muted">
                    <History size={10} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[0.7rem] font-semibold text-ink">
                      {record.action.replaceAll('_', ' ').replaceAll('.', ' · ')}
                    </p>
                    <p className="truncate text-[0.6rem] text-ink-muted">
                      {record.actor?.name ?? 'System'} · {record.entity}
                      {record.entityId ? ` · ${record.entityId.slice(0, 8)}` : ''}
                    </p>
                  </div>
                  <span className="shrink-0 text-[0.56rem] text-ink-muted">
                    {formatDateTime(record.createdAt)}
                  </span>
                </div>
              ))}
              {agency.auditLogs.length === 0 && (
                <p className="px-4 py-6 text-center text-[0.7rem] text-ink-muted">
                  No audit records yet.
                </p>
              )}
            </div>
          </SectionCard>
        </div>

        <div className="space-y-4">
          <SectionCard title="Guardrails in force" description="Agency-level AI rules">
            {agency.settings ? (
              <dl className="space-y-2.5 text-[0.72rem]">
                {[
                  {
                    label: 'Quiet hours',
                    value: agency.settings.quietHoursEnabled
                      ? `${agency.settings.quietHoursStart}–${agency.settings.quietHoursEnd}`
                      : 'Disabled',
                  },
                  { label: 'Auto-assign', value: agency.settings.autoAssign ? 'On' : 'Off' },
                  { label: 'Hot threshold', value: `${agency.settings.hotLeadThreshold}/100` },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between gap-2">
                    <dt className="text-ink-muted">{row.label}</dt>
                    <dd className="font-semibold text-ink">{row.value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="text-[0.72rem] text-ink-muted">No settings record yet.</p>
            )}
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-brand/20 bg-brand-soft/40 px-3 py-2.5">
              <ShieldCheck size={14} className="mt-0.5 shrink-0 text-brand-dark" />
              <p className="text-[0.66rem] leading-5 text-ink">
                Platform admins can change account status and plan, but never read or edit this
                agency&apos;s leads, messages or knowledge base.
              </p>
            </div>
          </SectionCard>

          <SectionCard title="Compliance" description="Recorded status history">
            <div className="space-y-3">
              {[
                {
                  label: 'Created',
                  value: formatDate(agency.createdAt),
                  Icon: Clock3,
                },
                {
                  label: 'Approved',
                  value: agency.approvedAt ? formatDate(agency.approvedAt) : 'Not yet',
                  Icon: CheckCircle2,
                },
                {
                  label: 'Trial ends',
                  value: agency.trialEndsAt ? formatDate(agency.trialEndsAt) : '—',
                  Icon: Clock3,
                },
              ].map((row) => (
                <div key={row.label} className="flex items-center gap-2.5">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-sand text-ink-muted">
                    <row.Icon size={12} />
                  </span>
                  <div className="flex-1">
                    <p className="text-[0.68rem] font-semibold text-ink">{row.label}</p>
                    <p className="text-[0.62rem] text-ink-muted">{row.value}</p>
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
