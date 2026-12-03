'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  CalendarCheck,
  CalendarClock,
  CalendarX2,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  MapPin,
  MessageSquare,
  Phone,
  UserRound,
  X,
} from 'lucide-react';
import { api } from '@/lib/api';
import { formatAed, formatDate, formatTime } from '@/lib/format';
import { Avatar, TemperatureBadge } from '@/components/badges';
import { EmptyState, ErrorNote, PageHeader, SkeletonPage, Spinner } from '@/components/ui';
import { Tabs } from '@/components/dashboard/ui';
import type { Viewing } from '@/lib/types';

type TabKey = 'upcoming' | 'today' | 'past' | 'all';

const STATUS_STYLES: Record<string, string> = {
  SCHEDULED: 'bg-brand-soft text-brand-dark',
  CONFIRMED: 'bg-brand text-white',
  COMPLETED: 'bg-ink text-white',
  CANCELLED: 'bg-red-50 text-red-700',
  NO_SHOW: 'bg-amber-50 text-amber-800',
  RESCHEDULED: 'bg-violet-50 text-violet-700',
};

function dayKey(iso: string) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dubai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(iso));
}

function dayLabel(iso: string) {
  const key = dayKey(iso);
  const today = dayKey(new Date().toISOString());
  const tomorrow = dayKey(new Date(Date.now() + 86400000).toISOString());
  if (key === today) return 'Today';
  if (key === tomorrow) return 'Tomorrow';
  return formatDate(iso);
}

