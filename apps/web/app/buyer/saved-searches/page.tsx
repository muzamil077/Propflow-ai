'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell, BellOff, ExternalLink, Search, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { EmptyState, ErrorNote, Spinner } from '@/components/ui';
import type { BuyerSavedSearch } from '@/lib/types';

const FILTER_LABELS: Record<string, string> = {
  purpose: 'Purpose',
  search: 'Keyword',
  community: 'Area',
  type: 'Type',
  minPrice: 'Min price',
  maxPrice: 'Max price',
  bedrooms: 'Beds',
  bathrooms: 'Baths',
  minSize: 'Min size',
  furnished: 'Furnished',
  verified: 'Verified',
};

function describeFilters(filters: Record<string, unknown>) {
  const chips: string[] = [];
  for (const [key, value] of Object.entries(filters ?? {})) {
    if (value === undefined || value === null || value === '' || typeof value === 'object') continue;
    const label = FILTER_LABELS[key];
    if (!label) continue;
    let text = String(value);
    if (key === 'purpose') text = value === 'RENT' ? 'Rent' : value === 'SALE' ? 'Buy' : text;
    else if (key === 'minPrice') text = `AED ${text}`;
    else if (key === 'maxPrice') text = `AED ${text}`;
    else if (key === 'minSize') text = `${text} sqft`;
    else if (key === 'bedrooms') text = `${text}+ beds`;
    else if (key === 'bathrooms') text = `${text}+ baths`;
    else if (value === true || value === 'true') text = 'Yes';
    chips.push(`${label}: ${text}`);
  }
  return chips.length > 0 ? chips : ['All verified homes'];
}

export default function BuyerSavedSearchesPage() {
  const [items, setItems] = useState<BuyerSavedSearch[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api<{ items: BuyerSavedSearch[] }>('/buyer/saved-searches')
      .then((response) => {
        if (active) setItems(response.items);
      })
      .catch((caught) => {
        if (active) {
          setError(caught instanceof Error ? caught.message : 'Could not load your saved searches.');
        }
      });
    return () => {
      active = false;
    };
  }, []);

  async function toggleAlerts(item: BuyerSavedSearch) {
    setBusy(item.id);
    setError(null);
    try {
      const response = await api<{ alertsEnabled: boolean }>(
        `/buyer/saved-searches/${encodeURIComponent(item.id)}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ alertsEnabled: !item.alertsEnabled }),
        },
      );
      setItems((current) =>
        current?.map((entry) =>
          entry.id === item.id ? { ...entry, alertsEnabled: response.alertsEnabled } : entry,
        ) ?? null,
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not update alerts.');
    } finally {
      setBusy(null);
    }
  }

  async function remove(item: BuyerSavedSearch) {
    setBusy(item.id);
    setError(null);
    try {
      await api(`/buyer/saved-searches/${encodeURIComponent(item.id)}`, { method: 'DELETE' });
      setItems((current) => current?.filter((entry) => entry.id !== item.id) ?? null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not delete this search.');
    } finally {
      setBusy(null);
    }
  }

  if (!items) {
    return (
      <div>
        {error ? (
          <ErrorNote message={error} />
        ) : (
          <div className="space-y-3">
            {[0, 1].map((index) => (
              <div key={index} className="skeleton h-36" />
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
          <p className="eyebrow">Alerts</p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink">Saved searches</h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-6 text-ink-muted">
            We check new verified listings against each search and email you once when there is a
            match. Every alert has a one-click unsubscribe link.
          </p>
        </div>
        <Link href="/properties" className="btn btn-brand btn-sm">
          <Search size={14} /> Save a new search
        </Link>
      </div>

      {error && <ErrorNote message={error} />}

      {items.length === 0 ? (
        <EmptyState
          icon={<Bell size={22} />}
          title="No saved searches"
          body="Run a search on the marketplace, then choose Save search. Signed-in searches are stored here and tied to your account email."
          action={
            <Link href="/properties" className="btn btn-primary btn-sm">
              Search listings
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const chips = describeFilters(item.filters);
            const working = busy === item.id;
            return (
              <article key={item.id} className="card p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-[0.92rem] font-bold text-ink">
                        {item.name || 'Property search'}
                      </h2>
                      {item.alertsEnabled ? (
                        <span className="badge bg-brand-soft text-brand-dark">
                          <Bell size={10} /> Alerts on
                        </span>
                      ) : (
                        <span className="badge bg-slate-100 text-slate-500">
                          <BellOff size={10} /> Alerts off
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[0.66rem] text-ink-muted">
                      Saved {formatDate(item.createdAt)} · alerts to {item.email}
                      {item.lastAlertAt ? ` · last alert ${formatDate(item.lastAlertAt)}` : ''}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {chips.map((chip) => (
                        <span
                          key={chip}
                          className="rounded-full border border-line bg-cream/70 px-2.5 py-1 text-[0.64rem] font-medium text-ink-soft"
                        >
                          {chip}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void toggleAlerts(item)}
                      disabled={working}
                      role="switch"
                      aria-checked={item.alertsEnabled}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                        item.alertsEnabled ? 'bg-brand' : 'bg-line'
                      } ${working ? 'opacity-60' : ''}`}
                      aria-label={item.alertsEnabled ? 'Turn alerts off' : 'Turn alerts on'}
                      title={item.alertsEnabled ? 'Turn alerts off' : 'Turn alerts on'}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                          item.alertsEnabled ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line/70 pt-3">
                  <Link href={`/saved-searches/${item.token}`} className="btn btn-secondary btn-sm">
                    <ExternalLink size={12} /> Manage this search
                  </Link>
                  <button
                    type="button"
                    onClick={() => void remove(item)}
                    disabled={working}
                    className="btn btn-ghost btn-sm !text-rose-600"
                  >
                    {working ? <Spinner className="text-rose-600" /> : <Trash2 size={12} />}
                    Delete
                  </button>
                  {!item.alertsEnabled && (
                    <span className="ms-auto text-[0.64rem] text-ink-muted">
                      Alerts paused — the search stays saved.
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
