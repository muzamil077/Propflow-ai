'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowDownRight,
  ArrowUpRight,
  Bot,
  CalendarCheck,
  CheckCircle2,
  Flame,
  Inbox,
  Sparkles,
  Target,
  TrendingUp,
  Users,
  Wrench,
} from 'lucide-react';
import { api } from '@/lib/api';
import { number, sourceLabel, timeAgo } from '@/lib/format';
import { Avatar, TemperatureBadge } from '@/components/badges';
import { ErrorNote, PageHeader, SkeletonPage } from '@/components/ui';
import { useSession } from '@/components/dashboard/session';
import { ProgressBar, SectionCard, StatCard } from '@/components/dashboard/ui';
import type {
  AgentPerformance,
  AiMetrics,
  AnalyticsOverview,
  FunnelStage,
  SourceCount,
  TrendPoint,
} from '@/lib/types';

function shortDate(iso: string) {
  const date = new Date(`${iso}T12:00:00`);
  return date.toLocaleDateString('en-AE', { day: 'numeric', month: 'short' });
}

function weekday(iso: string) {
  const date = new Date(`${iso}T12:00:00`);
  return date.toLocaleDateString('en-AE', { weekday: 'short' });
}

export default function AnalyticsPage() {
  const { user } = useSession();
  const [overview, setOverview] = useState<AnalyticsOverview | null>(null);
  const [funnel, setFunnel] = useState<FunnelStage[]>([]);
  const [trend, setTrend] = useState<TrendPoint[]>([]);
  const [sources, setSources] = useState<SourceCount[]>([]);
  const [agents, setAgents] = useState<AgentPerformance[]>([]);
  const [ai, setAi] = useState<AiMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isAgent = user.role === 'AGENT';

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [nextOverview, nextFunnel, nextTrend, nextSources] = await Promise.all([
        api<AnalyticsOverview>('/analytics/overview'),
        api<FunnelStage[]>('/analytics/funnel'),
        api<TrendPoint[]>('/analytics/trend'),
        api<SourceCount[]>('/analytics/sources'),
      ]);
      setOverview(nextOverview);
      setFunnel(nextFunnel);
      setTrend(nextTrend);
      setSources(nextSources);

      if (!isAgent) {
        const [nextAgents, nextAi] = await Promise.all([
          api<AgentPerformance[]>('/analytics/agents').catch(() => []),
          api<AiMetrics>('/analytics/ai').catch(() => null),
        ]);
        setAgents(nextAgents);
        setAi(nextAi);
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load analytics.');
    } finally {
      setLoading(false);
    }
  }, [isAgent]);

  useEffect(() => {
    void load();
  }, [load]);

  const kpis = overview?.kpis;
  const rates = overview?.rates;
  const maxTrend = useMemo(
    () => Math.max(1, ...trend.map((point) => Math.max(point.leads, point.viewings))),
    [trend],
  );
  const maxSource = useMemo(() => Math.max(1, ...sources.map((item) => item.count)), [sources]);
  const maxFunnel = useMemo(() => Math.max(1, ...funnel.map((stage) => stage.count)), [funnel]);
  const totalSourceCount = sources.reduce((total, item) => total + item.count, 0);
  const topToolMax = Math.max(1, ...(ai?.topTools.map((tool) => tool.count) ?? [1]));

  if (loading && !overview) return <SkeletonPage />;

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Performance"
        title="Analytics"
        description="How the AI and your team turn enquiries into viewings and deals — measured from real pipeline data."
        action={
          <div className="flex items-center gap-2 rounded-xl border border-line bg-white px-3 py-2">
            <TrendingUp size={15} className="text-brand" />
            <span className="text-[0.72rem] font-semibold text-ink">Last 14 days</span>
          </div>
        }
      />

      {error && <ErrorNote message={error} />}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total leads"
          value={number(kpis?.totalLeads ?? 0)}
          hint={`${kpis?.newThisWeek ?? 0} new this week`}
          icon={<Users size={15} />}
          trend={rates?.weekOverWeek}
        />
        <StatCard
          label="Open pipeline"
          value={number(kpis?.openLeads ?? 0)}
          hint={`${kpis?.hotLeads ?? 0} hot right now`}
          icon={<Flame size={15} />}
          tone="amber"
        />
        <StatCard
          label="Conversion"
          value={`${rates?.conversion ?? 0}%`}
          hint={`${kpis?.wonLeads ?? 0} won · ${kpis?.lostLeads ?? 0} lost`}
          icon={<Target size={15} />}
          tone="brand"
        />
        <StatCard
          label="Viewing show rate"
          value={`${rates?.showRate ?? 0}%`}
          hint={`${kpis?.completedViewings ?? 0} completed · ${kpis?.noShowViewings ?? 0} no-show`}
          icon={<CalendarCheck size={15} />}
          tone="ink"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <SectionCard title="Pipeline funnel" description="Leads currently sitting at each stage">
          <div className="space-y-3">
            {funnel.map((stage, index) => {
              const previous = index > 0 ? funnel[index - 1].count : null;
              const conversion =
                previous !== null && previous > 0 ? Math.round((stage.count / previous) * 100) : null;
              return (
                <div key={stage.key}>
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-[0.74rem] font-semibold text-ink">{stage.label}</p>
                    <div className="flex items-center gap-2">
                      {conversion !== null && (
                        <span className="text-[0.6rem] text-ink-muted">{conversion}% of prev.</span>
                      )}
                      <span className="text-[0.78rem] font-extrabold text-ink">{stage.count}</span>
                    </div>
                  </div>
                  <div className="mt-1 h-7 overflow-hidden rounded-lg bg-cream">
                    <div
                      className="flex h-full items-center rounded-lg bg-gradient-to-r from-brand-dark to-brand px-2 transition-all"
                      style={{ width: `${Math.max(2, (stage.count / maxFunnel) * 100)}%` }}
                    >
                      {stage.count > 0 && (
                        <span className="text-[0.58rem] font-bold text-white">
                          {Math.round((stage.count / Math.max(1, kpis?.totalLeads ?? 1)) * 100)}%
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-4 flex items-center justify-between gap-2 rounded-xl bg-cream/70 px-3 py-2.5">
            <p className="text-[0.68rem] leading-5 text-ink-muted">
              Funnel counts are live lead statuses, not historical snapshots. Won + lost + opted out
              are excluded from open stages.
            </p>
            <Link
              href="/dashboard/leads"
              className="flex shrink-0 items-center gap-1 text-[0.68rem] font-semibold text-brand-dark hover:underline"
            >
              Open inbox <ArrowUpRight size={11} />
            </Link>
          </div>
        </SectionCard>

        <SectionCard title="Lead sources" description={`${totalSourceCount} leads attributed`}>
          {sources.length === 0 ? (
            <p className="text-[0.74rem] text-ink-muted">No source data yet.</p>
          ) : (
            <div className="space-y-3">
              {sources.map((item) => (
                <div key={item.source}>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[0.72rem] font-semibold text-ink">{sourceLabel(item.source)}</p>
                    <p className="text-[0.66rem] text-ink-muted">
                      {item.count} · {Math.round((item.count / Math.max(1, totalSourceCount)) * 100)}%
                    </p>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-cream">
                    <div
                      className="h-full rounded-full bg-ink/80"
                      style={{ width: `${(item.count / maxSource) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="mt-4 space-y-2 border-t border-line/70 pt-3">
            <div className="flex items-center justify-between text-[0.68rem]">
              <span className="text-ink-muted">AI-handled conversations</span>
              <span className="font-bold text-ink">{kpis?.aiConversations ?? 0}</span>
            </div>
            <div className="flex items-center justify-between text-[0.68rem]">
              <span className="text-ink-muted">Handed to a human</span>
              <span className="font-bold text-ink">
                {kpis?.humanConversations ?? 0} ({rates?.handover ?? 0}%)
              </span>
            </div>
            <ProgressBar
              value={kpis?.humanConversations ?? 0}
              max={Math.max(1, kpis?.aiConversations ?? 1)}
              tone="ink"
            />
          </div>
        </SectionCard>
      </div>

      <SectionCard title="Lead & viewing volume" description="Created leads and scheduled viewings per day">
        <div className="flex items-end gap-1.5 sm:gap-2" style={{ height: 176 }}>
          {trend.map((point) => (
            <div key={point.date} className="group flex h-full flex-1 flex-col justify-end gap-1">
              <div className="relative flex h-full items-end justify-center gap-[3px]">
                <div
                  className="w-1/2 max-w-3 rounded-t bg-ink/80 transition-all"
                  style={{ height: `${Math.max(2, (point.leads / maxTrend) * 100)}%` }}
                  title={`${point.leads} leads on ${shortDate(point.date)}`}
                />
                <div
                  className="w-1/2 max-w-3 rounded-t bg-brand transition-all"
                  style={{ height: `${Math.max(2, (point.viewings / maxTrend) * 100)}%` }}
                  title={`${point.viewings} viewings on ${shortDate(point.date)}`}
                />
              </div>
              <div className="text-center">
                <p className="text-[0.5rem] font-semibold text-ink-muted sm:text-[0.56rem]">
                  {weekday(point.date)}
                </p>
                <p className="hidden text-[0.5rem] text-ink-muted/70 sm:block">
                  {new Date(`${point.date}T12:00:00`).getDate()}
                </p>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-line/70 pt-3">
          <span className="flex items-center gap-1.5 text-[0.64rem] font-semibold text-ink-muted">
            <span className="h-2 w-2 rounded-sm bg-ink/80" /> Leads created
          </span>
          <span className="flex items-center gap-1.5 text-[0.64rem] font-semibold text-ink-muted">
            <span className="h-2 w-2 rounded-sm bg-brand" /> Viewings scheduled
          </span>
          <span className="ml-auto text-[0.64rem] text-ink-muted">
            {shortDate(trend[0]?.date ?? '')} – {shortDate(trend[trend.length - 1]?.date ?? '')}
          </span>
        </div>
      </SectionCard>

      {!isAgent && (
        <>
          <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
            <SectionCard
              title="Agent performance"
              description="Workload, show rate and wins by team member"
              action={
                <Link
                  href="/dashboard/team"
                  className="flex items-center gap-1 text-[0.66rem] font-semibold text-brand-dark hover:underline"
                >
                  Manage team <ArrowUpRight size={11} />
                </Link>
              }
              bodyClassName="p-0"
            >
              <div className="overflow-x-auto">
                <table className="table-pf">
                  <thead>
                    <tr>
                      <th>Agent</th>
                      <th>Open leads</th>
                      <th>Hot</th>
                      <th>Viewings</th>
                      <th>Completed</th>
                      <th>Won</th>
                      <th>Avg. reply</th>
                    </tr>
                  </thead>
                  <tbody>
                    {agents.map((agent) => {
                      return (
                        <tr key={agent.id}>
                          <td>
                            <div className="flex items-center gap-2.5">
                              <Avatar name={agent.name} src={agent.avatarUrl} size={28} />
                              <div>
                                <p className="text-[0.76rem] font-semibold text-ink">{agent.name}</p>
                                <p className="text-[0.6rem] text-ink-muted">
                                  {agent.title ?? agent.role.toLowerCase()}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="font-semibold text-ink">{agent.assignedLeads}</td>
                          <td>
                            <span className="badge bg-amber-50 text-amber-800">{agent.hotLeads}</span>
                          </td>
                          <td className="text-[0.7rem] text-ink-soft">
                            {agent.upcomingViewings} up
                          </td>
                          <td className="text-[0.7rem] text-ink-soft">{agent.completedViewings}</td>
                          <td className="font-semibold text-ink">{agent.wonLeads}</td>
                          <td className="text-[0.7rem] text-ink-muted">
                            {agent.avgResponseMinutes === null
                              ? '—'
                              : agent.avgResponseMinutes < 60
                                ? `${agent.avgResponseMinutes}m`
                                : `${Math.round(agent.avgResponseMinutes / 60)}h`}
                          </td>
                        </tr>
                      );
                    })}
                    {agents.length === 0 && (
                      <tr>
                        <td colSpan={7} className="py-6 text-center text-[0.72rem] text-ink-muted">
                          No active team members.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </SectionCard>

            <SectionCard title="AI assistant" description="Usage across all conversations">
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: 'Chats', value: ai?.conversations ?? 0 },
                  { label: 'Messages', value: ai?.messages ?? 0 },
                  { label: 'Tool calls', value: ai?.toolCalls ?? 0 },
                ].map((stat) => (
                  <div key={stat.label} className="rounded-xl bg-cream px-2.5 py-2 text-center">
                    <p className="text-[1.05rem] font-extrabold leading-none text-ink">
                      {number(stat.value)}
                    </p>
                    <p className="mt-1 text-[0.54rem] font-bold uppercase tracking-wide text-ink-muted">
                      {stat.label}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-4">
                <p className="flex items-center gap-1.5 text-[0.62rem] font-bold uppercase tracking-[0.1em] text-ink-muted">
                  <Wrench size={10} /> Most-used tools
                </p>
                <div className="mt-2 space-y-2">
                  {ai?.topTools.length ? (
                    ai.topTools.map((tool) => (
                      <div key={tool.name}>
                        <div className="flex items-center justify-between gap-2 text-[0.66rem]">
                          <code className="text-ink-soft">{tool.name}</code>
                          <span className="font-bold text-ink">{tool.count}</span>
                        </div>
                        <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-cream">
                          <div
                            className="h-full rounded-full bg-brand"
                            style={{ width: `${(tool.count / topToolMax) * 100}%` }}
                          />
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-[0.68rem] text-ink-muted">No tool calls recorded yet.</p>
                  )}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between rounded-xl border border-line/70 px-3 py-2">
                <div className="flex items-center gap-2">
                  <Bot size={14} className="text-brand-dark" />
                  <span className="text-[0.68rem] text-ink-muted">Handover rate</span>
                </div>
                <span className="text-[0.78rem] font-extrabold text-ink">{rates?.handover ?? 0}%</span>
              </div>
              {ai && ai.tokens.costUsd > 0 && (
                <p className="mt-2 text-[0.6rem] text-ink-muted">
                  Model spend (30d): ${ai.tokens.costUsd.toFixed(2)} · {number(ai.tokens.input)} in /{' '}
                  {number(ai.tokens.output)} out tokens
                </p>
              )}
            </SectionCard>
          </div>

          <SectionCard
            title="Recent AI conversations"
            description="The latest chats and how each one ended up"
            action={
              <span className="badge bg-cream text-ink-muted">
                <Sparkles size={10} /> Live
              </span>
            }
            bodyClassName="p-0"
          >
            <div className="divide-y divide-line/70">
              {(ai?.recent ?? []).map((conversation) => (
                <Link
                  key={conversation.id}
                  href={`/dashboard/leads/${conversation.lead.id}`}
                  className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-cream/60"
                >
                  <Avatar
                    name={`${conversation.lead.firstName} ${conversation.lead.lastName ?? ''}`}
                    size={32}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-[0.76rem] font-bold text-ink">
                        {conversation.lead.firstName} {conversation.lead.lastName}
                      </p>
                      <TemperatureBadge
                        temperature={conversation.lead.temperature}
                        score={conversation.lead.score}
                        showScore={false}
                      />
                      <span
                        className={`badge ${
                          conversation.mode === 'HUMAN'
                            ? 'bg-amber-50 text-amber-800'
                            : 'bg-brand-soft text-brand-dark'
                        }`}
                      >
                        {conversation.mode === 'HUMAN' ? 'agent' : 'AI'}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[0.66rem] text-ink-muted">
                      {conversation.summary ??
                        `${conversation._count.messages} messages · ${conversation._count.toolCalls} tool calls`}
                      {conversation.assignedAgent ? ` · ${conversation.assignedAgent.name}` : ''}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-[0.62rem] text-ink-muted">
                      {conversation.lastMessageAt ? timeAgo(conversation.lastMessageAt) : '—'}
                    </p>
                    <ArrowUpRight size={12} className="ml-auto mt-1 text-ink-muted" />
                  </div>
                </Link>
              ))}
              {!ai?.recent.length && (
                <p className="px-4 py-8 text-center text-[0.72rem] text-ink-muted">
                  No AI conversations yet.
                </p>
              )}
            </div>
          </SectionCard>
        </>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: 'Available listings',
            value: `${kpis?.availableProperties ?? 0}/${kpis?.totalProperties ?? 0}`,
            hint: 'Live inventory the AI can quote',
            Icon: CheckCircle2,
          },
          {
            label: 'Upcoming viewings',
            value: kpis?.upcomingViewings ?? 0,
            hint: `${kpis?.viewingsThisMonth ?? 0} scheduled this month`,
            Icon: CalendarCheck,
          },
          {
            label: 'Active follow-ups',
            value: kpis?.activeFollowUps ?? 0,
            hint: 'Consent-aware email sequences',
            Icon: Inbox,
          },
          {
            label: 'Opted out',
            value: kpis?.optedOut ?? 0,
            hint: 'Suppressed from all marketing',
            Icon: Target,
          },
        ].map((item) => (
          <div key={item.label} className="card flex items-start gap-3 p-4">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-sand text-ink">
              <item.Icon size={14} />
            </span>
            <div>
              <p className="text-[0.92rem] font-extrabold leading-none text-ink">{item.value}</p>
              <p className="mt-1 text-[0.6rem] font-bold uppercase tracking-wide text-ink-muted">
                {item.label}
              </p>
              <p className="mt-1 text-[0.62rem] leading-4 text-ink-muted">{item.hint}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-2 rounded-xl border border-dashed border-line bg-white/60 px-4 py-3 text-[0.66rem] leading-5 text-ink-muted">
        <ArrowDownRight size={13} className="shrink-0 text-brand-dark" />
        Metrics are computed from the agency&apos;s own records only. Agents see their assigned
        pipeline; managers and owners see the full agency.
      </div>
    </div>
  );
}