export default function ViewingsPage() {
  const [tab, setTab] = useState<TabKey>('upcoming');
  const [viewings, setViewings] = useState<Viewing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rescheduling, setRescheduling] = useState<Viewing | null>(null);
  const [date, setDate] = useState('');
  const [time, setTime] = useState('10:00');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const now = new Date();
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
      const params = new URLSearchParams();
      if (tab === 'upcoming') params.set('from', now.toISOString());
      if (tab === 'today') {
        params.set('from', start);
        params.set('to', new Date(now.getTime() + 86400000).toISOString());
      }
      if (tab === 'past') params.set('to', now.toISOString());
      const path = tab === 'today' ? '/scheduling/viewings/today' : `/scheduling/viewings?${params.toString()}`;
      const data = await api<Viewing[]>(path);
      setViewings(
        tab === 'upcoming'
          ? data.filter((viewing) => !['CANCELLED', 'COMPLETED', 'NO_SHOW'].includes(viewing.status))
          : tab === 'past'
            ? data.filter((viewing) => ['COMPLETED', 'NO_SHOW', 'CANCELLED'].includes(viewing.status)).reverse()
            : data,
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load viewings.');
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    void load();
  }, [load]);

  async function updateStatus(viewing: Viewing, status: string) {
    setBusyId(viewing.id);
    setError(null);
    setNotice(null);
    try {
      await api(`/scheduling/viewings/${viewing.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setNotice(
        status === 'COMPLETED'
          ? `Viewing ${viewing.reference} marked complete. The lead moved to negotiating.`
          : status === 'NO_SHOW'
            ? `Viewing ${viewing.reference} marked no-show. The lead moved to nurturing.`
            : `Viewing ${viewing.reference} is now ${status.toLowerCase()}.`,
      );
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The viewing could not be updated.');
    } finally {
      setBusyId(null);
    }
  }

  async function cancel(viewing: Viewing) {
    if (!window.confirm(`Cancel the viewing with ${viewing.lead.firstName}? The lead is notified.`)) return;
    setBusyId(viewing.id);
    setError(null);
    try {
      await api(`/scheduling/viewings/${viewing.id}/cancel`, { method: 'POST' });
      setNotice('Viewing cancelled and reminders stopped.');
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The viewing could not be cancelled.');
    } finally {
      setBusyId(null);
    }
  }

  async function reschedule() {
    if (!rescheduling || !date) return;
    setSaving(true);
    setError(null);
    try {
      const startsAt = new Date(`${date}T${time}:00+04:00`).toISOString();
      await api(`/scheduling/viewings/${rescheduling.id}/reschedule`, {
        method: 'POST',
        body: JSON.stringify({ startsAt }),
      });
      setNotice(`Viewing ${rescheduling.reference} rescheduled. A confirmation was sent.`);
      setRescheduling(null);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'That time could not be booked.');
    } finally {
      setSaving(false);
    }
  }

  function openReschedule(viewing: Viewing) {
    const shifted = new Date(new Date(viewing.startsAt).getTime() + 4 * 3600000);
    setDate(shifted.toISOString().slice(0, 10));
    setTime(shifted.toISOString().slice(11, 16));
    setRescheduling(viewing);
  }

  const groups = viewings.reduce<Record<string, Viewing[]>>((acc, viewing) => {
    const key = dayKey(viewing.startsAt);
    acc[key] = acc[key] ? [...acc[key], viewing] : [viewing];
    return acc;
  }, {});
  const orderedKeys = Object.keys(groups).sort((a, b) =>
    tab === 'past' ? b.localeCompare(a) : a.localeCompare(b),
  );
  const todayCount = viewings.filter((viewing) => dayKey(viewing.startsAt) === dayKey(new Date().toISOString())).length;

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Calendar"
        title="Viewings"
        description="Every appointment the AI or an agent booked. Update the outcome so the lead pipeline and reminders stay accurate."
        action={
          <div className="flex items-center gap-2 rounded-xl border border-line bg-white px-3 py-2">
            <CalendarCheck size={15} className="text-brand" />
            <span className="text-[0.72rem] font-semibold text-ink">
              {viewings.length} {tab}
            </span>
          </div>
        }
      />

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-brand/25 bg-brand-soft/60 px-4 py-2.5 text-[0.75rem] text-ink">
          <Check size={14} className="text-brand-dark" /> {notice}
        </div>
      )}
      {error && <ErrorNote message={error} />}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          tabs={[
            { key: 'upcoming', label: 'Upcoming', count: tab === 'upcoming' ? viewings.length : undefined },
            { key: 'today', label: 'Today', count: tab === 'today' ? todayCount : undefined },
            { key: 'past', label: 'Past' },
            { key: 'all', label: 'All' },
          ]}
          active={tab}
          onChange={(key) => setTab(key as TabKey)}
        />
        <p className="text-[0.66rem] text-ink-muted">Times shown in Dubai (GST)</p>
      </div>

      {loading ? (
        <SkeletonPage />
      ) : viewings.length === 0 ? (
        <EmptyState
          icon={<CalendarCheck size={20} />}
          title={tab === 'upcoming' ? 'No upcoming viewings' : 'Nothing here yet'}
          body={
            tab === 'upcoming'
              ? 'When a lead books through the AI chat, the appointment appears here automatically.'
              : 'Try another tab or widen the date range.'
          }
        />
      ) : (
        <div className="space-y-5">
          {orderedKeys.map((key) => (
            <div key={key}>
              <div className="mb-2 flex items-center gap-2">
                <h2 className="text-[0.82rem] font-bold text-ink">{dayLabel(groups[key][0].startsAt)}</h2>
                <span className="text-[0.64rem] text-ink-muted">
                  {groups[key].length} viewing{groups[key].length === 1 ? '' : 's'}
                </span>
                <span className="h-px flex-1 bg-line" />
              </div>
              <div className="space-y-2.5">
                {groups[key].map((viewing) => (
                  <div key={viewing.id} className="card p-4">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        <div className="w-[68px] shrink-0 rounded-xl bg-sand px-2 py-2 text-center">
                          <p className="text-[0.56rem] font-bold uppercase tracking-wide text-ink-muted">
                            {new Date(viewing.startsAt).toLocaleDateString('en-AE', {
                              month: 'short',
                              timeZone: 'Asia/Dubai',
                            })}
                          </p>
                          <p className="text-xl font-extrabold leading-none text-ink">
                            {new Date(viewing.startsAt).toLocaleDateString('en-AE', {
                              day: 'numeric',
                              timeZone: 'Asia/Dubai',
                            })}
                          </p>
                          <p className="mt-1 text-[0.6rem] font-semibold text-brand-dark">
                            {formatTime(viewing.startsAt)}
                          </p>
                        </div>

                        {viewing.property.images?.[0] ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={viewing.property.images[0].url}
                            alt={viewing.property.title}
                            className="hidden h-[68px] w-24 shrink-0 rounded-xl object-cover sm:block"
                          />
                        ) : null}

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className={`badge ${STATUS_STYLES[viewing.status] ?? 'bg-slate-100 text-slate-600'}`}>
                              {viewing.status.toLowerCase()}
                            </span>
                            <span className="text-[0.6rem] font-semibold text-ink-muted">
                              {viewing.reference}
                            </span>
                            <span className="flex items-center gap-1 text-[0.6rem] text-ink-muted">
                              <Clock size={10} />{' '}
                              {Math.round(
                                (new Date(viewing.endsAt).getTime() - new Date(viewing.startsAt).getTime()) /
                                  60000,
                              )}{' '}
                              min
                            </span>
                          </div>
                          <p className="mt-1 truncate text-[0.84rem] font-bold text-ink">
                            {viewing.property.title}
                          </p>
                          <p className="flex items-center gap-1 text-[0.66rem] text-ink-muted">
                            <MapPin size={10} /> {viewing.property.community} ·{' '}
                            {formatAed(viewing.property.priceMinor, true)}
                          </p>

                          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.68rem]">
                            <Link
                              href={`/dashboard/leads/${viewing.lead.id}`}
                              className="flex items-center gap-1.5 font-semibold text-ink hover:text-brand-dark"
                            >
                              <Avatar
                                name={`${viewing.lead.firstName} ${viewing.lead.lastName ?? ''}`}
                                size={20}
                              />
                              {viewing.lead.firstName} {viewing.lead.lastName}
                              <ChevronRight size={11} />
                            </Link>
                            {viewing.lead.temperature && (
                              <TemperatureBadge
                                temperature={viewing.lead.temperature}
                                score={viewing.lead.score}
                                showScore={false}
                              />
                            )}
                            <span className="flex items-center gap-1 text-ink-muted">
                              <UserRound size={11} /> {viewing.agent.name}
                            </span>
                            {viewing.lead.phone && (
                              <a
                                href={`tel:${viewing.lead.phone.replace(/\s/g, '')}`}
                                className="flex items-center gap-1 text-ink-muted hover:text-ink"
                              >
                                <Phone size={11} /> {viewing.lead.phone}
                              </a>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                        {['SCHEDULED', 'CONFIRMED', 'RESCHEDULED'].includes(viewing.status) && (
                          <>
                            <button
                              type="button"
                              onClick={() => void updateStatus(viewing, 'COMPLETED')}
                              disabled={busyId !== null}
                              className="btn btn-brand btn-sm"
                            >
                              <CheckCircle2 size={13} /> Completed
                            </button>
                            <button
                              type="button"
                              onClick={() => void updateStatus(viewing, 'NO_SHOW')}
                              disabled={busyId !== null}
                              className="btn btn-secondary btn-sm"
                            >
                              No-show
                            </button>
                            <button
                              type="button"
                              onClick={() => openReschedule(viewing)}
                              disabled={busyId !== null}
                              className="grid h-8 w-8 place-items-center rounded-full border border-line text-ink-muted hover:text-ink"
                              aria-label="Reschedule viewing"
                            >
                              <CalendarClock size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => void cancel(viewing)}
                              disabled={busyId !== null}
                              className="grid h-8 w-8 place-items-center rounded-full border border-line text-ink-muted hover:border-red-200 hover:text-red-600"
                              aria-label="Cancel viewing"
                            >
                              <CalendarX2 size={14} />
                            </button>
                          </>
                        )}
                        {['COMPLETED', 'NO_SHOW', 'CANCELLED'].includes(viewing.status) && (
                          <Link
                            href={`/dashboard/leads/${viewing.lead.id}`}
                            className="btn btn-ghost btn-sm"
                          >
                            <MessageSquare size={13} /> Open lead
                          </Link>
                        )}
                        <Link
                          href={`/viewing/${viewing.manageToken}`}
                          target="_blank"
                          className="grid h-8 w-8 place-items-center rounded-full border border-line text-ink-muted hover:text-ink"
                          aria-label="Open the lead-facing viewing page"
                        >
                          <ArrowUpRight size={14} />
                        </Link>
                      </div>
                    </div>

                    {viewing.notes && (
                      <p className="mt-3 rounded-lg bg-cream px-3 py-2 text-[0.68rem] leading-5 text-ink-muted">
                        {viewing.notes}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {rescheduling && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-line bg-white shadow-lift animate-scale-in">
            <div className="flex items-center justify-between border-b border-line/70 px-5 py-4">
              <div>
                <h2 className="text-[0.95rem] font-bold text-ink">Reschedule viewing</h2>
                <p className="text-[0.68rem] text-ink-muted">
                  {rescheduling.property.title} · {rescheduling.lead.firstName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRescheduling(null)}
                className="grid h-8 w-8 place-items-center rounded-full text-ink-muted hover:bg-cream hover:text-ink"
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </div>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void reschedule();
              }}
              className="space-y-3 p-5"
            >
              <div>
                <label className="label" htmlFor="date">
                  New date
                </label>
                <input
                  id="date"
                  type="date"
                  required
                  value={date}
                  min={new Date().toISOString().slice(0, 10)}
                  onChange={(event) => setDate(event.target.value)}
                  className="input"
                />
              </div>
              <div>
                <label className="label" htmlFor="time">
                  Time (Dubai)
                </label>
                <select
                  id="time"
                  value={time}
                  onChange={(event) => setTime(event.target.value)}
                  className="select"
                >
                  {['09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00'].map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
              <p className="rounded-lg bg-cream px-3 py-2 text-[0.66rem] leading-5 text-ink-muted">
                The slot is checked against the agent&apos;s availability and buffer settings. The
                lead receives a fresh confirmation and updated reminders.
              </p>
              <div className="flex justify-end gap-2 pt-1">
                <button type="button" onClick={() => setRescheduling(null)} className="btn btn-ghost btn-sm">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn btn-primary btn-sm">
                  {saving ? <Spinner className="text-white" /> : null}
                  {saving ? 'Checking…' : 'Confirm new time'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
