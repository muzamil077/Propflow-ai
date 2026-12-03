'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Inbox,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { LEAD_STATUS_LABELS, type LeadStatus } from '@propflow/shared';
import { api } from '@/lib/api';
import { formatAed, sourceLabel, timeAgo } from '@/lib/format';
import { Avatar, ModeBadge, ScoreRing, StatusBadge, TemperatureBadge } from '@/components/badges';
import { EmptyState, ErrorNote, PageHeader, SkeletonPage } from '@/components/ui';
import { useSession } from '@/components/dashboard/session';
import type { AgentOption, LeadListResponse, LeadSummary } from '@/lib/types';

const STATUSES = Object.keys(LEAD_STATUS_LABELS) as LeadStatus[];

export default function LeadsPage() {
  const router = useRouter();
  const { user } = useSession();
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [temperature, setTemperature] = useState('');
  const [assignedToId, setAssignedToId] = useState('');
  const [sort, setSort] = useState<'score' | 'recent'>('score');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<LeadListResponse | null>(null);
  const [agents, setAgents] = useState<AgentOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 320);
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
      const params = new URLSearchParams({ page: String(page), pageSize: '25', sort });
      if (search) params.set('search', search);
      if (status) params.set('status', status);
      if (temperature) params.set('temperature', temperature);
      if (assignedToId) params.set('assignedToId', assignedToId);
      const response = await api<LeadListResponse>(`/leads?${params.toString()}`);
      setData(response);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load leads.');
    } finally {
      setLoading(false);
    }
  }, [assignedToId, page, search, sort, status, temperature]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const hasFilters = Boolean(search || status || temperature || assignedToId);

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow={user.role === 'AGENT' ? 'Your assigned leads' : 'Agency inbox'}
        title="Leads"
        description="Every enquiry, ranked by score. Open a lead to read the AI transcript, take over or start follow-up."
        action={
          <div className="flex items-center gap-2 rounded-xl border border-line bg-white px-3 py-2">
            <Inbox size={15} className="text-brand" />
            <span className="text-[0.72rem] font-semibold text-ink">
              {data?.total ?? 0} total
            </span>
          </div>
        }
      />

      <div className="card p-3">
        <div className="grid gap-2.5 md:grid-cols-[1.4fr_1fr_1fr_1fr_auto]">
          <div className="relative">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
            />
            <input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search name, email, phone or reference"
              className="input !pl-9"
            />
          </div>
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            className="select"
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            {STATUSES.map((key) => (
              <option key={key} value={key}>
                {LEAD_STATUS_LABELS[key]}
              </option>
            ))}
          </select>
          <select
            value={temperature}
            onChange={(event) => {
              setTemperature(event.target.value);
              setPage(1);
            }}
            className="select"
            aria-label="Filter by temperature"
          >
            <option value="">All temperatures</option>
            <option value="HOT">Hot</option>
            <option value="WARM">Warm</option>
            <option value="COLD">Cold</option>
          </select>
          <select
            value={assignedToId}
            onChange={(event) => {
              setAssignedToId(event.target.value);
              setPage(1);
            }}
            className="select"
            aria-label="Filter by agent"
          >
            <option value="">All agents</option>
            {agents.map((agent) => (
              <option key={agent.id} value={agent.id}>
                {agent.name}
              </option>
            ))}
          </select>
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value as 'score' | 'recent')}
            className="select md:w-32"
            aria-label="Sort leads"
          >
            <option value="score">Top score</option>
            <option value="recent">Most recent</option>
          </select>
        </div>
        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setSearchInput('');
              setSearch('');
              setStatus('');
              setTemperature('');
              setAssignedToId('');
              setPage(1);
            }}
            className="mt-2 flex items-center gap-1 text-[0.68rem] font-semibold text-brand-dark hover:underline"
          >
            <SlidersHorizontal size={11} /> Clear filters
          </button>
        )}
      </div>

      {error && <ErrorNote message={error} />}

      {loading && !data ? (
        <SkeletonPage />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={<Inbox size={20} />}
          title={hasFilters ? 'No leads match those filters' : 'No leads yet'}
          body={
            hasFilters
              ? 'Try a broader search or clear the filters.'
              : 'New website enquiries and AI chats will appear here.'
          }
        />
      ) : (
        <div className={`card overflow-hidden transition-opacity ${loading ? 'opacity-60' : ''}`}>
          <div className="overflow-x-auto">
            <table className="table-pf">
              <thead>
                <tr>
                  <th>Lead</th>
                  <th>Score</th>
                  <th>Status</th>
                  <th>Source</th>
                  <th>Assigned</th>
                  <th>Last activity</th>
                  <th>Conversation</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.items.map((lead: LeadSummary) => (
                  <tr
                    key={lead.id}
                    onClick={() => router.push(`/dashboard/leads/${lead.id}`)}
                    className="cursor-pointer"
                  >
                    <td>
                      <div className="flex items-center gap-2.5">
                        <Avatar
                          name={`${lead.firstName} ${lead.lastName ?? ''}`}
                          src={lead.assignedTo?.avatarUrl}
                          size={32}
                        />
                        <div className="min-w-0">
                          <p className="truncate text-[0.8rem] font-semibold text-ink">
                            {lead.firstName} {lead.lastName}
                          </p>
                          <p className="text-[0.62rem] text-ink-muted">
                            {lead.reference} · {lead.email ?? lead.phone ?? 'No contact'}
                          </p>
                          {lead.primaryProperty && (
                            <p className="mt-0.5 max-w-[190px] truncate text-[0.62rem] text-ink-muted">
                              {lead.primaryProperty.title} ·{' '}
                              {formatAed(lead.primaryProperty.priceMinor, true)}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <ScoreRing score={lead.score} size={38} />
                        <TemperatureBadge
                          temperature={lead.temperature}
                          score={lead.score}
                          showScore={false}
                        />
                      </div>
                    </td>
                    <td>
                      <StatusBadge status={lead.status} />
                    </td>
                    <td className="whitespace-nowrap text-[0.7rem] text-ink-muted">
                      {sourceLabel(lead.source)}
                    </td>
                    <td>
                      {lead.assignedTo ? (
                        <div className="flex items-center gap-1.5">
                          <Avatar name={lead.assignedTo.name} size={22} />
                          <span className="max-w-[90px] truncate text-[0.7rem] text-ink-soft">
                            {lead.assignedTo.name.split(' ')[0]}
                          </span>
                        </div>
                      ) : (
                        <span className="badge bg-amber-50 text-amber-800">Unassigned</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap text-[0.68rem] text-ink-muted">
                      {timeAgo(lead.lastActivityAt)}
                    </td>
                    <td>
                      <div className="max-w-[210px]">
                        <ModeBadge mode={lead.conversationMode ?? 'AI'} />
                        {lead.lastMessage && (
                          <p className="mt-1 line-clamp-1 text-[0.64rem] text-ink-muted">
                            {lead.lastMessage.role === 'USER' ? 'Lead: ' : 'AI: '}
                            {lead.lastMessage.content}
                          </p>
                        )}
                      </div>
                    </td>
                    <td>
                      <Link
                        href={`/dashboard/leads/${lead.id}`}
                        onClick={(event) => event.stopPropagation()}
                        className="grid h-7 w-7 place-items-center rounded-full border border-line text-ink-muted transition-colors hover:border-brand/40 hover:text-brand-dark"
                        aria-label={`Open ${lead.firstName}`}
                      >
                        <ArrowRight size={13} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-line/70 px-4 py-3">
            <p className="text-[0.68rem] text-ink-muted">
              Showing {(data.page - 1) * data.pageSize + 1}–
              {Math.min(data.page * data.pageSize, data.total)} of {data.total}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                disabled={data.page <= 1 || loading}
                className="btn btn-secondary btn-sm !px-2.5"
                aria-label="Previous page"
              >
                <ChevronLeft size={14} />
              </button>
              <span className="text-[0.68rem] font-semibold text-ink">
                {data.page} / {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
                disabled={data.page >= totalPages || loading}
                className="btn btn-secondary btn-sm !px-2.5"
                aria-label="Next page"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
