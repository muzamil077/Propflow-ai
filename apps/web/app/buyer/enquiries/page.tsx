'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ChevronRight,
  Inbox,
  MessageCircle,
  Search,
} from 'lucide-react';
import { api } from '@/lib/api';
import { price, timeAgo } from '@/lib/format';
import { AgencyMark, BuyerStatus, PropertyThumb } from '@/components/buyer/ui';
import { EmptyState, ErrorNote } from '@/components/ui';
import type { BuyerEnquiry } from '@/lib/types';

export default function BuyerEnquiriesPage() {
  const [items, setItems] = useState<BuyerEnquiry[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api<{ items: BuyerEnquiry[] }>('/buyer/enquiries')
      .then((response) => {
        if (active) setItems(response.items);
      })
      .catch((caught) => {
        if (active) {
          setError(caught instanceof Error ? caught.message : 'Could not load your enquiries.');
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
              <div key={index} className="skeleton h-32" />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Every conversation</p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink">Enquiries</h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-6 text-ink-muted">
            Chats, viewing requests and messages you sent to Dubai agencies. Only you and the
            agency you contacted can see them.
          </p>
        </div>
        <Link href="/properties?ask=1" className="btn btn-brand btn-sm">
          <Search size={14} /> Ask about a home
        </Link>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<Inbox size={22} />}
          title="No enquiries yet"
          body="Ask the marketplace AI about a home or send an agency a message. Signed-in activity is automatically linked to this portal."
          action={
            <Link href="/properties" className="btn btn-primary btn-sm">
              Browse homes
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {items.map((enquiry) => {
            const last = enquiry.conversation?.lastMessage;
            return (
              <Link
                key={enquiry.id}
                href={`/buyer/enquiries/${enquiry.id}`}
                className="card card-lift group block overflow-hidden p-4 sm:p-5"
              >
                <div className="flex items-start gap-4">
                  {enquiry.property ? (
                    <PropertyThumb
                      src={enquiry.property.image}
                      alt={enquiry.property.title}
                      className="h-24 w-28 sm:h-28 sm:w-36"
                    />
                  ) : (
                    <AgencyMark
                      name={enquiry.agency.name}
                      brandColor={enquiry.agency.brandColor}
                      className="h-14 w-14 text-sm"
                    />
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <BuyerStatus status={enquiry.status} />
                      <span className="text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                        {enquiry.reference}
                      </span>
                      <span className="ms-auto text-[0.64rem] text-ink-muted">
                        {timeAgo(enquiry.lastActivityAt)}
                      </span>
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <p className="truncate text-[0.95rem] font-bold text-ink group-hover:text-brand-dark">
                        {enquiry.property?.title ?? `${enquiry.agency.name} enquiry`}
                      </p>
                      {enquiry.property && (
                        <p className="text-[0.75rem] font-bold text-ink">
                          {price(enquiry.property.priceMinor)}
                        </p>
                      )}
                    </div>

                    <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[0.68rem] text-ink-muted">
                      <span className="font-semibold text-ink-soft">{enquiry.agency.name}</span>
                      {enquiry.property && <span>· {enquiry.property.community}</span>}
                      <span>· {enquiry.intent.toLowerCase()}</span>
                    </p>

                    {last ? (
                      <p className="mt-2 line-clamp-2 rounded-lg bg-cream/70 px-3 py-2 text-[0.72rem] leading-5 text-ink-soft">
                        <span className="font-bold text-ink">
                          {last.role === 'USER'
                            ? 'You'
                            : last.role === 'AGENT'
                              ? 'Agent'
                              : 'PropFlow AI'}
                          :
                        </span>{' '}
                        {last.content}
                      </p>
                    ) : (
                      <p className="mt-2 flex items-center gap-1.5 text-[0.7rem] text-ink-muted">
                        <MessageCircle size={12} /> No messages yet — the agency will reply by email.
                      </p>
                    )}
                  </div>

                  <ChevronRight
                    size={18}
                    className="mt-1 hidden shrink-0 text-ink-muted/50 transition-transform group-hover:translate-x-0.5 sm:block"
                  />
                </div>
              </Link>
            );
          })}

          <p className="flex items-center justify-center gap-2 pt-1 text-[0.68rem] text-ink-muted">
            Looking for something else?{' '}
            <Link href="/properties" className="inline-flex items-center gap-1 font-semibold text-brand-dark hover:underline">
              Browse the marketplace <ArrowRight size={12} />
            </Link>
          </p>
        </div>
      )}
    </div>
  );
}
