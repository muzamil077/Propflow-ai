'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  ChevronDown,
  Home,
  Mail,
  MapPin,
  Phone,
  Search,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { api } from '@/lib/api';
import { formatAed, formatDate, timeAgo } from '@/lib/format';
import { EmptyState, ErrorNote, PageHeader, SkeletonPage, Spinner } from '@/components/ui';
import { useSession } from '@/components/dashboard/session';
import { StatCard } from '@/components/dashboard/ui';
import type { AgentOption, DashboardOwnerRequest, OwnerRequestListResponse } from '@/lib/types';

const STATUS_LABELS: Record<string, string> = {
  ROUTED: 'Routed',
  NEW: 'New',
  CONTACTED: 'Contacted',
  QUALIFIED: 'Qualified',
  LISTING_AGREED: 'Listing agreed',
  CONVERTED: 'Converted',
  DECLINED: 'Declined',
};

const STATUS_TONES: Record<string, string> = {
  ROUTED: 'bg-indigo-50 text-indigo-700',
  NEW: 'bg-brand-soft text-brand-dark',
  CONTACTED: 'bg-blue-50 text-blue-700',
  QUALIFIED: 'bg-amber-50 text-amber-700',
  LISTING_AGREED: 'bg-indigo-50 text-indigo-700',
  CONVERTED: 'bg-ink text-white',
  DECLINED: 'bg-red-50 text-red-700',
};

