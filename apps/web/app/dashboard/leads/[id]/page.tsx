'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  ArrowUpRight,
  Ban,
  Bot,
  CalendarCheck,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Mail,
  MailCheck,
  MailX,
  MessageSquare,
  Pause,
  Phone,
  Play,
  Send,
  ShieldCheck,
  Sparkles,
  StickyNote,
  UserCog,
  UserRound,
  XCircle,
} from 'lucide-react';
import { LEAD_STATUS_LABELS, type LeadStatus } from '@propflow/shared';
import { api } from '@/lib/api';
import { formatAed, formatDate, formatDateTime, formatTime, sourceLabel, timeAgo } from '@/lib/format';
import { Avatar, ModeBadge, ScoreRing, StatusBadge, TemperatureBadge } from '@/components/badges';
import { EmptyState, ErrorNote, SkeletonPage } from '@/components/ui';
import { useSession } from '@/components/dashboard/session';
import { SectionCard, Tabs } from '@/components/dashboard/ui';
import type { AgentOption, LeadDetail, LeadSummary } from '@/lib/types';

const STATUSES = Object.keys(LEAD_STATUS_LABELS) as LeadStatus[];

const MESSAGE_STYLES: Record<string, { wrapper: string; bubble: string; label?: string }> = {
  USER: {
    wrapper: 'justify-end',
    bubble: 'rounded-br-md bg-ink text-white',
  },
  ASSISTANT: {
    wrapper: 'justify-start',
    bubble: 'rounded-bl-md border border-line bg-white text-ink-soft',
    label: 'AI assistant',
  },
  AGENT: {
    wrapper: 'justify-start',
    bubble: 'rounded-bl-md border border-amber-200 bg-amber-50 text-ink',
    label: 'Agent',
  },
  SYSTEM: {
    wrapper: 'justify-center',
    bubble: 'bg-sand text-ink-muted',
  },
};

function contactLine(lead: LeadDetail) {
  return lead.email ?? lead.phone ?? 'No contact details yet';
}

