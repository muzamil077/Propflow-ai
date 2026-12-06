'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  Clock,
  MapPin,
  MessageSquare,
  Phone,
  UserRound,
  XCircle,
} from 'lucide-react';
import { PublicHeader } from '@/components/public-header';
import { PublicFooter } from '@/components/public-footer';
import { ChatWidget } from '@/components/chat-widget';
import { Spinner } from '@/components/ui';
import { formatDate, formatTime, price } from '@/lib/format';
import type { PublicViewing } from '@/lib/types';

function dubaiInputs(iso: string) {
  const shifted = new Date(new Date(iso).getTime() + 4 * 60 * 60 * 1000);
  return {
    date: shifted.toISOString().slice(0, 10),
    time: shifted.toISOString().slice(11, 16),
  };
}

const STATUS_STYLES: Record<string, string> = {
  SCHEDULED: 'bg-brand-soft text-brand-dark ring-brand/20',
  CONFIRMED: 'bg-brand text-white ring-brand',
  COMPLETED: 'bg-ink text-white ring-ink',
  CANCELLED: 'bg-red-50 text-red-700 ring-red-600/15',
  NO_SHOW: 'bg-amber-50 text-amber-800 ring-amber-600/15',
};

export default function ManageViewingPage() {
  const params = useParams<{ token: string }>();
  const token = params.token;
  const [viewing, setViewing] = useState<PublicViewing | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<'view' | 'reschedule'>('view');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('10:00');
  const [working, setWorking] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const response = await fetch(`/api/public/viewings/${token}`, { cache: 'no-store' });
      const data = (await response.json()) as PublicViewing & { message?: string };
      if (!response.ok) throw new Error(data.message ?? 'This viewing link is not valid.');
      setViewing(data);
      const inputs = dubaiInputs(data.startsAt);
      setDate(inputs.date);
      setTime(inputs.time);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'This viewing link is not valid.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  async function reschedule() {
    setWorking(true);
    setError(null);
    setNotice(null);
    try {
      const startsAt = new Date(`${date}T${time}:00+04:00`).toISOString();
      const response = await fetch(`/api/public/viewings/${token}/reschedule`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ startsAt }),
      });
      const data = (await response.json()) as { message?: string };
      if (!response.ok) throw new Error(data.message ?? 'That time could not be booked.');
      await load();
      setMode('view');
      setNotice('Your viewing has been rescheduled. A confirmation email is on its way.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'That time could not be booked.');
    } finally {
      setWorking(false);
    }
  }

  async function cancel() {
    if (!window.confirm('Cancel this viewing? The agent will be notified.')) return;
    setWorking(true);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch(`/api/public/viewings/${token}/cancel`, { method: 'POST' });
      const data = (await response.json()) as { message?: string };
      if (!response.ok) throw new Error(data.message ?? 'The viewing could not be cancelled.');
      await load();
      setNotice('Your viewing has been cancelled. You can rebook any time through the AI chat.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The viewing could not be cancelled.');
    } finally {
      setWorking(false);
    }
  }

  const canChange =
    viewing && ['SCHEDULED', 'CONFIRMED'].includes(viewing.status) && !notice?.includes('cancelled');

  return (
    <div className="flex min-h-screen flex-col bg-cream">
      <PublicHeader />

      <main className="flex-1 py-10 lg:py-14">
        <div className="container-pf max-w-3xl">
          {loading ? (
            <div className="card p-8">
              <div className="skeleton h-6 w-48" />
              <div className="skeleton mt-4 h-40 w-full" />
            </div>
          ) : error && !viewing ? (
            <div className="card mx-auto max-w-md p-8 text-center">
              <XCircle size={30} className="mx-auto text-red-500" />
              <h1 className="mt-3 text-xl font-bold text-ink">Viewing not found</h1>
              <p className="mt-2 text-[0.82rem] leading-6 text-ink-muted">{error}</p>
              <Link href="/agencies" className="btn btn-secondary mt-5">
                Browse Dubai agencies
              </Link>
            </div>
          ) : viewing ? (
            <>
              <div className="mb-5 flex items-center justify-between">
                <Link
                  href={`/agencies/${viewing.agency.slug}`}
                  className="flex items-center gap-1.5 text-[0.75rem] font-semibold text-ink-muted hover:text-ink"
                >
                  <ArrowLeft size={14} /> {viewing.agency.name}
                </Link>
                <span
                  className={`badge ring-1 ring-inset ${STATUS_STYLES[viewing.status] ?? 'bg-slate-100 text-slate-600'}`}
                >
                  {viewing.status.replaceAll('_', ' ').toLowerCase()}
                </span>
              </div>

              <div className="card overflow-hidden">
                <div
                  className="px-6 py-6 text-white sm:px-8"
                  style={{
                    background: `linear-gradient(120deg, ${viewing.agency.brandColor} 0%, #0B1B26 110%)`,
                  }}
                >
                  <p className="text-[0.68rem] font-bold uppercase tracking-[0.16em] text-white/55">
                    Your viewing · {viewing.reference}
                  </p>
                  <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                    {viewing.property.title}
                  </h1>
                  <p className="mt-2 flex items-center gap-1.5 text-[0.8rem] text-white/70">
                    <MapPin size={13} /> {viewing.property.community} ·{' '}
                    {price(viewing.property.priceMinor)}
                  </p>
                </div>

                <div className="p-6 sm:p-8">
                  {notice && (
                    <div className="mb-5 flex items-start gap-2 rounded-xl border border-brand/25 bg-brand-soft/60 px-4 py-3">
                      <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-brand-dark" />
                      <p className="text-[0.78rem] leading-5 text-ink">{notice}</p>
                    </div>
                  )}
                  {error && (
                    <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[0.78rem] text-red-700">
                      {error}
                    </div>
                  )}

                  <div className="grid gap-6 sm:grid-cols-[1.2fr_0.8fr]">
                    <div>
                      <div className="flex items-start gap-4">
                        {viewing.property.images?.[0] ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={viewing.property.images[0].url}
                            alt={viewing.property.title}
                            className="h-24 w-32 shrink-0 rounded-xl object-cover"
                          />
                        ) : (
                          <span className="grid h-24 w-32 shrink-0 place-items-center rounded-xl bg-sand text-ink-muted">
                            <CalendarCheck size={24} />
                          </span>
                        )}
                        <div>
                          <p className="text-[0.68rem] font-bold uppercase tracking-[0.12em] text-ink-muted">
                            {viewing.status === 'CANCELLED' ? 'Was scheduled for' : 'Scheduled for'}
                          </p>
                          <p className="mt-1 text-lg font-bold text-ink">
                            {formatDate(viewing.startsAt)}
                          </p>
                          <p className="text-[0.9rem] font-semibold text-brand-dark">
                            {formatTime(viewing.startsAt)} – {formatTime(viewing.endsAt)} GST
                          </p>
                          <p className="mt-1 flex items-center gap-1 text-[0.7rem] text-ink-muted">
                            <Clock size={11} /> Dubai time
                          </p>
                        </div>
                      </div>

                      <div className="mt-6 space-y-3 border-t border-line/70 pt-5">
                        <p className="flex items-center gap-2.5 text-[0.82rem] text-ink-soft">
                          <span className="grid h-8 w-8 place-items-center rounded-lg bg-sand text-ink">
                            <UserRound size={14} />
                          </span>
                          <span>
                            <span className="block text-[0.66rem] uppercase tracking-wide text-ink-muted">
                              Your host
                            </span>
                            {viewing.agent.name}
                          </span>
                        </p>
                        {viewing.agent.email && (
                          <p className="flex items-center gap-2.5 text-[0.82rem] text-ink-soft">
                            <span className="grid h-8 w-8 place-items-center rounded-lg bg-sand text-ink">
                              <MessageSquare size={14} />
                            </span>
                            {viewing.agent.email}
                          </p>
                        )}
                        <p className="flex items-center gap-2.5 text-[0.82rem] text-ink-soft">
                          <span className="grid h-8 w-8 place-items-center rounded-lg bg-sand text-ink">
                            <Phone size={14} />
                          </span>
                          {viewing.agency.name}
                        </p>
                      </div>

                      {viewing.notes && (
                        <div className="mt-5 rounded-xl bg-cream px-4 py-3">
                          <p className="text-[0.64rem] font-bold uppercase tracking-[0.12em] text-ink-muted">
                            Notes
                          </p>
                          <p className="mt-1 text-[0.78rem] leading-5 text-ink-soft">
                            {viewing.notes}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="rounded-xl border border-line bg-cream/60 p-4">
                      <p className="text-[0.68rem] font-bold uppercase tracking-[0.12em] text-ink-muted">
                        Need to change it?
                      </p>
                      <p className="mt-1.5 text-[0.72rem] leading-5 text-ink-muted">
                        Reschedule to another available time or cancel — the agent is notified
                        automatically.
                      </p>
                      {canChange ? (
                        <div className="mt-4 space-y-2">
                          {mode === 'view' ? (
                            <>
                              <button
                                type="button"
                                onClick={() => setMode('reschedule')}
                                className="btn btn-brand btn-sm w-full"
                              >
                                <CalendarClock size={14} /> Reschedule
                              </button>
                              <button
                                type="button"
                                onClick={() => void cancel()}
                                disabled={working}
                                className="btn btn-danger btn-sm w-full"
                              >
                                Cancel viewing
                              </button>
                            </>
                          ) : (
                            <div className="space-y-2.5">
                              <div>
                                <label className="label" htmlFor="date">
                                  New date
                                </label>
                                <input
                                  id="date"
                                  type="date"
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
                                  {[
                                    '09:00',
                                    '10:00',
                                    '11:00',
                                    '12:00',
                                    '14:00',
                                    '15:00',
                                    '16:00',
                                    '17:00',
                                  ].map((slot) => (
                                    <option key={slot} value={slot}>
                                      {slot}
                                    </option>
                                  ))}
                                </select>
                              </div>
                              <button
                                type="button"
                                onClick={() => void reschedule()}
                                disabled={working || !date}
                                className="btn btn-brand btn-sm w-full"
                              >
                                {working ? <Spinner className="text-white" /> : null}
                                {working ? 'Checking…' : 'Confirm new time'}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setMode('view');
                                  setError(null);
                                }}
                                className="btn btn-ghost btn-sm w-full"
                              >
                                Keep current time
                              </button>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="mt-4 rounded-lg border border-line bg-white px-3 py-3 text-[0.72rem] leading-5 text-ink-muted">
                          This viewing is {viewing.status.toLowerCase()}. Start a new chat with the
                          agency to book another home.
                        </div>
                      )}

                      <div className="mt-4 border-t border-line/70 pt-3">
                        <Link
                          href={`/agencies/${viewing.agency.slug}`}
                          className="btn btn-secondary btn-sm w-full"
                        >
                          <MessageSquare size={14} /> Chat with the agency
                        </Link>
                      </div>
                    </div>
                  </div>

                  <p className="mt-6 text-center text-[0.64rem] leading-5 text-ink-muted">
                    Reference {viewing.reference} · Times shown in Gulf Standard Time (UTC+4).
                    Always confirm details with the agency.
                  </p>
                </div>
              </div>
            </>
          ) : null}
        </div>
      </main>

      {viewing && (
        <ChatWidget
          agencySlug={viewing.agency.slug}
          agencyName={viewing.agency.name}
          brandColor={viewing.agency.brandColor}
        />
      )}
      <PublicFooter />
    </div>
  );
}