export default function OwnerRequestsPage() {
  const { user } = useSession();
  const [data, setData] = useState<OwnerRequestListResponse | null>(null);
  const [agents, setAgents] = useState<AgentOption[]>([]);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(searchInput), 320);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    api<AgentOption[]>('/agencies/me/agents')
      .then(setAgents)
      .catch(() => setAgents([]));
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (status) params.set('status', status);
      const response = await api<OwnerRequestListResponse>(`/owner-requests?${params.toString()}`);
      setData(response);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load owner requests.');
    } finally {
      setLoading(false);
    }
  }, [search, status]);

  useEffect(() => {
    void load();
  }, [load]);

  const update = useCallback(
    async (request: DashboardOwnerRequest, patch: Record<string, unknown>) => {
      setSavingId(request.id);
      setError(null);
      try {
        const updated = await api<DashboardOwnerRequest>(`/owner-requests/${request.id}`, {
          method: 'PATCH',
          body: JSON.stringify(patch),
        });
        setData((current) =>
          current
            ? {
                ...current,
                items: current.items.map((item) => (item.id === updated.id ? updated : item)),
                counts: current.counts,
              }
            : current,
        );
        void load();
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : 'Could not update the request.');
      } finally {
        setSavingId(null);
      }
    },
    [load],
  );

  const stats = useMemo(() => {
    const counts = data?.counts ?? {};
    const open =
      (counts.ROUTED ?? 0) +
      (counts.NEW ?? 0) +
      (counts.CONTACTED ?? 0) +
      (counts.QUALIFIED ?? 0) +
      (counts.LISTING_AGREED ?? 0);
    return {
      open,
      new: counts.NEW ?? 0,
      converted: counts.CONVERTED ?? 0,
      total: data?.items.length ?? 0,
    };
  }, [data]);

  if (loading && !data) return <SkeletonPage />;

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow={user.role === 'AGENT' ? 'Your agency' : 'Seller pipeline'}
        title="Owner requests"
        description="Homeowners who asked for a valuation or rental. Nothing is published publicly until the owner approves a listing."
        action={
          <a
            href="/list-your-property"
            target="_blank"
            rel="noreferrer"
            className="btn btn-ghost btn-sm"
          >
            Public form <ArrowUpRight size={14} />
          </a>
        }
      />

      {error && <ErrorNote message={error} />}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Open requests" value={stats.open} icon={<Home size={15} />} tone="brand" />
        <StatCard label="New this week" value={stats.new} icon={<Sparkles size={15} />} tone="amber" />
        <StatCard label="Converted" value={stats.converted} icon={<UserCheck size={15} />} tone="ink" />
        <StatCard label="Showing" value={stats.total} icon={<Search size={15} />} />
      </div>

      <div className="card p-3">
        <div className="grid gap-2.5 md:grid-cols-[1fr_220px]">
          <div className="relative">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
            />
            <input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search owner, community or reference"
              className="input !pl-9"
            />
          </div>
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="select"
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            {Object.entries(STATUS_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {!data || data.items.length === 0 ? (
        <EmptyState
          icon={<Home size={18} />}
          title="No owner requests yet"
          body="Requests from the public sell/rent form are routed here with a reference and an owner contact."
        />
      ) : (
        <div className="space-y-2.5">
          {data.items.map((request) => {
            const isOpen = expanded === request.id;
            return (
              <article key={request.id} className="card overflow-hidden">
                <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <button
                    type="button"
                    onClick={() => setExpanded(isOpen ? null : request.id)}
                    className="flex min-w-0 flex-1 items-start gap-3 text-left"
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sand text-ink">
                      <Home size={17} />
                    </span>
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-ink">{request.name}</span>
                        <span
                          className={`badge ${
                            request.kind === 'SELL'
                              ? 'bg-brand-soft text-brand-dark'
                              : 'bg-sand text-ink'
                          }`}
                        >
                          {request.kind === 'SELL' ? 'Sell' : 'Rent out'}
                        </span>
                        <span className={`badge ${STATUS_TONES[request.status] ?? 'bg-sand text-ink'}`}>
                          {STATUS_LABELS[request.status] ?? request.status}
                        </span>
                      </span>
                      <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
                        <span className="inline-flex items-center gap-1">
                          <MapPin size={12} /> {request.community}
                        </span>
                        <span>{request.bedrooms ?? '—'} bed</span>
                        <span>{request.reference}</span>
                        <span>{timeAgo(request.createdAt)}</span>
                      </span>
                    </span>
                  </button>

                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    <div className="text-right">
                      <p className="text-sm font-bold text-ink">
                        {request.expectedPriceMinor
                          ? formatAed(request.expectedPriceMinor, true)
                          : 'Valuation'}
                      </p>
                      <p className="text-[0.65rem] text-ink-muted">
                        {request.assignedTo ? request.assignedTo.name : 'Unassigned'}
                      </p>
                    </div>
                    <select
                      value={request.status}
                      onChange={(event) => void update(request, { status: event.target.value })}
                      disabled={savingId === request.id}
                      className="select !w-auto !py-1.5 text-xs"
                      aria-label={`Status for ${request.name}`}
                    >
                      {Object.entries(STATUS_LABELS).map(([key, label]) => (
                        <option key={key} value={key}>
                          {label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setExpanded(isOpen ? null : request.id)}
                      className="btn btn-ghost btn-sm"
                      aria-expanded={isOpen}
                    >
                      {savingId === request.id ? <Spinner /> : <ChevronDown size={14} className={isOpen ? 'rotate-180' : ''} />}
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="grid gap-4 border-t border-line/70 bg-cream/60 p-4 md:grid-cols-[1.4fr_1fr]">
                    <div>
                      <p className="text-[0.65rem] font-bold uppercase tracking-[0.12em] text-ink-muted">
                        Owner brief
                      </p>
                      <p className="mt-2 text-sm leading-6 text-ink-soft">
                        {request.notes || 'No additional notes were provided.'}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <a href={`mailto:${request.email}`} className="btn btn-ghost btn-sm">
                          <Mail size={13} /> {request.email}
                        </a>
                        {request.phone && (
                          <a href={`tel:${request.phone.replace(/\s/g, '')}`} className="btn btn-ghost btn-sm">
                            <Phone size={13} /> {request.phone}
                          </a>
                        )}
                      </div>
                      <p className="mt-3 text-[0.68rem] text-ink-muted">
                        Received {formatDate(request.createdAt)} · {request.propertyType ?? 'Property'} ·{' '}
                        {request.kind === 'SELL' ? 'For sale' : 'For rent'}
                      </p>
                    </div>
                    <div className="space-y-3">
                      <div>
                        <label className="label" htmlFor={`assign-${request.id}`}>
                          Assigned agent
                        </label>
                        <select
                          id={`assign-${request.id}`}
                          value={request.assignedTo?.id ?? ''}
                          onChange={(event) =>
                            void update(request, { assignedToId: event.target.value || null })
                          }
                          disabled={savingId === request.id}
                          className="select"
                        >
                          <option value="">Unassigned</option>
                          {agents.map((agent) => (
                            <option key={agent.id} value={agent.id}>
                              {agent.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="rounded-xl border border-line bg-white px-3 py-2.5">
                        <p className="text-[0.65rem] font-bold uppercase tracking-[0.1em] text-ink-muted">
                          Next step
                        </p>
                        <p className="mt-1 text-xs leading-5 text-ink-soft">
                          {request.status === 'NEW'
                            ? 'Call the owner, confirm the brief and book a valuation.'
                            : request.status === 'CONTACTED'
                              ? 'Qualify the asking price and agree a listing appointment.'
                              : request.status === 'QUALIFIED'
                                ? 'Prepare the listing agreement and photo brief.'
                                : request.status === 'LISTING_AGREED'
                                  ? 'Create the property in the dashboard and publish once verified.'
                                  : request.status === 'CONVERTED'
                                    ? 'Live listing created. Keep availability confirmed every 30 days.'
                                    : 'Request closed. Keep the record for compliance.'}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