export default function LeadDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { user } = useSession();
  const [lead, setLead] = useState<LeadDetail | null>(null);
  const [agents, setAgents] = useState<AgentOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'conversation' | 'activity'>('conversation');
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [note, setNote] = useState('');
  const transcriptRef = useRef<HTMLDivElement>(null);

  const canManage = user.role === 'AGENCY_OWNER' || user.role === 'MANAGER';

  const load = useCallback(
    async (quiet = false) => {
      if (!quiet) setLoading(true);
      setError(null);
      try {
        const data = await api<LeadDetail>(`/leads/${id}`);
        setLead(data);
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : 'Could not load this lead.');
      } finally {
        setLoading(false);
      }
    },
    [id],
  );

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    api<AgentOption[]>('/agencies/me/agents')
      .then(setAgents)
      .catch(() => setAgents([]));
  }, []);

  const conversation = lead?.conversations?.[0];
  const mode = conversation?.mode ?? 'AI';
  const messages = conversation?.messages ?? [];

  useEffect(() => {
    if (tab !== 'conversation') return;
    const node = transcriptRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages.length, tab, busy]);

  // While the AI is handling the conversation, refresh so new replies appear.
  useEffect(() => {
    if (!lead || mode !== 'AI') return;
    const interval = window.setInterval(() => void load(true), 8000);
    return () => window.clearInterval(interval);
  }, [lead, mode, load]);

  async function act(label: string, run: () => Promise<unknown>, success: string) {
    setBusy(label);
    setError(null);
    setNotice(null);
    try {
      await run();
      setNotice(success);
      await load(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'That action could not be completed.');
    } finally {
      setBusy(null);
    }
  }

  async function sendMessage() {
    const content = draft.trim();
    if (!content) return;
    setBusy('message');
    setError(null);
    try {
      await api(`/leads/${id}/messages`, {
        method: 'POST',
        body: JSON.stringify({ content }),
      });
      setDraft('');
      await load(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The message could not be sent.');
    } finally {
      setBusy(null);
    }
  }

  async function addNote() {
    const body = note.trim();
    if (!body) return;
    setBusy('note');
    setError(null);
    try {
      await api(`/leads/${id}/notes`, { method: 'POST', body: JSON.stringify({ body }) });
      setNote('');
      await load(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The note could not be saved.');
    } finally {
      setBusy(null);
    }
  }

  if (loading && !lead) {
    return <SkeletonPage />;
  }

  if (!lead) {
    return (
      <div className="space-y-4">
        <Link href="/dashboard/leads" className="btn btn-secondary btn-sm">
          <ArrowLeft size={14} /> Back to leads
        </Link>
        <ErrorNote message={error ?? 'This lead could not be found.'} />
      </div>
    );
  }

  const scoreReasons = lead.scores?.[0]?.reasons ?? lead.scoreReasons ?? [];
  const latestScore = lead.scores?.[0];
  const activeFollowUp = lead.followUpSequence;
  const isOptedOut = lead.status === 'OPTED_OUT' || Boolean(lead.optOut);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/dashboard/leads"
          className="flex items-center gap-1.5 text-[0.75rem] font-semibold text-ink-muted hover:text-ink"
        >
          <ArrowLeft size={14} /> All leads
        </Link>
        <span className="text-[0.66rem] text-ink-muted">
          Last activity {timeAgo(lead.lastActivityAt)} · Created {formatDate(lead.createdAt)}
        </span>
      </div>

      <div className="card p-5">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <Avatar name={`${lead.firstName} ${lead.lastName ?? ''}`} size={56} />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
                  {lead.firstName} {lead.lastName}
                </h1>
                <TemperatureBadge temperature={lead.temperature} score={lead.score} />
                <StatusBadge status={lead.status} />
                <ModeBadge mode={mode} />
              </div>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.74rem] text-ink-muted">
                <span className="font-semibold text-ink-soft">{lead.reference}</span>
                <span className="flex items-center gap-1">
                  <Mail size={11} /> {lead.email ?? 'No email'}
                </span>
                <span className="flex items-center gap-1">
                  <Phone size={11} /> {lead.phone ?? 'No phone'}
                </span>
                <span className="flex items-center gap-1">
                  <Sparkles size={11} /> {sourceLabel(lead.source)}
                </span>
              </p>
              <p className="mt-2 text-[0.72rem] text-ink-muted">
                {lead.primaryProperty ? (
                  <Link
                    href={`/dashboard/properties?search=${encodeURIComponent(lead.primaryProperty.title)}`}
                    className="inline-flex items-center gap-1 font-semibold text-brand-dark hover:underline"
                  >
                    {lead.primaryProperty.title}
                    <ArrowUpRight size={11} />
                  </Link>
                ) : (
                  'General enquiry — no specific listing'
                )}
                {lead.intent && lead.intent !== 'UNKNOWN' ? ` · intent to ${lead.intent.toLowerCase()}` : ''}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 rounded-xl border border-line bg-cream/60 px-3 py-2">
              <ScoreRing score={lead.score} size={42} />
              <div>
                <p className="text-[0.58rem] font-bold uppercase tracking-wide text-ink-muted">
                  Lead score
                </p>
                <p className="text-[0.7rem] font-semibold text-ink">
                  {lead.temperature.toLowerCase()} · {latestScore ? latestScore.source.toLowerCase() : 'seed'}
                </p>
              </div>
            </div>
            {mode === 'HUMAN' ? (
              <button
                type="button"
                onClick={() =>
                  void act('release', () => api(`/leads/${id}/release`, { method: 'POST' }), 'Conversation handed back to the AI.')
                }
                disabled={busy !== null}
                className="btn btn-secondary btn-sm"
              >
                <Bot size={14} /> {busy === 'release' ? 'Handing back…' : 'Hand back to AI'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  void act('takeover', () => api(`/leads/${id}/takeover`, { method: 'POST' }), 'You have taken over. The AI is paused for this conversation.')
                }
                disabled={busy !== null}
                className="btn btn-primary btn-sm"
              >
                <UserCog size={14} /> {busy === 'takeover' ? 'Taking over…' : 'Take over'}
              </button>
            )}
          </div>
        </div>

        {notice && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-brand/25 bg-brand-soft/60 px-3.5 py-2.5">
            <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-brand-dark" />
            <p className="text-[0.74rem] leading-5 text-ink">{notice}</p>
          </div>
        )}
        {error && <div className="mt-4"><ErrorNote message={error} /></div>}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.55fr_1fr]">
        <div className="space-y-4">
          <Tabs
            tabs={[
              { key: 'conversation', label: 'Conversation', count: messages.length },
              {
                key: 'activity',
                label: 'Activity',
                count: (lead.statusHistory?.length ?? 0) + (lead.notes?.length ?? 0),
              },
            ]}
            active={tab}
            onChange={(key) => setTab(key as 'conversation' | 'activity')}
          />

          {tab === 'conversation' ? (
            <section className="card flex flex-col overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/70 px-4 py-3">
                <div className="flex items-center gap-2">
                  <span
                    className={`grid h-8 w-8 place-items-center rounded-full ${
                      mode === 'HUMAN'
                        ? 'bg-amber-100 text-amber-700'
                        : mode === 'CLOSED'
                          ? 'bg-slate-100 text-slate-500'
                          : 'bg-brand-soft text-brand-dark'
                    }`}
                  >
                    {mode === 'HUMAN' ? <UserRound size={15} /> : <Bot size={15} />}
                  </span>
                  <div>
                    <p className="text-[0.8rem] font-bold text-ink">
                      {mode === 'HUMAN'
                        ? `${conversation?.assignedAgent?.name ?? 'An agent'} is handling this chat`
                        : mode === 'CLOSED'
                          ? 'Conversation closed'
                          : 'AI assistant transcript'}
                    </p>
                    <p className="text-[0.62rem] text-ink-muted">
                      {conversation?._count?.toolCalls ?? 0} tool calls ·{' '}
                      {conversation?.lastMessageAt ? `last message ${timeAgo(conversation.lastMessageAt)}` : 'no messages yet'}
                    </p>
                  </div>
                </div>
                {conversation && (
                  <span className="badge bg-cream text-ink-muted">
                    <ShieldCheck size={10} /> Agency-scoped
                  </span>
                )}
              </div>

              <div
                ref={transcriptRef}
                className="max-h-[560px] min-h-[320px] flex-1 space-y-3 overflow-y-auto bg-cream/50 px-4 py-4"
              >
                {messages.length === 0 ? (
                  <EmptyState
                    icon={<MessageSquare size={18} />}
                    title="No conversation yet"
                    body="This lead came from a form or import. Use the composer to start the conversation."
                  />
                ) : (
                  messages.map((message) => {
                    const style = MESSAGE_STYLES[message.role] ?? MESSAGE_STYLES.ASSISTANT;
                    return (
                      <div key={message.id} className={`flex ${style.wrapper}`}>
                        <div className={`max-w-[86%] rounded-2xl px-3.5 py-2.5 text-[0.79rem] leading-[1.55] shadow-sm ${style.bubble}`}>
                          {style.label && (
                            <span className="mb-1 flex items-center gap-1 text-[0.58rem] font-bold uppercase tracking-[0.12em] opacity-70">
                              {message.role === 'AGENT' ? <UserRound size={9} /> : <Bot size={9} />}
                              {style.label}
                              {message.agentId && conversation?.assignedAgent
                                ? ` · ${conversation.assignedAgent.name.split(' ')[0]}`
                                : ''}
                            </span>
                          )}
                          <span className="whitespace-pre-line">{message.content}</span>
                          <span
                            className={`mt-1 block text-[0.55rem] ${
                              message.role === 'USER' ? 'text-white/40' : 'text-ink-muted/70'
                            }`}
                          >
                            {formatTime(message.createdAt)}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="border-t border-line bg-white px-4 py-3">
                {mode === 'HUMAN' ? (
                  <form
                    onSubmit={(event) => {
                      event.preventDefault();
                      void sendMessage();
                    }}
                  >
                    <div className="flex items-end gap-2">
                      <textarea
                        value={draft}
                        onChange={(event) => setDraft(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' && !event.shiftKey) {
                            event.preventDefault();
                            void sendMessage();
                          }
                        }}
                        rows={2}
                        maxLength={2000}
                        placeholder="Reply as the agent — this pauses the AI and reaches the lead instantly…"
                        className="textarea min-h-[46px] flex-1 resize-none"
                      />
                      <button
                        type="submit"
                        disabled={!draft.trim() || busy !== null}
                        className="btn btn-primary btn-sm h-[46px] shrink-0"
                      >
                        {busy === 'message' ? 'Sending…' : <><Send size={14} /> Send</>}
                      </button>
                    </div>
                    <p className="mt-1.5 text-[0.6rem] text-ink-muted">
                      Sending as {user.name} · the lead sees this in the live chat widget.
                    </p>
                  </form>
                ) : (
                  <div className="flex flex-col gap-2 rounded-xl bg-cream/70 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="flex items-start gap-2 text-[0.72rem] leading-5 text-ink-muted">
                      <Bot size={14} className="mt-0.5 shrink-0 text-brand-dark" />
                      The AI is handling this conversation. Take over to reply personally — the AI
                      will pause immediately.
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        void act('takeover', () => api(`/leads/${id}/takeover`, { method: 'POST' }), 'You have taken over. The AI is paused for this conversation.')
                      }
                      disabled={busy !== null}
                      className="btn btn-primary btn-sm shrink-0"
                    >
                      <UserCog size={13} /> Take over
                    </button>
                  </div>
                )}
              </div>
            </section>
          ) : (
            <div className="space-y-4">
              <SectionCard title="Status history" description="Every pipeline change is recorded">
                {lead.statusHistory && lead.statusHistory.length > 0 ? (
                  <ol className="relative space-y-4 border-l border-line pl-4">
                    {lead.statusHistory.map((entry) => (
                      <li key={entry.id} className="relative">
                        <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-brand" />
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge status={entry.toStatus} />
                          {entry.fromStatus && (
                            <span className="text-[0.62rem] text-ink-muted">
                              from {LEAD_STATUS_LABELS[entry.fromStatus as LeadStatus] ?? entry.fromStatus}
                            </span>
                          )}
                          <span className="text-[0.6rem] text-ink-muted">· {timeAgo(entry.createdAt)}</span>
                        </div>
                        <p className="mt-1 text-[0.7rem] text-ink-soft">
                          {entry.reason ?? 'Status updated'}
                          {entry.changedBy ? ` — ${entry.changedBy.name}` : ''}
                        </p>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="text-[0.74rem] text-ink-muted">No status changes recorded yet.</p>
                )}
              </SectionCard>

              <SectionCard title="Assignments" description="Ownership history for this lead">
                {lead.assignments && lead.assignments.length > 0 ? (
                  <div className="space-y-2">
                    {lead.assignments.map((assignment) => (
                      <div
                        key={assignment.id}
                        className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 ${
                          assignment.isActive ? 'border-brand/25 bg-brand-soft/40' : 'border-line/70 bg-white'
                        }`}
                      >
                        <Avatar name={assignment.agent.name} size={28} />
                        <div className="min-w-0 flex-1">
                          <p className="text-[0.76rem] font-semibold text-ink">
                            {assignment.agent.name}
                            {assignment.isActive && (
                              <span className="ml-1.5 text-[0.6rem] font-bold uppercase tracking-wide text-brand-dark">
                                current
                              </span>
                            )}
                          </p>
                          <p className="text-[0.62rem] text-ink-muted">
                            {assignment.reason ?? 'Assigned'} · {formatDateTime(assignment.createdAt)}
                            {assignment.assignedBy ? ` by ${assignment.assignedBy.name}` : ''}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[0.74rem] text-ink-muted">This lead has never been assigned.</p>
                )}
              </SectionCard>

              <SectionCard title="Consent & opt-out" description="Recorded with source and timestamp">
                <div className="space-y-2">
                  {isOptedOut && (
                    <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5">
                      <Ban size={14} className="mt-0.5 shrink-0 text-red-600" />
                      <div>
                        <p className="text-[0.76rem] font-bold text-red-800">Opted out of marketing</p>
                        <p className="text-[0.66rem] text-red-700">
                          {lead.optOut?.reason ?? 'No reason recorded'} ·{' '}
                          {lead.optOut ? formatDateTime(lead.optOut.createdAt) : ''}
                        </p>
                      </div>
                    </div>
                  )}
                  {lead.consentRecords && lead.consentRecords.length > 0 ? (
                    lead.consentRecords.map((record) => (
                      <div
                        key={record.id}
                        className="flex items-center justify-between gap-3 rounded-lg border border-line/70 bg-white px-3 py-2"
                      >
                        <div className="flex items-center gap-2">
                          {record.granted ? (
                            <MailCheck size={14} className="text-brand-dark" />
                          ) : (
                            <MailX size={14} className="text-red-500" />
                          )}
                          <div>
                            <p className="text-[0.72rem] font-semibold text-ink">
                              {record.channel.toLowerCase()} consent {record.granted ? 'granted' : 'withdrawn'}
                            </p>
                            <p className="text-[0.6rem] text-ink-muted">Source: {sourceLabel(record.source)}</p>
                          </div>
                        </div>
                        <span className="text-[0.6rem] text-ink-muted">{formatDateTime(record.createdAt)}</span>
                      </div>
                    ))
                  ) : (
                    <p className="text-[0.74rem] text-ink-muted">No consent records yet.</p>
                  )}
                </div>
                {!isOptedOut && canManage && (
                  <button
                    type="button"
                    onClick={() => {
                      const reason = window.prompt('Reason for opting this lead out?');
                      if (reason === null) return;
                      void act(
                        'optout',
                        () =>
                          api(`/leads/${id}/opt-out`, {
                            method: 'POST',
                            body: JSON.stringify({ reason: reason || undefined }),
                          }),
                        'Lead opted out. Follow-ups are cancelled and consent withdrawn.',
                      );
                    }}
                    disabled={busy !== null}
                    className="btn btn-danger btn-sm mt-3"
                  >
                    <Ban size={13} /> Mark as opted out
                  </button>
                )}
              </SectionCard>
            </div>
          )}

          <SectionCard
            title="Internal notes"
            description="Only your agency team can see these"
            action={
              <span className="badge bg-cream text-ink-muted">
                <StickyNote size={10} /> {lead.notes?.length ?? 0}
              </span>
            }
          >
            <div className="space-y-2">
              <textarea
                value={note}
                onChange={(event) => setNote(event.target.value)}
                rows={2}
                maxLength={2000}
                placeholder="Add context for the team — budget, motivation, next step…"
                className="textarea resize-none"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => void addNote()}
                  disabled={!note.trim() || busy !== null}
                  className="btn btn-secondary btn-sm"
                >
                  {busy === 'note' ? 'Saving…' : 'Add note'}
                </button>
              </div>
            </div>

            {lead.notes && lead.notes.length > 0 && (
              <div className="mt-4 space-y-3 border-t border-line/70 pt-4">
                {lead.notes.map((entry) => (
                  <div key={entry.id} className="flex items-start gap-2.5">
                    <Avatar name={entry.author.name} src={entry.author.avatarUrl} size={26} />
                    <div className="min-w-0 flex-1 rounded-xl bg-cream/70 px-3 py-2">
                      <p className="flex items-center justify-between gap-2 text-[0.64rem] font-semibold text-ink">
                        {entry.author.name}
                        <span className="font-normal text-ink-muted">{timeAgo(entry.createdAt)}</span>
                      </p>
                      <p className="mt-1 whitespace-pre-line text-[0.74rem] leading-5 text-ink-soft">
                        {entry.body}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>
        </div>

        <div className="space-y-4">
          <SectionCard title="Pipeline" description="Status, owner and next step">
            <div className="space-y-3">
              <div>
                <label className="label" htmlFor="status">
                  Lead status
                </label>
                <select
                  id="status"
                  value={lead.status}
                  disabled={busy !== null}
                  onChange={(event) =>
                    void act(
                      'status',
                      () =>
                        api(`/leads/${id}/status`, {
                          method: 'PATCH',
                          body: JSON.stringify({ status: event.target.value }),
                        }),
                      'Status updated.',
                    )
                  }
                  className="select"
                >
                  {STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {LEAD_STATUS_LABELS[status]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label" htmlFor="agent">
                  Assigned agent
                </label>
                {canManage ? (
                  <select
                    id="agent"
                    value={lead.assignedTo?.id ?? ''}
                    disabled={busy !== null}
                    onChange={(event) => {
                      const agentId = event.target.value;
                      if (!agentId) return;
                      void act(
                        'assign',
                        () =>
                          api(`/leads/${id}/assign`, {
                            method: 'POST',
                            body: JSON.stringify({ agentId }),
                          }),
                        'Lead reassigned.',
                      );
                    }}
                    className="select"
                  >
                    <option value="">Unassigned</option>
                    {agents.map((agent) => (
                      <option key={agent.id} value={agent.id}>
                        {agent.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="flex items-center gap-2 rounded-lg border border-line bg-cream/60 px-3 py-2">
                    {lead.assignedTo ? (
                      <>
                        <Avatar name={lead.assignedTo.name} src={lead.assignedTo.avatarUrl} size={24} />
                        <span className="text-[0.76rem] font-semibold text-ink">
                          {lead.assignedTo.name}
                        </span>
                      </>
                    ) : (
                      <span className="text-[0.74rem] text-ink-muted">Unassigned</span>
                    )}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 border-t border-line/70 pt-3">
                <div className="rounded-lg bg-cream px-3 py-2">
                  <p className="text-[0.56rem] font-bold uppercase tracking-wide text-ink-muted">Created</p>
                  <p className="mt-0.5 text-[0.72rem] font-semibold text-ink">{formatDate(lead.createdAt)}</p>
                </div>
                <div className="rounded-lg bg-cream px-3 py-2">
                  <p className="text-[0.56rem] font-bold uppercase tracking-wide text-ink-muted">Last activity</p>
                  <p className="mt-0.5 text-[0.72rem] font-semibold text-ink">{timeAgo(lead.lastActivityAt)}</p>
                </div>
              </div>
            </div>
          </SectionCard>

          <SectionCard title="AI score breakdown" description="Transparent, rule-based scoring">
            <div className="flex items-center gap-3">
              <ScoreRing score={lead.score} size={56} />
              <div>
                <p className="text-[0.9rem] font-bold text-ink">
                  {lead.score}/100 · {lead.temperature.toLowerCase()}
                </p>
                <p className="text-[0.66rem] text-ink-muted">
                  {latestScore ? `Last scored ${timeAgo(latestScore.createdAt)}` : 'Seeded score'}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              {scoreReasons.length === 0 ? (
                <p className="text-[0.72rem] text-ink-muted">No score signals recorded yet.</p>
              ) : (
                scoreReasons.map((reason) => (
                  <div key={reason.label} className="flex items-start justify-between gap-2">
                    <span className="text-[0.7rem] leading-5 text-ink-soft">{reason.label}</span>
                    <span
                      className={`shrink-0 rounded-full px-1.5 py-0.5 text-[0.6rem] font-bold ${
                        reason.points >= 0 ? 'bg-brand-soft text-brand-dark' : 'bg-red-50 text-red-600'
                      }`}
                    >
                      {reason.points >= 0 ? '+' : ''}
                      {reason.points}
                    </span>
                  </div>
                ))
              )}
            </div>

            <p className="mt-3 flex items-start gap-1.5 border-t border-line/70 pt-3 text-[0.6rem] leading-4 text-ink-muted">
              <ShieldCheck size={11} className="mt-0.5 shrink-0 text-brand-dark" />
              Scores are deterministic and explainable. The AI never changes a price or promises a
              deal.
            </p>
          </SectionCard>

          <SectionCard
            title="Follow-up sequence"
            description="Consent-aware email nurture"
            action={
              activeFollowUp ? (
                <span
                  className={`badge ${
                    activeFollowUp.status === 'ACTIVE'
                      ? 'bg-brand-soft text-brand-dark'
                      : activeFollowUp.status === 'PAUSED'
                        ? 'bg-amber-50 text-amber-800'
                        : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {activeFollowUp.status.toLowerCase()}
                </span>
              ) : undefined
            }
          >
            {activeFollowUp ? (
              <>
                <div className="space-y-2">
                  {activeFollowUp.messages.map((message) => (
                    <div
                      key={message.id}
                      className="flex items-start gap-2.5 rounded-lg border border-line/70 bg-white px-2.5 py-2"
                    >
                      <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-sand text-[0.55rem] font-bold text-ink">
                        D{message.day}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[0.7rem] font-semibold text-ink">{message.subject}</p>
                        <p className="text-[0.6rem] text-ink-muted">
                          {message.status === 'SENT'
                            ? `Sent ${formatDateTime(message.sentAt)}`
                            : message.status === 'CANCELLED'
                              ? 'Cancelled'
                              : `Due ${formatDateTime(message.scheduledFor)}`}
                        </p>
                      </div>
                      {message.status === 'SENT' ? (
                        <MailCheck size={12} className="shrink-0 text-brand-dark" />
                      ) : message.status === 'CANCELLED' ? (
                        <XCircle size={12} className="shrink-0 text-red-500" />
                      ) : (
                        <Clock3 size={12} className="shrink-0 text-ink-muted" />
                      )}
                    </div>
                  ))}
                </div>

                {isOptedOut && (
                  <p className="mt-2 flex items-center gap-1.5 rounded-lg bg-red-50 px-2.5 py-2 text-[0.64rem] text-red-700">
                    <Ban size={11} /> Stopped — the lead opted out.
                  </p>
                )}

                <div className="mt-3 flex flex-wrap gap-2">
                  {activeFollowUp.status === 'ACTIVE' && (
                    <button
                      type="button"
                      onClick={() =>
                        void act(
                          'pause',
                          () => api(`/follow-ups/${id}/pause`, { method: 'POST' }),
                          'Sequence paused.',
                        )
                      }
                      disabled={busy !== null}
                      className="btn btn-secondary btn-sm"
                    >
                      <Pause size={12} /> Pause
                    </button>
                  )}
                  {activeFollowUp.status === 'PAUSED' && (
                    <button
                      type="button"
                      onClick={() =>
                        void act(
                          'resume',
                          () => api(`/follow-ups/${id}/resume`, { method: 'POST' }),
                          'Sequence resumed.',
                        )
                      }
                      disabled={busy !== null}
                      className="btn btn-brand btn-sm"
                    >
                      <Play size={12} /> Resume
                    </button>
                  )}
                  {activeFollowUp.status !== 'STOPPED' && (
                    <button
                      type="button"
                      onClick={() =>
                        void act(
                          'stop',
                          () => api(`/follow-ups/${id}/stop`, { method: 'POST' }),
                          'Sequence stopped.',
                        )
                      }
                      disabled={busy !== null}
                      className="btn btn-ghost btn-sm"
                    >
                      <XCircle size={12} /> Stop
                    </button>
                  )}
                </div>
              </>
            ) : (
              <div>
                <p className="text-[0.72rem] leading-5 text-ink-muted">
                  No follow-up sequence yet. Start one to send the approved Day 1 / 3 / 7 / 14
                  nurture emails. Quiet hours and consent are enforced automatically.
                </p>
                {isOptedOut ? (
                  <p className="mt-2 rounded-lg bg-red-50 px-2.5 py-2 text-[0.64rem] text-red-700">
                    This lead has opted out — sequences are blocked.
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      void act(
                        'start',
                        () => api(`/follow-ups/${id}/start`, { method: 'POST' }),
                        'Follow-up sequence started.',
                      )
                    }
                    disabled={busy !== null || !lead.email}
                    className="btn btn-brand btn-sm mt-3"
                  >
                    <Play size={12} /> Start sequence
                  </button>
                )}
                {!lead.email && (
                  <p className="mt-1.5 text-[0.6rem] text-ink-muted">
                    Add an email address before starting email follow-up.
                  </p>
                )}
              </div>
            )}
          </SectionCard>

          <SectionCard
            title="Viewings"
            description="Appointments linked to this lead"
            action={
              <Link
                href="/dashboard/viewings"
                className="text-[0.66rem] font-semibold text-brand-dark hover:underline"
              >
                All viewings
              </Link>
            }
          >
            {lead.viewings && lead.viewings.length > 0 ? (
              <div className="space-y-2">
                {lead.viewings.map((viewing) => (
                  <div
                    key={viewing.id}
                    className="flex items-center gap-3 rounded-xl border border-line/70 bg-white px-2.5 py-2"
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-sand">
                      <CalendarCheck size={15} className="text-ink" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[0.72rem] font-semibold text-ink">
                        {viewing.property.title}
                      </p>
                      <p className="text-[0.62rem] text-ink-muted">
                        {formatDate(viewing.startsAt)} · {formatTime(viewing.startsAt)} ·{' '}
                        {viewing.agent.name.split(' ')[0]}
                      </p>
                    </div>
                    <span
                      className={`badge shrink-0 ${
                        viewing.status === 'COMPLETED'
                          ? 'bg-brand text-white'
                          : viewing.status === 'CANCELLED'
                            ? 'bg-red-50 text-red-700'
                            : 'bg-brand-soft text-brand-dark'
                      }`}
                    >
                      {viewing.status.toLowerCase()}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[0.72rem] leading-5 text-ink-muted">
                No viewings yet. The AI can book one from the live calendar when the lead asks.
              </p>
            )}
          </SectionCard>

          <SectionCard title="Preferences" description="Captured by the AI or an agent">
            {lead.preferences ? (
              <dl className="space-y-2.5 text-[0.72rem]">
                {[
                  {
                    label: 'Budget',
                    value:
                      lead.preferences.budgetMinMinor || lead.preferences.budgetMaxMinor
                        ? `${lead.preferences.budgetMinMinor ? formatAed(lead.preferences.budgetMinMinor, true) : 'Any'} – ${
                            lead.preferences.budgetMaxMinor ? formatAed(lead.preferences.budgetMaxMinor, true) : 'Any'
                          }`
                        : null,
                  },
                  {
                    label: 'Areas',
                    value:
                      lead.preferences.areas && lead.preferences.areas.length > 0
                        ? lead.preferences.areas.join(', ')
                        : null,
                  },
                  { label: 'Type', value: lead.preferences.propertyType ?? null },
                  {
                    label: 'Bedrooms',
                    value:
                      lead.preferences.bedrooms !== null && lead.preferences.bedrooms !== undefined
                        ? lead.preferences.bedrooms === 0
                          ? 'Studio'
                          : `${lead.preferences.bedrooms}+`
                        : null,
                  },
                  { label: 'Timeline', value: lead.preferences.timeline ?? null },
                  { label: 'Financing', value: lead.preferences.financing ?? null },
                  { label: 'Notes', value: lead.preferences.notes ?? null },
                ]
                  .filter((entry) => entry.value)
                  .map((entry) => (
                    <div key={entry.label} className="flex items-start justify-between gap-3">
                      <dt className="shrink-0 text-ink-muted">{entry.label}</dt>
                      <dd className="text-right font-semibold text-ink">{entry.value}</dd>
                    </div>
                  ))}
              </dl>
            ) : (
              <p className="text-[0.72rem] text-ink-muted">No structured preferences captured yet.</p>
            )}

            {lead.propertyLinks && lead.propertyLinks.length > 0 && (
              <div className="mt-4 border-t border-line/70 pt-3">
                <p className="text-[0.6rem] font-bold uppercase tracking-[0.12em] text-ink-muted">
                  Interested listings
                </p>
                <div className="mt-2 space-y-1.5">
                  {lead.propertyLinks.map((link) => (
                    <div key={link.id} className="flex items-center gap-2">
                      <ChevronRight size={11} className="shrink-0 text-ink-muted" />
                      <span className="min-w-0 flex-1 truncate text-[0.7rem] text-ink-soft">
                        {link.property.title}
                      </span>
                      <span className="shrink-0 text-[0.64rem] font-semibold text-ink">
                        {formatAed(link.property.priceMinor, true)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </SectionCard>

          <SectionCard title="Contact" description={contactLine(lead)}>
            <div className="space-y-2 text-[0.74rem]">
              {lead.email && (
                <a
                  href={`mailto:${lead.email}`}
                  className="flex items-center gap-2 rounded-lg border border-line/70 bg-white px-3 py-2 text-ink-soft hover:border-brand/40"
                >
                  <Mail size={13} className="text-brand-dark" /> {lead.email}
                </a>
              )}
              {lead.phone && (
                <a
                  href={`tel:${lead.phone.replace(/\s/g, '')}`}
                  className="flex items-center gap-2 rounded-lg border border-line/70 bg-white px-3 py-2 text-ink-soft hover:border-brand/40"
                >
                  <Phone size={13} className="text-brand-dark" /> {lead.phone}
                </a>
              )}
              <div className="flex items-center justify-between rounded-lg bg-cream px-3 py-2 text-[0.68rem] text-ink-muted">
                <span>Source</span>
                <span className="font-semibold text-ink">{sourceLabel(lead.source)}</span>
              </div>
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
