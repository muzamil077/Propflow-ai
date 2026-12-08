'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  ArrowUpRight,
  Bot,
  CalendarCheck,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  UserRound,
} from 'lucide-react';
import { api } from '@/lib/api';
import { formatDateTime, price } from '@/lib/format';
import { AgencyMark, BuyerStatus, PropertyThumb } from '@/components/buyer/ui';
import { ErrorNote } from '@/components/ui';
import type { BuyerEnquiryDetail } from '@/lib/types';

export default function BuyerEnquiryDetailPage() {
  const params = useParams<{ id: string }>();
  const id = Array.isArray(params?.id) ? params.id[0] : params?.id;
  const [data, setData] = useState<BuyerEnquiryDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    api<BuyerEnquiryDetail>(`/buyer/enquiries/${encodeURIComponent(id)}`)
      .then((response) => {
        if (active) setData(response);
      })
      .catch((caught) => {
        if (active) {
          setError(caught instanceof Error ? caught.message : 'Could not load this enquiry.');
        }
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (error) {
    return (
      <div className="space-y-4">
        <BackLink />
        <ErrorNote message={error} />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="space-y-4">
        <BackLink />
        <div className="skeleton h-40" />
        <div className="grid gap-5 lg:grid-cols-[1.45fr_0.85fr]">
          <div className="skeleton h-96" />
          <div className="skeleton h-64" />
        </div>
      </div>
    );
  }

  const title = data.properties[0]?.title ?? `${data.agency.name} enquiry`;

  return (
    <div className="space-y-5">
      <BackLink />

      <section className="card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-3.5">
            <AgencyMark
              name={data.agency.name}
              brandColor={data.agency.brandColor}
              className="h-11 w-11 text-[0.7rem]"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <BuyerStatus status={data.status} />
                <span className="text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                  {data.reference}
                </span>
              </div>
              <h1 className="mt-1.5 text-xl font-bold tracking-tight text-ink sm:text-2xl">
                {title}
              </h1>
              <p className="mt-1 text-[0.72rem] text-ink-muted">
                With{' '}
                <Link
                  href={`/agencies/${data.agency.slug}`}
                  className="font-semibold text-ink-soft hover:text-brand-dark"
                >
                  {data.agency.name}
                </Link>{' '}
                · started {formatDateTime(data.createdAt)} · last activity{' '}
                {formatDateTime(data.lastActivityAt)}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {data.agency.phone && (
              <a
                href={`tel:${data.agency.phone.replace(/\s/g, '')}`}
                className="btn btn-secondary btn-sm"
              >
                <Phone size={13} /> Call agency
              </a>
            )}
            {data.agency.email && (
              <a
                href={`mailto:${data.agency.email}?subject=${encodeURIComponent(
                  `Enquiry ${data.reference}`,
                )}`}
                className="btn btn-secondary btn-sm"
              >
                <Mail size={13} /> Email
              </a>
            )}
          </div>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-[1.45fr_0.85fr]">
        <div className="space-y-5">
          {data.properties.length > 0 && (
            <section className="card overflow-hidden">
              <div className="border-b border-line/70 px-5 py-4">
                <h2 className="text-sm font-bold text-ink">
                  {data.properties.length === 1 ? 'Home enquired about' : 'Homes in this enquiry'}
                </h2>
              </div>
              <div className="divide-y divide-line/70">
                {data.properties.map((property) => (
                  <Link
                    key={property.id}
                    href={`/properties/${property.id}`}
                    className="group flex items-center gap-3.5 px-5 py-4 transition-colors hover:bg-cream/60"
                  >
                    <PropertyThumb
                      src={property.images[0]?.url}
                      alt={property.title}
                      className="h-20 w-24"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[0.86rem] font-bold text-ink group-hover:text-brand-dark">
                        {property.title}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-[0.68rem] text-ink-muted">
                        <MapPin size={11} className="text-brand" /> {property.community}
                      </p>
                    </div>
                    <div className="shrink-0 text-end">
                      <p className="text-[0.82rem] font-extrabold text-ink">
                        {price(property.priceMinor)}
                      </p>
                      <p className="text-[0.62rem] text-brand-dark">View home</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          <section className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-line/70 px-5 py-4">
              <div>
                <h2 className="text-sm font-bold text-ink">Conversation</h2>
                <p className="mt-0.5 text-[0.68rem] text-ink-muted">
                  Messages with {data.agency.name}
                </p>
              </div>
              <span className="badge bg-cream text-ink-muted">
                <MessageCircle size={11} />
                {data.conversations.reduce(
                  (total, conversation) => total + conversation.messages.length,
                  0,
                )}{' '}
                messages
              </span>
            </div>

            {data.conversations.length === 0 ? (
              <p className="px-5 py-10 text-center text-[0.75rem] text-ink-muted">
                This enquiry was sent as a form. The agency will reply by email or phone.
              </p>
            ) : (
              <div className="divide-y divide-line/70">
                {data.conversations.map((conversation) => (
                  <div key={conversation.id}>
                    <div className="flex flex-wrap items-center gap-2 bg-cream/50 px-5 py-2.5 text-[0.64rem] text-ink-muted">
                      {conversation.mode === 'AI' ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-brand-dark">
                          <Bot size={12} /> PropFlow AI answering
                        </span>
                      ) : conversation.mode === 'HUMAN' ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-ink">
                          <UserRound size={12} />
                          {conversation.assignedAgent?.name ?? 'Agency team'} replying
                        </span>
                      ) : (
                        <span>Conversation closed</span>
                      )}
                      <span className="ms-auto">{formatDateTime(conversation.lastMessageAt)}</span>
                    </div>

                    <div className="space-y-3 px-4 py-4 sm:px-5">
                      {conversation.messages.length === 0 && (
                        <p className="py-4 text-center text-[0.72rem] text-ink-muted">
                          No messages in this thread yet.
                        </p>
                      )}
                      {conversation.messages.map((message) => {
                        const mine = message.role === 'USER';
                        const system = message.role === 'SYSTEM';
                        if (system) {
                          return (
                            <p
                              key={message.id}
                              className="px-2 text-center text-[0.64rem] italic text-ink-muted"
                            >
                              {message.content}
                            </p>
                          );
                        }
                        return (
                          <div
                            key={message.id}
                            className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
                          >
                            <div
                              className={`max-w-[86%] rounded-2xl px-3.5 py-2.5 text-[0.76rem] leading-6 ${
                                mine
                                  ? 'rounded-br-md bg-ink text-white'
                                  : 'rounded-bl-md border border-line bg-white text-ink-soft'
                              }`}
                            >
                              {!mine && (
                                <p className="mb-1 text-[0.6rem] font-bold uppercase tracking-[0.1em] text-brand-dark">
                                  {message.role === 'AGENT'
                                    ? message.agentName ?? 'Agency team'
                                    : 'PropFlow AI'}
                                </p>
                              )}
                              <p className="whitespace-pre-line">{message.content}</p>
                              <p
                                className={`mt-1 text-[0.58rem] ${
                                  mine ? 'text-white/45' : 'text-ink-muted'
                                }`}
                              >
                                {formatDateTime(message.createdAt)}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <div className="space-y-5">
          <section className="card p-5">
            <h2 className="text-sm font-bold text-ink">Enquiry details</h2>
            <dl className="mt-3 space-y-2.5 text-[0.7rem]">
              <Row label="Reference" value={data.reference} />
              <Row label="Status" value={<BuyerStatus status={data.status} />} />
              <Row label="Intent" value={data.intent.toLowerCase()} />
              <Row label="Created" value={formatDateTime(data.createdAt)} />
              <Row label="Last activity" value={formatDateTime(data.lastActivityAt)} />
              <Row label="Agent" value={data.conversations[0]?.assignedAgent?.name ?? 'Agency team'} />
            </dl>
          </section>

          <section className="card p-5">
            <h2 className="text-sm font-bold text-ink">About the agency</h2>
            <div className="mt-3 flex items-center gap-2.5">
              <AgencyMark
                name={data.agency.name}
                brandColor={data.agency.brandColor}
                className="h-9 w-9 text-[0.6rem]"
              />
              <div className="min-w-0">
                <p className="truncate text-[0.8rem] font-bold text-ink">{data.agency.name}</p>
                <Link
                  href={`/agencies/${data.agency.slug}`}
                  className="inline-flex items-center gap-1 text-[0.64rem] font-semibold text-brand-dark hover:underline"
                >
                  View agency <ArrowUpRight size={10} />
                </Link>
              </div>
            </div>
            <div className="mt-3 space-y-1.5 border-t border-line/70 pt-3 text-[0.68rem] text-ink-muted">
              {data.agency.phone && (
                <p className="flex items-center gap-1.5">
                  <Phone size={11} /> {data.agency.phone}
                </p>
              )}
              {data.agency.email && (
                <p className="flex items-center gap-1.5 break-all">
                  <Mail size={11} /> {data.agency.email}
                </p>
              )}
            </div>
          </section>

          <section className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-line/70 px-5 py-4">
              <h2 className="text-sm font-bold text-ink">Viewings</h2>
              <Link
                href="/buyer/viewings"
                className="text-[0.66rem] font-semibold text-brand-dark hover:underline"
              >
                All viewings
              </Link>
            </div>
            {data.viewings.length === 0 ? (
              <p className="px-5 py-6 text-[0.7rem] leading-5 text-ink-muted">
                No viewing booked for this enquiry yet. Ask the agency to arrange one.
              </p>
            ) : (
              <div className="divide-y divide-line/70">
                {data.viewings.map((viewing) => (
                  <div key={viewing.id} className="px-5 py-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <BuyerStatus status={viewing.status} />
                      <span className="text-[0.6rem] font-semibold uppercase tracking-[0.1em] text-ink-muted">
                        {viewing.reference}
                      </span>
                    </div>
                    <p className="mt-1.5 flex items-center gap-1.5 text-[0.72rem] font-semibold text-ink">
                      <CalendarCheck size={12} className="text-brand" />
                      {formatDateTime(viewing.startsAt)}
                    </p>
                    {viewing.property && (
                      <p className="mt-0.5 truncate text-[0.66rem] text-ink-muted">
                        {viewing.property.title}
                      </p>
                    )}
                    <Link
                      href={`/viewing/${viewing.manageToken}`}
                      className="mt-2 inline-flex text-[0.66rem] font-bold text-brand-dark hover:underline"
                    >
                      Manage viewing
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function BackLink() {
  return (
    <Link
      href="/buyer/enquiries"
      className="inline-flex items-center gap-1.5 text-[0.72rem] font-semibold text-ink-muted hover:text-ink"
    >
      <ArrowLeft size={14} /> Back to enquiries
    </Link>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="shrink-0 text-ink-muted">{label}</dt>
      <dd className="text-end font-semibold text-ink">{value}</dd>
    </div>
  );
}
