'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, CircleDot, LifeBuoy, MessageSquare, ShieldAlert, UserRound } from 'lucide-react';
import { api } from '@/lib/api';
import { formatDateTime, timeAgo } from '@/lib/format';
import { EmptyState, ErrorNote, PageHeader, SkeletonPage } from '@/components/ui';
import { SectionCard, Tabs } from '@/components/dashboard/ui';
import type { SupportTicket } from '@/lib/types';

const STATUS_STYLES: Record<string, string> = {
  OPEN: 'bg-amber-50 text-amber-800',
  IN_PROGRESS: 'bg-sky-50 text-sky-700',
  RESOLVED: 'bg-brand-soft text-brand-dark',
  CLOSED: 'bg-slate-100 text-slate-500',
};

const PRIORITY_STYLES: Record<string, string> = {
  URGENT: 'bg-red-50 text-red-700',
  HIGH: 'bg-orange-50 text-orange-700',
  NORMAL: 'bg-sand text-ink-muted',
  LOW: 'bg-slate-100 text-slate-500',
};

type TabKey = 'open' | 'resolved' | 'all';

export default function AdminTicketsPage() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [tab, setTab] = useState<TabKey>('open');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setTickets(await api<SupportTicket[]>('/admin/tickets'));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load support tickets.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function setStatus(ticket: SupportTicket, status: string) {
    setBusyId(ticket.id);
    setError(null);
    setNotice(null);
    try {
      await api(`/admin/tickets/${ticket.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setNotice(
        status === 'RESOLVED'
          ? `Ticket “${ticket.subject}” resolved.`
          : status === 'IN_PROGRESS'
            ? `Ticket “${ticket.subject}” picked up.`
            : `Ticket “${ticket.subject}” closed.`,
      );
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The ticket could not be updated.');
    } finally {
      setBusyId(null);
    }
  }

  const open = tickets.filter((ticket) => ['OPEN', 'IN_PROGRESS'].includes(ticket.status));
  const resolved = tickets.filter((ticket) => ['RESOLVED', 'CLOSED'].includes(ticket.status));
  const visible = tab === 'open' ? open : tab === 'resolved' ? resolved : tickets;

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Escalations"
        title="Support"
        description="Conversations the AI or an agent escalated to a human. Ticket bodies are visible here because they are raised by the agency itself."
        action={
          <div className="flex items-center gap-2 rounded-xl border border-line bg-white px-3 py-2">
            <LifeBuoy size={15} className="text-brand" />
            <span className="text-[0.72rem] font-semibold text-ink">{open.length} open</span>
          </div>
        }
      />

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-brand/25 bg-brand-soft/60 px-4 py-2.5 text-[0.75rem] text-ink">
          <Check size={14} className="text-brand-dark" /> {notice}
        </div>
      )}
      {error && <ErrorNote message={error} />}

      <Tabs
        tabs={[
          { key: 'open', label: 'Open', count: open.length },
          { key: 'resolved', label: 'Resolved', count: resolved.length },
          { key: 'all', label: 'All', count: tickets.length },
        ]}
        active={tab}
        onChange={(key) => setTab(key as TabKey)}
      />

      {loading ? (
        <SkeletonPage />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<LifeBuoy size={20} />}
          title={tab === 'open' ? 'No open tickets' : 'Nothing here'}
          body={
            tab === 'open'
              ? 'When an agency needs a human, the escalation appears here with full context.'
              : 'Try another tab.'
          }
        />
      ) : (
        <div className="space-y-2.5">
          {visible.map((ticket) => (
            <div key={ticket.id} className="card p-4">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <span
                    className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${
                      ticket.priority === 'URGENT' || ticket.priority === 'HIGH'
                        ? 'bg-red-50 text-red-600'
                        : 'bg-sand text-ink-muted'
                    }`}
                  >
                    {ticket.priority === 'URGENT' || ticket.priority === 'HIGH' ? (
                      <ShieldAlert size={15} />
                    ) : (
                      <CircleDot size={15} />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-[0.84rem] font-bold text-ink">{ticket.subject}</p>
                      <span className={`badge ${STATUS_STYLES[ticket.status] ?? 'bg-slate-100 text-slate-600'}`}>
                        {ticket.status.toLowerCase().replace('_', ' ')}
                      </span>
                      <span className={`badge ${PRIORITY_STYLES[ticket.priority] ?? 'bg-sand text-ink-muted'}`}>
                        {ticket.priority.toLowerCase()}
                      </span>
                    </div>
                    <p className="mt-1 whitespace-pre-line text-[0.72rem] leading-5 text-ink-soft">
                      {ticket.description}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.62rem] text-ink-muted">
                      <Link
                        href={`/admin/agencies/${ticket.agency.id}`}
                        className="font-semibold text-brand-dark hover:underline"
                      >
                        {ticket.agency.name}
                      </Link>
                      {ticket.lead && (
                        <span className="flex items-center gap-1">
                          <MessageSquare size={10} /> {ticket.lead.firstName} {ticket.lead.lastName} ({ticket.lead.reference})
                        </span>
                      )}
                      {ticket.assignedTo && (
                        <span className="flex items-center gap-1">
                          <UserRound size={10} /> {ticket.assignedTo.name}
                        </span>
                      )}
                      <span>Raised {formatDateTime(ticket.createdAt)}</span>
                      <span>· updated {timeAgo(ticket.updatedAt)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  {ticket.status === 'OPEN' && (
                    <button
                      type="button"
                      onClick={() => void setStatus(ticket, 'IN_PROGRESS')}
                      disabled={busyId !== null}
                      className="btn btn-secondary btn-sm"
                    >
                      Pick up
                    </button>
                  )}
                  {ticket.status !== 'RESOLVED' && ticket.status !== 'CLOSED' && (
                    <button
                      type="button"
                      onClick={() => void setStatus(ticket, 'RESOLVED')}
                      disabled={busyId !== null}
                      className="btn btn-brand btn-sm"
                    >
                      <Check size={13} /> Resolve
                    </button>
                  )}
                  {ticket.status !== 'CLOSED' && (
                    <button
                      type="button"
                      onClick={() => void setStatus(ticket, 'CLOSED')}
                      disabled={busyId !== null}
                      className="btn btn-ghost btn-sm"
                    >
                      Close
                    </button>
                  )}
                  {ticket.status === 'CLOSED' && (
                    <button
                      type="button"
                      onClick={() => void setStatus(ticket, 'OPEN')}
                      disabled={busyId !== null}
                      className="btn btn-secondary btn-sm"
                    >
                      Reopen
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <SectionCard title="Escalation policy" description="When a human gets involved">
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            {
              title: 'AI flags uncertainty',
              body: 'If no approved knowledge answers a question, the AI offers an agent call and raises a ticket.',
            },
            {
              title: 'Lead asks for a human',
              body: '“Talk to an agent” pauses the AI, assigns the lead and notifies the agency team.',
            },
            {
              title: 'Deal terms',
              body: 'Any negotiation, discount or contract question is escalated — the AI never agrees terms.',
            },
          ].map((item) => (
            <div key={item.title} className="flex items-start gap-2.5">
              <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-dark">
                <LifeBuoy size={11} />
              </span>
              <div>
                <p className="text-[0.76rem] font-bold text-ink">{item.title}</p>
                <p className="mt-0.5 text-[0.68rem] leading-5 text-ink-muted">{item.body}</p>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
