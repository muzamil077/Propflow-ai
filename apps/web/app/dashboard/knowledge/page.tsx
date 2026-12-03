'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  FileText,
  Layers,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  X,
  XCircle,
  Archive,
} from 'lucide-react';
import { api } from '@/lib/api';
import { formatDate, timeAgo } from '@/lib/format';
import { EmptyState, ErrorNote, PageHeader, SkeletonPage, Spinner } from '@/components/ui';
import { SectionCard, Tabs } from '@/components/dashboard/ui';
import { useSession } from '@/components/dashboard/session';
import type { KnowledgeSource } from '@/lib/types';

const SOURCE_TYPES = [
  { value: 'FAQ', label: 'FAQ' },
  { value: 'POLICY', label: 'Policy' },
  { value: 'AREA_GUIDE', label: 'Area guide' },
  { value: 'PROCESS', label: 'Process guide' },
  { value: 'PRICING', label: 'Fees & pricing' },
  { value: 'SCRIPT', label: 'Agent script' },
];

const STATUS_STYLES: Record<string, string> = {
  APPROVED: 'bg-brand-soft text-brand-dark',
  DRAFT: 'bg-amber-50 text-amber-800',
  ARCHIVED: 'bg-slate-100 text-slate-600',
};

interface SearchHit {
  id: string;
  content: string;
  title: string;
  sourceType: string;
  sourceTitle: string;
}

interface Draft {
  title: string;
  type: string;
  description: string;
  content: string;
  status: 'DRAFT' | 'APPROVED';
}

const EMPTY_DRAFT: Draft = {
  title: '',
  type: 'FAQ',
  description: '',
  content: '',
  status: 'DRAFT',
};

