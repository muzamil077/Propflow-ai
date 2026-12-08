'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Bell, Check, Heart, List, Mail, Map, X } from 'lucide-react';
import { api } from '@/lib/api';
import { ErrorNote, Spinner } from '@/components/ui';
import { useI18n } from '@/components/language';
import { usePublicSession } from '@/components/auth/session-store';
import type { SavedSearchResponse } from '@/lib/types';

export function SearchToolbar({
  total,
  sort,
  view,
  filters,
  title,
}: {
  total: number;
  sort: string;
  view: string;
  filters: Record<string, string>;
  title: string;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [saveOpen, setSaveOpen] = useState(false);

  function update(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete('page');
    router.push(`${pathname}?${next.toString()}`);
  }

  return (
    <>
      <div className="flex flex-col gap-3 rounded-xl border border-line bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-bold text-ink">{title}</p>
          <p className="text-[0.68rem] text-ink-muted">
            {new Intl.NumberFormat('en-AE').format(total)} {t['search.results']}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={sort}
            onChange={(event) => update('sort', event.target.value)}
            className="select !w-auto !py-1.5 text-[0.7rem]"
            aria-label={t['search.sort']}
          >
            <option value="featured">{t['search.sortFeatured']}</option>
            <option value="verified">{t['search.sortVerified']}</option>
            <option value="newest">{t['search.sortNewest']}</option>
            <option value="price_asc">{t['search.sortPriceAsc']}</option>
            <option value="price_desc">{t['search.sortPriceDesc']}</option>
          </select>

          <div className="flex rounded-lg border border-line p-0.5">
            <button
              type="button"
              onClick={() => update('view', 'list')}
              className={`grid h-7 w-8 place-items-center rounded-md ${
                view !== 'map' ? 'bg-ink text-white' : 'text-ink-muted hover:bg-cream'
              }`}
              aria-label={t['search.list']}
            >
              <List size={13} />
            </button>
            <button
              type="button"
              onClick={() => update('view', 'map')}
              className={`grid h-7 w-8 place-items-center rounded-md ${
                view === 'map' ? 'bg-ink text-white' : 'text-ink-muted hover:bg-cream'
              }`}
              aria-label={t['search.map']}
            >
              <Map size={13} />
            </button>
          </div>

          <button type="button" onClick={() => setSaveOpen(true)} className="btn btn-ghost btn-sm">
            <Bell size={13} /> {t['search.save']}
          </button>
        </div>
      </div>

      {saveOpen && (
        <SaveSearchDialog
          filters={filters}
          onClose={() => setSaveOpen(false)}
        />
      )}
    </>
  );
}

function SaveSearchDialog({
  filters,
  onClose,
}: {
  filters: Record<string, string>;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const { session } = usePublicSession();
  const buyer = session?.user.role === 'CLIENT';
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<SavedSearchResponse | null>(null);

  useEffect(() => {
    if (buyer && session) setEmail(session.user.email);
  }, [buyer, session]);

  async function save() {
    setBusy(true);
    setError(null);
    try {
      const response = await api<SavedSearchResponse>('/public/saved-searches', {
        method: 'POST',
        body: JSON.stringify({
          email: email.trim(),
          name: name.trim() || undefined,
          purpose: filters.purpose === 'SALE' || filters.purpose === 'RENT' ? filters.purpose : undefined,
          filters,
          alertsEnabled: true,
        }),
      });
      setSaved(response);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save the search.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-line bg-white shadow-lift animate-scale-in">
        <div className="flex items-center justify-between border-b border-line/70 px-5 py-4">
          <div>
            <h2 className="text-sm font-bold text-ink">{t['search.save']}</h2>
            <p className="mt-0.5 text-[0.68rem] text-ink-muted">{t['search.saveBody']}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-full text-ink-muted hover:bg-cream hover:text-ink"
            aria-label={t['common.close']}
          >
            <X size={16} />
          </button>
        </div>

        {saved ? (
          <div className="p-5">
            <p className="flex items-center gap-2 text-sm font-bold text-ink">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-soft text-brand-dark">
                <Check size={16} />
              </span>
              {t['search.saved']}
            </p>
            <p className="mt-2 text-[0.7rem] leading-5 text-ink-muted">
              Alerts go to {saved.email}. Every email includes a one-click unsubscribe link.
            </p>
            {buyer && (
              <Link href="/buyer/saved-searches" className="btn btn-primary btn-sm mt-4 w-full">
                <Heart size={13} /> Open in my portal
              </Link>
            )}
            <Link
              href={`/saved-searches/${saved.token}`}
              className={`btn btn-secondary btn-sm w-full ${buyer ? 'mt-2' : 'mt-4'}`}
            >
              Manage this search
            </Link>
            <button type="button" onClick={onClose} className="btn btn-primary btn-sm mt-2 w-full">
              {t['common.close']}
            </button>
          </div>
        ) : (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void save();
            }}
            className="space-y-3 p-5"
          >
            <div>
              <label className="label" htmlFor="save-name">
                Name this search (optional)
              </label>
              <input
                id="save-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Marina 2-bed under AED 2.6M"
                className="input"
              />
            </div>
            <div>
              <label className="label" htmlFor="save-email">
                {buyer ? 'Alerts email' : t['search.email']}
              </label>
              <div className="relative">
                <Mail
                  size={14}
                  className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-muted"
                />
                <input
                  id="save-email"
                  type="email"
                  required
                  readOnly={buyer}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  className={`input !ps-9 ${buyer ? 'bg-cream text-ink-muted' : ''}`}
                />
              </div>
              {buyer && (
                <p className="mt-1.5 flex items-center gap-1 text-[0.62rem] text-brand-dark">
                  <Check size={11} /> Saved to your buyer portal and linked to your account.
                </p>
              )}
            </div>
            {error && <ErrorNote message={error} />}
            <button type="submit" disabled={busy} className="btn btn-primary w-full">
              {busy ? <Spinner className="text-white" /> : <Bell size={14} />}
              {t['search.saveCta']}
            </button>
            <p className="text-center text-[0.62rem] text-ink-muted">
              No spam. One email when a new verified home matches.
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
