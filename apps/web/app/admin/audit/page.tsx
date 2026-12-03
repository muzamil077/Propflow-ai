'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, History, RefreshCw, Search } from 'lucide-react';
import { api } from '@/lib/api';
import { formatDateTime, timeAgo } from '@/lib/format';
import { EmptyState, ErrorNote, PageHeader, SkeletonPage } from '@/components/ui';
import { SectionCard } from '@/components/dashboard/ui';
import type { AuditRecord } from '@/lib/types';

export default function AdminAuditPage() {
  const [records, setRecords] = useState<AuditRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setRecords(await api<AuditRecord[]>('/admin/audit'));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load the audit trail.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const actions = useMemo(
    () => Array.from(new Set(records.map((record) => record.action))).sort(),
    [records],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return records.filter((record) => {
      if (actionFilter && record.action !== actionFilter) return false;
      if (!needle) return true;
      return [
        record.action,
        record.entity,
        record.entityId ?? '',
        record.actor?.name ?? '',
        record.actor?.email ?? '',
        record.agency?.name ?? '',
        record.agency?.slug ?? '',
      ]
        .join(' ')
        .toLowerCase()
        .includes(needle);
    });
  }, [records, query, actionFilter]);

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Compliance"
        title="Audit trail"
        description="Every mutation across the platform, who made it and what changed. Append-only and agency-scoped."
        action={
          <button
            type="button"
            onClick={() => void load()}
            className="btn btn-secondary btn-sm"
          >
            <RefreshCw size={13} /> Refresh
          </button>
        }
      />

      {error && <ErrorNote message={error} />}

      <div className="card grid gap-2.5 p-3 md:grid-cols-[1.8fr_1fr]">
        <div className="relative">
          <Search
            size={15}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
          />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search actor, agency, entity or action"
            className="input !pl-9"
          />
        </div>
        <select
          value={actionFilter}
          onChange={(event) => setActionFilter(event.target.value)}
          className="select"
          aria-label="Filter by action"
        >
          <option value="">All actions</option>
          {actions.map((action) => (
            <option key={action} value={action}>
              {action}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center justify-between gap-2">
        <p className="text-[0.68rem] text-ink-muted">
          Showing {filtered.length} of {records.length} records
        </p>
        {(query || actionFilter) && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setActionFilter('');
            }}
            className="text-[0.66rem] font-semibold text-brand-dark hover:underline"
          >
            Clear filters
          </button>
        )}
      </div>

      {loading ? (
        <SkeletonPage />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<History size={20} />}
          title="No audit records match"
          body="Try a broader search or clear the action filter."
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="divide-y divide-line/70">
            {filtered.map((record) => (
              <div key={record.id}>
                <button
                  type="button"
                  onClick={() => setOpenId(openId === record.id ? null : record.id)}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-cream/60"
                >
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-sand text-ink-muted">
                    <History size={12} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[0.74rem] font-semibold text-ink">{record.action}</p>
                    <p className="truncate text-[0.62rem] text-ink-muted">
                      {record.actor?.name ?? 'System'}
                      {record.actor?.email ? ` (${record.actor.email})` : ''} · {record.entity}
                      {record.entityId ? ` · ${record.entityId.slice(0, 10)}` : ''}
                      {record.agency ? ` · ${record.agency.name}` : ' · platform'}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <div className="text-right">
                      <p className="text-[0.6rem] text-ink-muted">{formatDateTime(record.createdAt)}</p>
                      <p className="text-[0.54rem] text-ink-muted/70">{timeAgo(record.createdAt)}</p>
                    </div>
                    {openId === record.id ? (
                      <ChevronDown size={13} className="text-ink-muted" />
                    ) : (
                      <ChevronRight size={13} className="text-ink-muted" />
                    )}
                  </div>
                </button>
                {openId === record.id && (
                  <div className="bg-cream/40 px-4 py-3">
                    <div className="grid gap-2 sm:grid-cols-2">
                      <div>
                        <p className="text-[0.56rem] font-bold uppercase tracking-wide text-ink-muted">
                          Before
                        </p>
                        <pre className="mt-1 max-h-52 overflow-auto whitespace-pre-wrap rounded-lg bg-white px-2 py-1.5 text-[0.6rem] leading-4 text-ink-soft">
                          {record.before ? JSON.stringify(record.before, null, 2) : '—'}
                        </pre>
                      </div>
                      <div>
                        <p className="text-[0.56rem] font-bold uppercase tracking-wide text-ink-muted">
                          After
                        </p>
                        <pre className="mt-1 max-h-52 overflow-auto whitespace-pre-wrap rounded-lg bg-white px-2 py-1.5 text-[0.6rem] leading-4 text-ink-soft">
                          {record.after ? JSON.stringify(record.after, null, 2) : '—'}
                        </pre>
                      </div>
                    </div>
                    {record.ip && (
                      <p className="mt-2 text-[0.58rem] text-ink-muted">IP {record.ip}</p>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <SectionCard title="What is logged" description="Every mutation that matters">
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            {
              title: 'Status & ownership',
              body: 'Lead and property status changes, assignments, takeovers and opt-outs.',
            },
            {
              title: 'Commercial actions',
              body: 'Plan changes, agency approval, suspension and support ticket status.',
            },
            {
              title: 'Before & after',
              body: 'A JSON snapshot of the changed fields is retained for every record.',
            },
          ].map((item) => (
            <div key={item.title}>
              <p className="text-[0.76rem] font-bold text-ink">{item.title}</p>
              <p className="mt-0.5 text-[0.68rem] leading-5 text-ink-muted">{item.body}</p>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