export default function KnowledgePage() {
  const { user } = useSession();
  const [sources, setSources] = useState<KnowledgeSource[]>([]);
  const [stats, setStats] = useState<{ sources: number; documents: number; approved: number; chunks: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [filter, setFilter] = useState('');
  const [tab, setTab] = useState<'sources' | 'search'>('sources');
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<SearchHit[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [editing, setEditing] = useState<{ source: KnowledgeSource; documentId: string } | null>(null);
  const [editDraft, setEditDraft] = useState({ title: '', content: '' });

  const canManage = user.role === 'AGENCY_OWNER' || user.role === 'MANAGER';

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [list, nextStats] = await Promise.all([
        api<KnowledgeSource[]>('/knowledge'),
        api<{ sources: number; documents: number; approved: number; chunks: number }>('/knowledge/stats'),
      ]);
      setSources(list);
      setStats(nextStats);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load the knowledge base.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function createSource() {
    setSaving(true);
    setFormError(null);
    try {
      await api('/knowledge', {
        method: 'POST',
        body: JSON.stringify({
          title: draft.title.trim(),
          type: draft.type,
          description: draft.description.trim() || undefined,
          content: draft.content.trim(),
          status: draft.status,
        }),
      });
      setFormOpen(false);
      setDraft(EMPTY_DRAFT);
      setNotice(
        draft.status === 'APPROVED'
          ? 'Source created, approved and indexed. The AI can answer from it now.'
          : 'Draft source created and indexed. Approve it to let the AI answer from it.',
      );
      await load();
    } catch (caught) {
      setFormError(caught instanceof Error ? caught.message : 'The source could not be created.');
    } finally {
      setSaving(false);
    }
  }

  async function setStatus(source: KnowledgeSource, documentId: string, status: 'APPROVED' | 'ARCHIVED' | 'DRAFT') {
    setBusyId(documentId);
    setError(null);
    setNotice(null);
    try {
      await api(`/knowledge/documents/${documentId}/${status === 'APPROVED' ? 'approve' : 'archive'}`, {
        method: 'POST',
      });
      setNotice(
        status === 'APPROVED'
          ? `“${source.title}” approved. The assistant can now cite it.`
          : `“${source.title}” archived. It will no longer be retrieved.`,
      );
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The status could not be changed.');
    } finally {
      setBusyId(null);
    }
  }

  async function saveDocument() {
    if (!editing) return;
    setSaving(true);
    setFormError(null);
    try {
      await api(`/knowledge/documents/${editing.documentId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title: editDraft.title.trim(),
          content: editDraft.content.trim(),
        }),
      });
      setEditing(null);
      setNotice('Document updated and re-indexed.');
      await load();
    } catch (caught) {
      setFormError(caught instanceof Error ? caught.message : 'The document could not be saved.');
    } finally {
      setSaving(false);
    }
  }

  async function runSearch() {
    if (!query.trim()) return;
    setSearching(true);
    setError(null);
    try {
      setHits(await api<SearchHit[]>('/knowledge/search', {
        method: 'POST',
        body: JSON.stringify({ query: query.trim() }),
      }));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The search could not be run.');
    } finally {
      setSearching(false);
    }
  }

  const filtered = useMemo(
    () => (filter ? sources.filter((source) => source.status === filter) : sources),
    [sources, filter],
  );

  const totalDocuments = stats?.documents ?? 0;
  const approvedDocuments = stats?.approved ?? 0;
  const coverage = totalDocuments > 0 ? Math.round((approvedDocuments / totalDocuments) * 100) : 0;

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Grounding"
        title="Knowledge base"
        description="The approved content the AI is allowed to answer from. Nothing here means the assistant says it doesn't know — it never invents policy."
        action={
          canManage ? (
            <button type="button" onClick={() => setFormOpen(true)} className="btn btn-primary btn-sm">
              <Plus size={14} /> Add source
            </button>
          ) : undefined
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
          { label: 'Sources', value: stats?.sources ?? 0, Icon: BookOpen },
          { label: 'Documents', value: totalDocuments, Icon: FileText },
          { label: 'Approved', value: approvedDocuments, Icon: CheckCircle2 },
          { label: 'Indexed chunks', value: stats?.chunks ?? 0, Icon: Layers },
        ].map((stat) => (
          <div key={stat.label} className="card flex items-center gap-3 p-4">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-sand text-ink">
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
            { key: 'sources', label: 'Sources', count: sources.length },
            { key: 'search', label: 'Retrieval test' },
          ]}
          active={tab}
          onChange={(key) => setTab(key as 'sources' | 'search')}
        />
        {tab === 'sources' && (
          <div className="flex items-center gap-1.5">
            {[
              { value: '', label: 'All' },
              { value: 'APPROVED', label: 'Approved' },
              { value: 'DRAFT', label: 'Draft' },
              { value: 'ARCHIVED', label: 'Archived' },
            ].map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setFilter(option.value)}
                className={`rounded-full px-3 py-1 text-[0.68rem] font-semibold ${
                  filter === option.value
                    ? 'bg-ink text-white'
                    : 'bg-white text-ink-muted ring-1 ring-line'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {tab === 'search' ? (
        <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-3">
            <div className="card p-4">
              <label className="label" htmlFor="kb-query">
                Ask the knowledge base
              </label>
              <div className="flex gap-2">
                <input
                  id="kb-query"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') void runSearch();
                  }}
                  placeholder="What are the service charges? How does the buying process work?"
                  className="input"
                />
                <button
                  type="button"
                  onClick={() => void runSearch()}
                  disabled={searching || !query.trim()}
                  className="btn btn-primary btn-sm shrink-0 !px-3"
                >
                  {searching ? <Spinner className="text-white" /> : <Search size={14} />}
                </button>
              </div>
              <p className="mt-2 text-[0.64rem] leading-5 text-ink-muted">
                This runs the exact retrieval the AI uses: keyword match across approved, indexed
                chunks. Only approved sources can be returned.
              </p>
            </div>

            {hits === null ? (
              <EmptyState
                icon={<Sparkles size={18} />}
                title="Test what the assistant knows"
                body="Run a question to see which approved chunks would be used to answer it."
              />
            ) : hits.length === 0 ? (
              <EmptyState
                icon={<XCircle size={18} />}
                title="No approved content matched"
                body="The AI would say it doesn't know and offer to pass the question to an agent. Add or approve a source to fill the gap."
              />
            ) : (
              <div className="space-y-2.5">
                {hits.map((hit, index) => (
                  <div key={hit.id} className="card p-4">
                    <div className="flex items-center gap-2">
                      <span className="grid h-5 w-5 place-items-center rounded-full bg-brand text-[0.55rem] font-bold text-white">
                        {index + 1}
                      </span>
                      <p className="text-[0.78rem] font-bold text-ink">{hit.title}</p>
                      <span className="badge bg-cream text-ink-muted">{hit.sourceType.toLowerCase()}</span>
                    </div>
                    <p className="mt-2 whitespace-pre-line text-[0.72rem] leading-5 text-ink-soft">
                      {hit.content}
                    </p>
                    <p className="mt-2 text-[0.6rem] text-ink-muted">From {hit.sourceTitle}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <SectionCard title="How grounding works" description="No open-web answers, ever">
            <ol className="space-y-3">
              {[
                'Your documents are split into overlapping chunks and indexed per agency.',
                'Only chunks whose parent source is APPROVED can be retrieved.',
                'The assistant answers from the top matching chunks and cites that it is general information.',
                'If nothing matches, it says so and offers an agent handover instead of guessing.',
              ].map((step, index) => (
                <li key={step} className="flex items-start gap-2.5">
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-sand text-[0.58rem] font-bold text-ink">
                    {index + 1}
                  </span>
                  <span className="text-[0.72rem] leading-5 text-ink-soft">{step}</span>
                </li>
              ))}
            </ol>
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-brand/25 bg-brand-soft/50 px-3 py-2.5">
              <ShieldCheck size={14} className="mt-0.5 shrink-0 text-brand-dark" />
              <p className="text-[0.66rem] leading-5 text-ink">
                Agency isolation is enforced at the query level. Marina & Co. content can never be
                retrieved in a Palm Gate conversation.
              </p>
            </div>
          </SectionCard>
        </div>
      ) : loading ? (
        <SkeletonPage />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<BookOpen size={20} />}
          title={filter ? `No ${filter.toLowerCase()} sources` : 'No knowledge sources yet'}
          body={
            filter
              ? 'Try another status filter.'
              : 'Add your first FAQ or policy so the assistant can answer accurately.'
          }
          action={
            canManage && !filter ? (
              <button type="button" onClick={() => setFormOpen(true)} className="btn btn-primary btn-sm">
                <Plus size={14} /> Add source
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((source) => {
            const document = source.documents[0];
            const chunks = document?._count?.chunks ?? 0;
            return (
              <div key={source.id} className="card overflow-hidden">
                <div className="flex flex-col gap-3 border-b border-line/70 px-4 py-3.5 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-sand text-ink">
                      <FileText size={15} />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h2 className="text-[0.88rem] font-bold text-ink">{source.title}</h2>
                        <span className={`badge ${STATUS_STYLES[source.status] ?? 'bg-slate-100 text-slate-600'}`}>
                          {source.status.toLowerCase()}
                        </span>
                        <span className="badge bg-cream text-ink-muted">{source.type.toLowerCase()}</span>
                      </div>
                      {source.description && (
                        <p className="mt-0.5 text-[0.7rem] text-ink-muted">{source.description}</p>
                      )}
                      <p className="mt-1 text-[0.62rem] text-ink-muted">
                        {chunks} indexed chunk{chunks === 1 ? '' : 's'} · updated {timeAgo(source.updatedAt)}
                        {document?.approvedAt ? ` · approved ${formatDate(document.approvedAt)}` : ''}
                      </p>
                    </div>
                  </div>

                  {canManage && document && (
                    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditing({ source, documentId: document.id });
                          setEditDraft({ title: document.title, content: document.content });
                          setFormError(null);
                        }}
                        className="btn btn-secondary btn-sm"
                      >
                        <Pencil size={12} /> Edit
                      </button>
                      {source.status !== 'APPROVED' && (
                        <button
                          type="button"
                          onClick={() => void setStatus(source, document.id, 'APPROVED')}
                          disabled={busyId !== null}
                          className="btn btn-brand btn-sm"
                        >
                          <CheckCircle2 size={12} /> Approve
                        </button>
                      )}
                      {source.status !== 'ARCHIVED' && (
                        <button
                          type="button"
                          onClick={() => void setStatus(source, document.id, 'ARCHIVED')}
                          disabled={busyId !== null}
                          className="grid h-8 w-8 place-items-center rounded-full border border-line text-ink-muted hover:border-red-200 hover:text-red-600"
                          aria-label="Archive source"
                        >
                          <Archive size={13} />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {document && (
                  <div className="bg-cream/40 px-4 py-3">
                    <p className="line-clamp-3 whitespace-pre-line text-[0.7rem] leading-5 text-ink-soft">
                      {document.content}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink/40 p-4 backdrop-blur-sm sm:items-center">
          <div className="my-6 w-full max-w-2xl overflow-hidden rounded-2xl border border-line bg-white shadow-lift animate-scale-in">
            <div className="flex items-center justify-between border-b border-line/70 px-5 py-4">
              <div>
                <h2 className="text-[0.95rem] font-bold text-ink">Add a knowledge source</h2>
                <p className="text-[0.68rem] text-ink-muted">
                  The AI can only answer from approved, indexed content.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="grid h-8 w-8 place-items-center rounded-full text-ink-muted hover:bg-cream hover:text-ink"
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </div>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void createSource();
              }}
              className="max-h-[calc(100vh-12rem)] space-y-3 overflow-y-auto p-5"
            >
              <div className="grid gap-3 sm:grid-cols-[1.6fr_1fr]">
                <div>
                  <label className="label" htmlFor="kb-title">
                    Title *
                  </label>
                  <input
                    id="kb-title"
                    required
                    minLength={2}
                    value={draft.title}
                    onChange={(event) => setDraft({ ...draft, title: event.target.value })}
                    className="input"
                    placeholder="Service charges explained"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="kb-type">
                    Type
                  </label>
                  <select
                    id="kb-type"
                    value={draft.type}
                    onChange={(event) => setDraft({ ...draft, type: event.target.value })}
                    className="select"
                  >
                    {SOURCE_TYPES.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="label" htmlFor="kb-description">
                  Short description
                </label>
                <input
                  id="kb-description"
                  value={draft.description}
                  onChange={(event) => setDraft({ ...draft, description: event.target.value })}
                  className="input"
                  placeholder="What this source covers and when the AI should use it"
                />
              </div>

              <div>
                <label className="label" htmlFor="kb-content">
                  Content *
                </label>
                <textarea
                  id="kb-content"
                  required
                  minLength={10}
                  rows={9}
                  value={draft.content}
                  onChange={(event) => setDraft({ ...draft, content: event.target.value })}
                  className="textarea"
                  placeholder="Write the approved answer exactly as the AI should use it. Keep it factual — no invented fees or guarantees."
                />
                <p className="mt-1 text-[0.62rem] text-ink-muted">
                  Plain text. This will be chunked and indexed automatically on save.
                </p>
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 rounded-lg bg-cream px-3 py-2.5">
                <input
                  type="checkbox"
                  checked={draft.status === 'APPROVED'}
                  onChange={(event) =>
                    setDraft({ ...draft, status: event.target.checked ? 'APPROVED' : 'DRAFT' })
                  }
                  className="h-3.5 w-3.5 accent-[#0E9F6E]"
                />
                <span className="text-[0.72rem] text-ink-soft">
                  Approve immediately so the AI can answer from it
                </span>
              </label>

              {formError && (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[0.74rem] text-red-700">
                  {formError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 border-t border-line/70 pt-3">
                <button type="button" onClick={() => setFormOpen(false)} className="btn btn-ghost btn-sm">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn btn-primary btn-sm">
                  {saving ? <Spinner className="text-white" /> : null}
                  {saving ? 'Indexing…' : 'Create source'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink/40 p-4 backdrop-blur-sm sm:items-center">
          <div className="my-6 w-full max-w-2xl overflow-hidden rounded-2xl border border-line bg-white shadow-lift animate-scale-in">
            <div className="flex items-center justify-between border-b border-line/70 px-5 py-4">
              <div>
                <h2 className="text-[0.95rem] font-bold text-ink">Edit source</h2>
                <p className="text-[0.68rem] text-ink-muted">{editing.source.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="grid h-8 w-8 place-items-center rounded-full text-ink-muted hover:bg-cream hover:text-ink"
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </div>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void saveDocument();
              }}
              className="space-y-3 p-5"
            >
              <div>
                <label className="label" htmlFor="edit-kb-title">
                  Title
                </label>
                <input
                  id="edit-kb-title"
                  value={editDraft.title}
                  onChange={(event) => setEditDraft({ ...editDraft, title: event.target.value })}
                  className="input"
                />
              </div>
              <div>
                <label className="label" htmlFor="edit-kb-content">
                  Content
                </label>
                <textarea
                  id="edit-kb-content"
                  rows={10}
                  value={editDraft.content}
                  onChange={(event) => setEditDraft({ ...editDraft, content: event.target.value })}
                  className="textarea"
                />
              </div>
              {formError && (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[0.74rem] text-red-700">
                  {formError}
                </p>
              )}
              <div className="flex items-center justify-end gap-2 border-t border-line/70 pt-3">
                <button type="button" onClick={() => setEditing(null)} className="btn btn-ghost btn-sm">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn btn-primary btn-sm">
                  {saving ? <Spinner className="text-white" /> : null}
                  {saving ? 'Saving…' : 'Save & re-index'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <SectionCard title="Coverage" description="Approved documents available to the AI">
        <div className="flex items-center gap-4">
          <div className="flex h-2 flex-1 overflow-hidden rounded-full bg-sand">
            <span className="h-full rounded-full bg-brand" style={{ width: `${coverage}%` }} />
          </div>
          <span className="text-[0.72rem] font-bold text-ink">{coverage}%</span>
        </div>
        <p className="mt-2 text-[0.68rem] leading-5 text-ink-muted">
          {approvedDocuments} of {totalDocuments} documents are approved. Drafts and archived
          sources are never retrieved by the assistant.
        </p>
      </SectionCard>
    </div>
  );
}
