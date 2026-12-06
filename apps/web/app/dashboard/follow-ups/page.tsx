'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  Clock3,
  Mail,
  MailCheck,
  Pause,
  Play,
  RefreshCw,
  Save,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { api } from '@/lib/api';
import { formatDateTime, timeAgo } from '@/lib/format';
import { Avatar, TemperatureBadge } from '@/components/badges';
import { EmptyState, ErrorNote, PageHeader, SkeletonPage, Spinner } from '@/components/ui';
import { SectionCard, Tabs } from '@/components/dashboard/ui';
import type { FollowUpSequence, FollowUpStep } from '@/lib/types';

type TabKey = 'sequences' | 'templates';

const STATUS_FILTERS = ['ACTIVE', 'PAUSED', 'STOPPED', 'COMPLETED'] as const;

const STATUS_STYLES: Record<string, string> = {
  ACTIVE: 'bg-brand-soft text-brand-dark',
  PAUSED: 'bg-amber-50 text-amber-800',
  STOPPED: 'bg-slate-100 text-slate-600',
  COMPLETED: 'bg-ink text-white',
};

interface DraftStep {
  day: number;
  name: string;
  subject: string;
  body: string;
  isActive: boolean;
}

export default function FollowUpsPage() {
  const [tab, setTab] = useState<TabKey>('sequences');
  const [sequences, setSequences] = useState<FollowUpSequence[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [drafts, setDrafts] = useState<DraftStep[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [running, setRunning] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadSequences = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const query = statusFilter ? `?status=${statusFilter}` : '';
      setSequences(await api<FollowUpSequence[]>(`/follow-ups${query}`));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load follow-up sequences.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  const loadSteps = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api<FollowUpStep[]>('/follow-ups/steps');
      setDrafts(
        data.map((step) => ({
          day: step.day,
          name: step.name,
          subject: step.subject,
          body: step.body,
          isActive: step.isActive,
        })),
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load follow-up templates.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (tab === 'sequences') void loadSequences();
    else void loadSteps();
  }, [tab, loadSequences, loadSteps]);

  async function act(label: string, run: () => Promise<unknown>, success: string) {
    setBusyId(label);
    setError(null);
    setNotice(null);
    try {
      await run();
      setNotice(success);
      await loadSequences();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'That action could not be completed.');
    } finally {
      setBusyId(null);
    }
  }

  async function runQueue() {
    setRunning(true);
    setError(null);
    setNotice(null);
    try {
      const result = await api<{ sent?: number; skipped?: number; stopped?: number }>(
        '/follow-ups/run',
        { method: 'POST' },
      );
      setNotice(
        `Queue processed — ${result.sent ?? 0} sent, ${result.skipped ?? 0} skipped by quiet hours or consent, ${
          result.stopped ?? 0
        } stopped.`,
      );
      await loadSequences();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The queue could not be processed.');
    } finally {
      setRunning(false);
    }
  }

  async function saveTemplates() {
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const data = await api<FollowUpStep[]>('/follow-ups/steps', {
        method: 'PUT',
        body: JSON.stringify({ steps: drafts }),
      });
      setDrafts(
        data.map((step) => ({
          day: step.day,
          name: step.name,
          subject: step.subject,
          body: step.body,
          isActive: step.isActive,
        })),
      );
      setNotice('Templates saved. New sequences use the updated copy immediately.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The templates could not be saved.');
    } finally {
      setSaving(false);
    }
  }

  const active = sequences.filter((sequence) => sequence.status === 'ACTIVE').length;
  const paused = sequences.filter((sequence) => sequence.status === 'PAUSED').length;
  const stopped = sequences.filter((sequence) => sequence.status === 'STOPPED').length;
  const sent = sequences.reduce(
    (total, sequence) => total + sequence.messages.filter((message) => message.status === 'SENT').length,
    0,
  );
  const pending = sequences.reduce(
    (total, sequence) => total + sequence.messages.filter((message) => message.status === 'PENDING').length,
    0,
  );

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Nurture"
        title="Follow-ups"
        description="Consent-aware email sequences that pause for quiet hours and stop the moment a lead replies or opts out."
        action={
          tab === 'sequences' ? (
            <button
              type="button"
              onClick={() => void runQueue()}
              disabled={running}
              className="btn btn-primary btn-sm"
            >
              <Play size={13} /> {running ? 'Processing…' : 'Run queue now'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void saveTemplates()}
              disabled={saving}
              className="btn btn-primary btn-sm"
            >
              {saving ? <Spinner className="text-white" /> : <Save size={13} />}
              {saving ? 'Saving…' : 'Save templates'}
            </button>
          )
        }
      />

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-brand/25 bg-brand-soft/60 px-4 py-2.5 text-[0.75rem] text-ink">
          <Check size={14} className="text-brand-dark" /> {notice}
        </div>
      )}
      {error && <ErrorNote message={error} />}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Active sequences', value: active, Icon: Play, tone: 'text-brand-dark' },
          { label: 'Paused', value: paused, Icon: Pause, tone: 'text-amber-600' },
          { label: 'Emails sent', value: sent, Icon: MailCheck, tone: 'text-ink' },
          { label: 'Waiting in queue', value: pending, Icon: Clock3, tone: 'text-ink-muted' },
        ].map((stat) => (
          <div key={stat.label} className="card flex items-center gap-3 p-4">
            <span className={`grid h-9 w-9 place-items-center rounded-lg bg-sand ${stat.tone}`}>
              <stat.Icon size={16} />
            </span>
            <div>
              <p className="text-lg font-extrabold leading-none text-ink">{stat.value}</p>
              <p className="mt-1 text-[0.62rem] font-semibold uppercase tracking-wide text-ink-muted">
                {stat.label}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          tabs={[
            { key: 'sequences', label: 'Sequences' },
            { key: 'templates', label: 'Templates' },
          ]}
          active={tab}
          onChange={(key) => setTab(key as TabKey)}
        />
        {tab === 'sequences' && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setStatusFilter('')}
              className={`rounded-full px-3 py-1 text-[0.68rem] font-semibold ${
                statusFilter === '' ? 'bg-ink text-white' : 'bg-white text-ink-muted ring-1 ring-line'
              }`}
            >
              All
            </button>
            {STATUS_FILTERS.map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-full px-3 py-1 text-[0.68rem] font-semibold ${
                  statusFilter === status
                    ? 'bg-ink text-white'
                    : 'bg-white text-ink-muted ring-1 ring-line'
                }`}
              >
                {status.toLowerCase()}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <SkeletonPage />
      ) : tab === 'sequences' ? (
        sequences.length === 0 ? (
          <EmptyState
            icon={<Clock3 size={20} />}
            title="No follow-up sequences"
            body="Open a lead and start a sequence, or mark it as nurturing to enrol automatically."
          />
        ) : (
          <div className="space-y-2.5">
            {sequences.map((sequence) => {
              const total = sequence.messages.length;
              const done = sequence.messages.filter((message) => message.status === 'SENT').length;
              const next = sequence.messages.find((message) => message.status === 'PENDING');
              return (
                <div key={sequence.id} className="card p-4">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <Avatar
                        name={`${sequence.lead.firstName} ${sequence.lead.lastName ?? ''}`}
                        size={40}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Link
                            href={`/dashboard/leads/${sequence.lead.id}`}
                            className="text-[0.84rem] font-bold text-ink hover:text-brand-dark"
                          >
                            {sequence.lead.firstName} {sequence.lead.lastName}
                          </Link>
                          <span className={`badge ${STATUS_STYLES[sequence.status] ?? 'bg-slate-100 text-slate-600'}`}>
                            {sequence.status.toLowerCase()}
                          </span>
                          <TemperatureBadge
                            temperature={sequence.lead.temperature}
                            score={sequence.lead.score}
                          />
                        </div>
                        <p className="mt-0.5 text-[0.64rem] text-ink-muted">
                          {sequence.lead.reference} · {sequence.lead.email ?? 'No email'} · started{' '}
                          {timeAgo(sequence.startedAt)}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <div className="flex h-1.5 w-32 overflow-hidden rounded-full bg-sand">
                            <span
                              className="h-full rounded-full bg-brand"
                              style={{ width: `${total > 0 ? (done / total) * 100 : 0}%` }}
                            />
                          </div>
                          <span className="text-[0.62rem] font-semibold text-ink-muted">
                            {done}/{total} sent
                          </span>
                          {next && (
                            <span className="text-[0.62rem] text-ink-muted">
                              · next Day {next.day} due {formatDateTime(next.scheduledFor)}
                            </span>
                          )}
                          {sequence.stopReason && (
                            <span className="text-[0.62rem] text-red-600">· {sequence.stopReason}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <Link
                        href={`/dashboard/leads/${sequence.lead.id}`}
                        className="btn btn-secondary btn-sm"
                      >
                        Open lead <ArrowRight size={12} />
                      </Link>
                      {sequence.status === 'ACTIVE' && (
                        <button
                          type="button"
                          onClick={() =>
                            void act(
                              `pause-${sequence.id}`,
                              () => api(`/follow-ups/${sequence.lead.id}/pause`, { method: 'POST' }),
                              'Sequence paused.',
                            )
                          }
                          disabled={busyId !== null}
                          className="grid h-8 w-8 place-items-center rounded-full border border-line text-ink-muted hover:text-ink"
                          aria-label="Pause sequence"
                        >
                          <Pause size={13} />
                        </button>
                      )}
                      {sequence.status === 'PAUSED' && (
                        <button
                          type="button"
                          onClick={() =>
                            void act(
                              `resume-${sequence.id}`,
                              () => api(`/follow-ups/${sequence.lead.id}/resume`, { method: 'POST' }),
                              'Sequence resumed.',
                            )
                          }
                          disabled={busyId !== null}
                          className="grid h-8 w-8 place-items-center rounded-full border border-brand/30 bg-brand-soft text-brand-dark"
                          aria-label="Resume sequence"
                        >
                          <Play size={13} />
                        </button>
                      )}
                      {sequence.status !== 'STOPPED' && sequence.status !== 'COMPLETED' && (
                        <button
                          type="button"
                          onClick={() => {
                            if (!window.confirm('Stop this sequence? Pending emails are cancelled.')) return;
                            void act(
                              `stop-${sequence.id}`,
                              () => api(`/follow-ups/${sequence.lead.id}/stop`, { method: 'POST' }),
                              'Sequence stopped and pending emails cancelled.',
                            );
                          }}
                          disabled={busyId !== null}
                          className="grid h-8 w-8 place-items-center rounded-full border border-line text-ink-muted hover:border-red-200 hover:text-red-600"
                          aria-label="Stop sequence"
                        >
                          <XCircle size={13} />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 grid gap-1.5 border-t border-line/70 pt-3 sm:grid-cols-2 lg:grid-cols-4">
                    {sequence.messages.map((message) => (
                      <div
                        key={message.id}
                        className="flex items-center gap-2 rounded-lg bg-cream/70 px-2.5 py-1.5"
                      >
                        <span
                          className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-[0.55rem] font-bold ${
                            message.status === 'SENT'
                              ? 'bg-brand text-white'
                              : message.status === 'CANCELLED'
                                ? 'bg-red-100 text-red-600'
                                : 'bg-white text-ink-muted ring-1 ring-line'
                          }`}
                        >
                          {message.day}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-[0.64rem] text-ink-soft">
                          {message.subject}
                        </span>
                        <span className="shrink-0 text-[0.56rem] font-semibold uppercase text-ink-muted">
                          {message.status.toLowerCase()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : drafts.length === 0 ? (
        <EmptyState
          icon={<Mail size={20} />}
          title="No templates yet"
          body="The default Day 1 / 3 / 7 / 14 sequence will be created automatically."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
          <div className="space-y-3">
            {drafts.map((draft, index) => (
              <div key={index} className="card p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="grid h-8 w-8 place-items-center rounded-lg bg-ink text-[0.66rem] font-bold text-white">
                      D{draft.day}
                    </span>
                    <input
                      value={draft.name}
                      onChange={(event) => {
                        const next = [...drafts];
                        next[index] = { ...draft, name: event.target.value };
                        setDrafts(next);
                      }}
                      className="input !w-48 !py-1.5 text-[0.78rem] font-semibold"
                      aria-label={`Day ${draft.day} template name`}
                    />
                  </div>
                  <label className="flex cursor-pointer items-center gap-1.5 text-[0.66rem] font-semibold text-ink-muted">
                    <input
                      type="checkbox"
                      checked={draft.isActive}
                      onChange={(event) => {
                        const next = [...drafts];
                        next[index] = { ...draft, isActive: event.target.checked };
                        setDrafts(next);
                      }}
                      className="h-3.5 w-3.5 accent-[#0E9F6E]"
                    />
                    Active
                  </label>
                </div>

                <div className="mt-3 space-y-2">
                  <div>
                    <label className="label" htmlFor={`subject-${index}`}>
                      Subject
                    </label>
                    <input
                      id={`subject-${index}`}
                      value={draft.subject}
                      onChange={(event) => {
                        const next = [...drafts];
                        next[index] = { ...draft, subject: event.target.value };
                        setDrafts(next);
                      }}
                      className="input"
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor={`body-${index}`}>
                      Body
                    </label>
                    <textarea
                      id={`body-${index}`}
                      rows={5}
                      value={draft.body}
                      onChange={(event) => {
                        const next = [...drafts];
                        next[index] = { ...draft, body: event.target.value };
                        setDrafts(next);
                      }}
                      className="textarea font-mono text-[0.7rem] leading-5"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-4">
            <SectionCard title="Merge variables" description="Available in every subject and body">
              <div className="space-y-2">
                {[
                  ['{{firstName}}', 'Lead first name'],
                  ['{{lastName}}', 'Lead last name'],
                  ['{{agencyName}}', 'Your agency name'],
                  ['{{propertyTitle}}', 'Primary property title'],
                  ['{{community}}', 'Property community'],
                  ['{{price}}', 'Formatted AED price'],
                  ['{{agentName}}', 'Assigned agent'],
                ].map(([token, description]) => (
                  <div key={token} className="flex items-center justify-between gap-2">
                    <code className="rounded bg-cream px-1.5 py-0.5 text-[0.66rem] text-ink">
                      {token}
                    </code>
                    <span className="text-[0.64rem] text-ink-muted">{description}</span>
                  </div>
                ))}
              </div>
            </SectionCard>

            <SectionCard title="Guardrails" description="Always applied at send time">
              <div className="space-y-3">
                {[
                  {
                    title: 'Consent required',
                    body: 'A lead is only enrolled when email consent is recorded. Opt-out cancels everything.',
                  },
                  {
                    title: 'Quiet hours',
                    body: 'Emails due between 21:00 and 08:00 GST are pushed to the next allowed window.',
                  },
                  {
                    title: 'Stop on reply or deal',
                    body: 'Replies, WON, LOST and OPTED_OUT stop the sequence and cancel pending messages.',
                  },
                ].map((item) => (
                  <div key={item.title} className="flex items-start gap-2">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-dark">
                      <ShieldCheck size={10} />
                    </span>
                    <div>
                      <p className="text-[0.74rem] font-semibold text-ink">{item.title}</p>
                      <p className="mt-0.5 text-[0.66rem] leading-5 text-ink-muted">{item.body}</p>
                    </div>
                  </div>
                ))}
              </div>
            </SectionCard>

            <div className="rounded-xl border border-dashed border-line bg-white/60 px-4 py-3">
              <p className="flex items-center gap-1.5 text-[0.7rem] font-bold text-ink">
                <Mail size={12} className="text-brand-dark" /> {sent} emails sent across {sequences.length}{' '}
                sequences
              </p>
              <p className="mt-1 text-[0.64rem] leading-5 text-ink-muted">
                Email uses a mock provider until RESEND_API_KEY is set. Messages are recorded in
                Settings → Email log
                with full content and status.
              </p>
              <Link href="/dashboard/settings" className="btn btn-secondary btn-sm mt-3 w-full">
                <RefreshCw size={12} /> View email log
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
