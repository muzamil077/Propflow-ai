'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  Bot,
  CalendarCheck,
  CheckCircle2,
  Flame,
  Inbox,
  Play,
  Sparkles,
  Target,
  TrendingUp,
  Users,
} from 'lucide-react';
import { api } from '@/lib/api';
import { formatDate, formatTime, number, timeAgo } from '@/lib/format';
import { Avatar, StatusBadge, TemperatureBadge } from '@/components/badges';
import { EmptyState, ErrorNote, PageHeader, SkeletonPage } from '@/components/ui';
import { useSession } from '@/components/dashboard/session';
import { ProgressBar, SectionCard, StatCard } from '@/components/dashboard/ui';
import type {
  AiMetrics,
  AnalyticsOverview,
  FunnelStage,
  TrendPoint,
} from '@/lib/types';

interface OverviewData {
  overview: AnalyticsOverview;
  funnel: FunnelStage[];
  trend: TrendPoint[];
  ai: AiMetrics | null;
}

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

export default function DashboardOverviewPage() {
  const { user, agency } = useSession();
  const [data, setData] = useState<OverviewData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [runResult, setRunResult] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [overview, funnel, trend, ai] = await Promise.all([
        api<AnalyticsOverview>('/analytics/overview'),
        api<FunnelStage[]>('/analytics/funnel'),
        api<TrendPoint[]>('/analytics/trend'),
        api<AiMetrics>('/analytics/ai').catch(() => null),
      ]);
      setData({ overview, funnel, trend, ai });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load the overview.');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function runFollowUps() {
    setRunning(true);
    setRunResult(null);
    try {
      const result = await api<{ processed?: number; sent?: number; skipped?: number }>(
        '/follow-ups/run',
        { method: 'POST' },
      );
      setRunResult(
        `Queue processed — ${result.sent ?? result.processed ?? 0} sent, ${
          result.skipped ?? 0
        } skipped by quiet hours or consent.`,
      );
      await load();
    } catch (caught) {
      setRunResult(caught instanceof Error ? caught.message : 'The queue could not be processed.');
    } finally {
      setRunning(false);
    }
  }

  if (!data) {
    return (
      <div>
        {error ? <ErrorNote message={error} /> : <SkeletonPage />}
      </div>
    );
  }

  const { overview, funnel, trend, ai } = data;
  const { kpis, rates } = overview;
  const aiHandled =
    kpis.aiConversations > 0
      ? Math.round(((kpis.aiConversations - kpis.humanConversations) / kpis.aiConversations) * 100)
      : 100;
  const maxTrend = Math.max(1, ...trend.map((point) => Math.max(point.leads, point.viewings)));
  const maxFunnel = Math.max(1, ...funnel.map((stage) => stage.count));
  const canManage = user.role === 'AGENCY_OWNER' || user.role === 'MANAGER';

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={`${formatDate(new Date())} · Dubai`}
        title={`${greeting()}, ${user.name.split(' ')[0]}`}
        description={`Here is what is happening across ${agency?.name ?? 'your agency'} today. ${
          kpis.hotLeads > 0 ? `${kpis.hotLeads} hot leads need a human touch.` : 'No hot leads waiting.'
        }`}
        action={
          <div className="flex flex-wrap gap-2">
            {canManage && (
              <button
                type="button"
                onClick={() => void runFollowUps()}
                disabled={running}
                className="btn btn-secondary btn-sm"
              >
                <Play size={13} /> {running ? 'Running…' : 'Run follow-up queue'}
              </button>
            )}
            <Link href="/dashboard/leads" className="btn btn-primary btn-sm">
              Open leads <ArrowRight size={14} />
            </Link>
          </div>
        }
      />

      {runResult && (
        <div className="rounded-xl border border-brand/25 bg-brand-soft/60 px-4 py-2.5 text-[0.75rem] text-ink">
          {runResult}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Open leads"
          value={kpis.openLeads}
          icon={<Inbox size={15} />}
          hint={`${kpis.newThisWeek} new this week`}
          trend={rates.weekOverWeek}
        />
        <StatCard
          label="Hot leads"
          value={kpis.hotLeads}
          icon={<Flame size={15} />}
          tone="red"
          hint="Score 70+ and still open"
        />
        <StatCard
          label="Viewings this month"
          value={kpis.viewingsThisMonth}
          icon={<CalendarCheck size={15} />}
          tone="brand"
          hint={`${kpis.upcomingViewings} upcoming · ${rates.showRate}% show rate`}
        />
        <StatCard
          label="AI handled"
          value={`${aiHandled}%`}
          icon={<Bot size={15} />}
          tone="ink"
          hint={`${kpis.aiConversations} conversations · ${kpis.humanConversations} handed over`}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <SectionCard
          title="Lead flow"
          description="New leads and viewings over the last 14 days"
          action={
            <div className="flex items-center gap-3 text-[0.62rem] font-semibold text-ink-muted">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-brand" /> Leads
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-ink" /> Viewings
              </span>
            </div>
          }
        >
          <div className="flex h-44 items-end gap-1.5 sm:gap-2">
            {trend.map((point, index) => (
              <div key={point.date} className="group flex flex-1 flex-col items-center gap-1">
                <div className="flex h-36 w-full items-end justify-center gap-[2px]">
                  <span
                    className="w-[45%] rounded-t-[3px] bg-brand/80 transition-colors group-hover:bg-brand"
                    style={{ height: `${Math.max(3, (point.leads / maxTrend) * 100)}%` }}
                    title={`${point.leads} leads`}
                  />
                  <span
                    className="w-[45%] rounded-t-[3px] bg-ink/75 transition-colors group-hover:bg-ink"
                    style={{ height: `${Math.max(3, (point.viewings / maxTrend) * 100)}%` }}
                    title={`${point.viewings} viewings`}
                  />
                </div>
                <span className="text-[0.55rem] font-medium text-ink-muted">
                  {index % 2 === 0
                    ? new Date(`${point.date}T00:00:00Z`).toLocaleDateString('en-AE', {
                        day: 'numeric',
                        month: 'short',
                        timeZone: 'UTC',
                      })
                    : ''}
                </span>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard title="Pipeline" description="Current leads by stage">
          <div className="space-y-3">
            {funnel.map((stage) => (
              <div key={stage.key}>
                <div className="mb-1 flex items-center justify-between text-[0.7rem]">
                  <span className="font-semibold text-ink-soft">{stage.label}</span>
                  <span className="font-bold text-ink">{stage.count}</span>
                </div>
                <ProgressBar
                  value={stage.count}
                  max={maxFunnel}
                  tone={stage.key === 'WON' ? 'brand' : stage.key === 'NEW' ? 'ink' : 'amber'}
                />
              </div>
            ))}
          </div>
          <Link
            href="/dashboard/analytics"
            className="mt-4 flex items-center justify-between rounded-lg bg-cream px-3 py-2 text-[0.7rem] font-semibold text-ink-muted hover:text-ink"
          >
            Full funnel and conversion
            <ArrowUpRight size={12} />
          </Link>
        </SectionCard>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.35fr_1fr]">
        <SectionCard
          title="Recent leads"
          description="Newest enquiries across every source"
          action={
            <Link
              href="/dashboard/leads"
              className="text-[0.7rem] font-semibold text-brand-dark hover:underline"
            >
              View all
            </Link>
          }
          bodyClassName="p-0"
        >
          {overview.recentLeads.length === 0 ? (
            <div className="p-5">
              <EmptyState title="No leads yet" body="New enquiries will appear here." />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="table-pf">
                <thead>
                  <tr>
                    <th>Lead</th>
                    <th>Property</th>
                    <th>Status</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {overview.recentLeads.map((lead) => (
                    <tr key={lead.id} className="cursor-pointer">
                      <td>
                        <Link
                          href={`/dashboard/leads/${lead.id}`}
                          className="flex items-center gap-2.5"
                        >
                          <Avatar
                            name={`${lead.firstName} ${lead.lastName ?? ''}`}
                            size={30}
                          />
                          <span>
                            <span className="block text-[0.78rem] font-semibold text-ink">
                              {lead.firstName} {lead.lastName}
                            </span>
                            <span className="block text-[0.62rem] text-ink-muted">
                              {lead.reference}
                            </span>
                          </span>
                        </Link>
                      </td>
                      <td>
                        <span className="block max-w-[180px] truncate text-[0.72rem] text-ink-soft">
                          {lead.primaryProperty?.title ?? 'General enquiry'}
                        </span>
                        <span className="block text-[0.62rem] text-ink-muted">
                          {lead.primaryProperty?.community ?? 'No specific area'}
                        </span>
                      </td>
                      <td>
                        <div className="flex flex-col gap-1">
                          <TemperatureBadge
                            temperature={lead.temperature}
                            score={lead.score}
                          />
                          <StatusBadge status={lead.status} />
                        </div>
                      </td>
                      <td className="whitespace-nowrap text-[0.68rem] text-ink-muted">
                        {timeAgo(lead.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Upcoming viewings"
          description="Next appointments on the calendar"
          action={
            <Link
              href="/dashboard/viewings"
              className="text-[0.7rem] font-semibold text-brand-dark hover:underline"
            >
              View all
            </Link>
          }
          bodyClassName="p-3"
        >
          {overview.upcomingViewings.length === 0 ? (
            <EmptyState
              icon={<CalendarCheck size={18} />}
              title="No upcoming viewings"
              body="The AI books viewings against agent availability."
            />
          ) : (
            <div className="space-y-2">
              {overview.upcomingViewings.map((viewing) => {
                const date = new Date(viewing.startsAt);
                return (
                  <Link
                    key={viewing.id}
                    href="/dashboard/viewings"
                    className="flex items-center gap-3 rounded-xl border border-line/70 bg-white p-2.5 transition-colors hover:border-brand/35"
                  >
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-sand text-center">
                      <span>
                        <span className="block text-[0.55rem] font-bold uppercase tracking-wide text-ink-muted">
                          {date.toLocaleDateString('en-AE', {
                            month: 'short',
                            timeZone: 'Asia/Dubai',
                          })}
                        </span>
                        <span className="block text-base font-extrabold leading-none text-ink">
                          {date.toLocaleDateString('en-AE', {
                            day: 'numeric',
                            timeZone: 'Asia/Dubai',
                          })}
                        </span>
                      </span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[0.75rem] font-semibold text-ink">
                        {viewing.property.title}
                      </span>
                      <span className="block truncate text-[0.64rem] text-ink-muted">
                        {viewing.lead.firstName} {viewing.lead.lastName ?? ''} ·{' '}
                        {formatTime(viewing.startsAt)} · {viewing.agent.name}
                      </span>
                    </span>
                    <ArrowUpRight size={13} className="shrink-0 text-ink-muted" />
                  </Link>
                );
              })}
            </div>
          )}
        </SectionCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <SectionCard
          title="Conversion"
          description="All-time lead outcomes"
          className="lg:col-span-1"
        >
          <div className="flex items-center gap-4">
            <div className="relative grid h-20 w-20 shrink-0 place-items-center">
              <svg width="80" height="80" className="-rotate-90">
                <circle cx="40" cy="40" r="34" fill="none" stroke="#eeeae1" strokeWidth="8" />
                <circle
                  cx="40"
                  cy="40"
                  r="34"
                  fill="none"
                  stroke="#0E9F6E"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 34}
                  strokeDashoffset={
                    2 * Math.PI * 34 * (1 - Math.min(100, rates.conversion) / 100)
                  }
                />
              </svg>
              <span className="absolute text-lg font-extrabold text-ink">{rates.conversion}%</span>
            </div>
            <div className="text-[0.72rem] leading-5 text-ink-muted">
              <p className="font-semibold text-ink">
                {kpis.wonLeads} won · {kpis.lostLeads} lost
              </p>
              <p className="mt-1">{kpis.openLeads} leads still open</p>
              <p>{kpis.optedOut} opted out of marketing</p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <div className="rounded-lg bg-cream px-3 py-2">
              <p className="text-[0.58rem] font-bold uppercase tracking-wide text-ink-muted">
                Show rate
              </p>
              <p className="mt-0.5 text-sm font-extrabold text-ink">{rates.showRate}%</p>
            </div>
            <div className="rounded-lg bg-cream px-3 py-2">
              <p className="text-[0.58rem] font-bold uppercase tracking-wide text-ink-muted">
                Handover
              </p>
              <p className="mt-0.5 text-sm font-extrabold text-ink">{rates.handover}%</p>
            </div>
          </div>
        </SectionCard>

        <SectionCard
          title="AI activity"
          description="Assistant workload and tool usage"
          className="lg:col-span-2"
        >
          {ai ? (
            <div className="grid gap-4 sm:grid-cols-[1fr_1.1fr]">
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: 'Conversations', value: number(ai.conversations), Icon: Bot },
                  { label: 'Messages', value: number(ai.messages), Icon: Inbox },
                  { label: 'Tool calls', value: number(ai.toolCalls), Icon: Sparkles },
                  { label: 'Handovers', value: number(ai.handovers), Icon: Users },
                ].map((stat) => (
                  <div key={stat.label} className="rounded-xl border border-line/70 bg-cream/60 p-3">
                    <stat.Icon size={13} className="text-brand-dark" />
                    <p className="mt-1.5 text-lg font-extrabold leading-none text-ink">
                      {stat.value}
                    </p>
                    <p className="mt-1 text-[0.58rem] font-semibold uppercase tracking-wide text-ink-muted">
                      {stat.label}
                    </p>
                  </div>
                ))}
              </div>
              <div>
                <p className="text-[0.64rem] font-bold uppercase tracking-[0.12em] text-ink-muted">
                  Most-used tools
                </p>
                <div className="mt-2 space-y-2">
                  {ai.topTools.slice(0, 5).map((tool) => (
                    <div key={tool.name} className="flex items-center gap-2">
                      <span className="w-32 truncate font-mono text-[0.64rem] text-ink-soft">
                        {tool.name}
                      </span>
                      <ProgressBar
                        value={tool.count}
                        max={Math.max(1, ...ai.topTools.map((entry) => entry.count))}
                        className="flex-1"
                      />
                      <span className="w-5 text-right text-[0.64rem] font-bold text-ink">
                        {tool.count}
                      </span>
                    </div>
                  ))}
                  {ai.topTools.length === 0 && (
                    <p className="text-[0.7rem] text-ink-muted">No tool calls recorded yet.</p>
                  )}
                </div>
                <p className="mt-3 text-[0.62rem] text-ink-muted">
                  {number(ai.tokens.input + ai.tokens.output)} tokens · $
                  {ai.tokens.costUsd.toFixed(2)} provider cost (mock)
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3 text-[0.75rem] text-ink-muted">
              <Target size={16} /> AI metrics are available to managers and owners.
            </div>
          )}
        </SectionCard>
      </div>

      <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-brand/20 bg-brand-soft/40 px-5 py-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand text-white">
            <CheckCircle2 size={16} />
          </span>
          <div>
            <p className="text-[0.82rem] font-bold text-ink">
              Guardrails are active on every conversation
            </p>
            <p className="mt-0.5 text-[0.7rem] leading-5 text-ink-muted">
              Quiet hours {agency?.name ? '21:00–08:00 GST' : 'are enabled'} · consent recorded ·
              AI never negotiates or confirms a deal.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <TrendingUp size={14} className="text-brand-dark" />
          <span className="text-[0.68rem] font-semibold text-brand-dark">
            {kpis.activeFollowUps} active follow-up sequences
          </span>
        </div>
      </div>
    </div>
  );
}
