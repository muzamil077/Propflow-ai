'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CalendarCheck,
  CalendarX2,
  Clock3,
  MapPin,
  Search,
} from 'lucide-react';
import { api } from '@/lib/api';
import { formatDate, formatDateTime, formatTime } from '@/lib/format';
import { AgencyMark, BuyerStatus, PropertyThumb } from '@/components/buyer/ui';
import { EmptyState, ErrorNote } from '@/components/ui';
import type { BuyerViewing } from '@/lib/types';

const UPCOMING = new Set(['SCHEDULED', 'CONFIRMED', 'RESCHEDULED']);

function monthDay(value: string) {
  const date = new Date(value);
  return {
    month: new Intl.DateTimeFormat('en-AE', { timeZone: 'Asia/Dubai', month: 'short' })
      .format(date)
      .toUpperCase(),
    day: new Intl.DateTimeFormat('en-AE', { timeZone: 'Asia/Dubai', day: 'numeric' }).format(
      date,
    ),
  };
}

export default function BuyerViewingsPage() {
  const [items, setItems] = useState<BuyerViewing[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api<{ items: BuyerViewing[] }>('/buyer/viewings')
      .then((response) => {
        if (active) setItems(response.items);
      })
      .catch((caught) => {
        if (active) {
          setError(caught instanceof Error ? caught.message : 'Could not load your viewings.');
        }
      });
    return () => {
      active = false;
    };
  }, []);

  if (!items) {
    return (
      <div>
        {error ? (
          <ErrorNote message={error} />
        ) : (
          <div className="space-y-3">
            {[0, 1, 2].map((index) => (
              <div key={index} className="skeleton h-36" />
            ))}
          </div>
        )}
      </div>
    );
  }

  const now = Date.now();
  const upcoming = items
    .filter((item) => UPCOMING.has(item.status) && new Date(item.startsAt).getTime() >= now)
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());
  const past = items
    .filter((item) => !upcoming.some((entry) => entry.id === item.id))
    .sort((a, b) => new Date(b.startsAt).getTime() - new Date(a.startsAt).getTime());

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Appointments</p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink">Viewings</h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-6 text-ink-muted">
            Every viewing you booked through an agency, across all your enquiries. Reschedule or
            cancel from the viewing page.
          </p>
        </div>
        <Link href="/properties" className="btn btn-brand btn-sm">
          <Search size={14} /> Book another viewing
        </Link>
      </div>

      {error && <ErrorNote message={error} />}

      {items.length === 0 ? (
        <EmptyState
          icon={<CalendarCheck size={22} />}
          title="No viewings yet"
          body="Ask an agency to see a home and the appointment will appear here with its status and a link to manage it."
          action={
            <Link href="/properties" className="btn btn-primary btn-sm">
              Find a home to view
            </Link>
          }
        />
      ) : (
        <>
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-ink">Upcoming</h2>
              <span className="text-[0.66rem] text-ink-muted">
                {upcoming.length} {upcoming.length === 1 ? 'appointment' : 'appointments'}
              </span>
            </div>

            {upcoming.length === 0 ? (
              <div className="card flex flex-col items-center gap-2 px-5 py-8 text-center">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-sand text-ink-muted">
                  <CalendarCheck size={18} />
                </span>
                <p className="text-[0.8rem] font-semibold text-ink">Nothing scheduled</p>
                <p className="max-w-md text-[0.7rem] leading-5 text-ink-muted">
                  You have no upcoming viewings. Open a saved home and ask the agency for a time.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {upcoming.map((viewing) => {
                  const { month, day } = monthDay(viewing.startsAt);
                  return (
                    <article
                      key={viewing.id}
                      className="card card-lift flex flex-col overflow-hidden sm:flex-row"
                    >
                      <div className="flex items-center justify-center gap-3 bg-ink px-5 py-4 text-white sm:w-32 sm:flex-col sm:gap-0.5 sm:py-6">
                        <p className="text-[0.62rem] font-bold uppercase tracking-[0.18em] text-white/55">
                          {month}
                        </p>
                        <p className="text-3xl font-extrabold leading-none">{day}</p>
                        <p className="text-[0.62rem] text-white/55">
                          {formatTime(viewing.startsAt)}
                        </p>
                      </div>

                      <div className="flex min-w-0 flex-1 flex-col gap-3 p-4 sm:flex-row sm:items-center sm:p-5">
                        <PropertyThumb
                          src={viewing.property?.image}
                          alt={viewing.property?.title ?? 'Viewing'}
                          className="h-32 w-full sm:h-20 sm:w-24"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <BuyerStatus status={viewing.status} />
                            <span className="text-[0.6rem] font-semibold uppercase tracking-[0.1em] text-ink-muted">
                              {viewing.reference}
                            </span>
                          </div>
                          <p className="mt-1.5 truncate text-[0.88rem] font-bold text-ink">
                            {viewing.property?.title ?? 'Property viewing'}
                          </p>
                          <p className="mt-0.5 flex items-center gap-1 text-[0.68rem] text-ink-muted">
                            <MapPin size={11} className="text-brand" />
                            {viewing.property?.community ?? 'Dubai'}
                            <span className="mx-1">·</span>
                            <Clock3 size={11} />
                            {formatTime(viewing.startsAt)} – {formatTime(viewing.endsAt)}
                          </p>
                          <p className="mt-1 text-[0.66rem] text-ink-muted">
                            {viewing.agency.name}
                            {viewing.agent ? ` · ${viewing.agent.name}` : ''}
                          </p>
                          {viewing.notes && (
                            <p className="mt-1.5 line-clamp-1 rounded-md bg-cream px-2 py-1 text-[0.64rem] text-ink-soft">
                              {viewing.notes}
                            </p>
                          )}
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                          <Link
                            href={`/viewing/${viewing.manageToken}`}
                            className="btn btn-primary btn-sm"
                          >
                            Manage
                          </Link>
                          {viewing.property && (
                            <Link
                              href={`/properties/${viewing.property.id}`}
                              className="btn btn-ghost btn-sm"
                            >
                              View home
                            </Link>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {past.length > 0 && (
            <section className="space-y-3 pt-1">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-ink">Past viewings</h2>
                <span className="text-[0.66rem] text-ink-muted">{past.length} total</span>
              </div>
              <div className="card divide-y divide-line/70 overflow-hidden">
                {past.map((viewing) => (
                  <div
                    key={viewing.id}
                    className="flex flex-wrap items-center gap-3 px-4 py-3.5 sm:px-5"
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-cream text-ink-muted">
                      {viewing.status === 'COMPLETED' ? (
                        <CalendarCheck size={15} />
                      ) : (
                        <CalendarX2 size={15} />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[0.78rem] font-bold text-ink">
                        {viewing.property?.title ?? 'Property viewing'}
                      </p>
                      <p className="mt-0.5 text-[0.64rem] text-ink-muted">
                        {formatDateTime(viewing.startsAt)} · {viewing.agency.name}
                      </p>
                    </div>
                    <BuyerStatus status={viewing.status} />
                    <Link
                      href={`/viewing/${viewing.manageToken}`}
                      className="inline-flex items-center gap-1 text-[0.66rem] font-semibold text-brand-dark hover:underline"
                    >
                      Details <ArrowRight size={11} />
                    </Link>
                  </div>
                ))}
              </div>
            </section>
          )}

          <p className="text-center text-[0.64rem] text-ink-muted">
            Viewing times are shown in Dubai time. Need to change one? Open the viewing and use
            reschedule or cancel.
          </p>
        </>
      )}
    </div>
  );
}
