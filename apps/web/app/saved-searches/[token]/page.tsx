'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  BellOff,
  CheckCircle2,
  Clock3,
  Mail,
  MapPin,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { PROPERTY_TYPE_LABELS, type PropertyType } from '@propflow/shared';
import { Logo } from '@/components/logo';
import { Spinner } from '@/components/ui';
import { api } from '@/lib/api';

interface SavedSearchInfo {
  id: string;
  email: string;
  name: string | null;
  purpose: string | null;
  filters: Record<string, unknown>;
  alertsEnabled: boolean;
  createdAt: string;
  lastAlertAt: string | null;
}

const FILTER_KEYS = [
  'purpose',
  'search',
  'community',
  'type',
  'minPrice',
  'maxPrice',
  'bedrooms',
  'bathrooms',
  'minSize',
  'furnished',
  'verified',
];

function value(filters: Record<string, unknown>, key: string) {
  const raw = filters[key];
  return typeof raw === 'string' ? raw.trim() : '';
}

function formatAed(value: string) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return `AED ${value}`;
  return `AED ${new Intl.NumberFormat('en-AE', { maximumFractionDigits: 0 }).format(amount)}`;
}

function summary(info: SavedSearchInfo) {
  const filters = info.filters ?? {};
  const parts: string[] = [];
  const purpose = info.purpose ?? value(filters, 'purpose');
  parts.push(purpose === 'RENT' ? 'For rent' : purpose === 'SALE' ? 'For sale' : 'Buy or rent');

  const community = value(filters, 'community');
  if (community) parts.push(community);

  const type = value(filters, 'type');
  if (type && type in PROPERTY_TYPE_LABELS) {
    parts.push(PROPERTY_TYPE_LABELS[type as PropertyType]);
  }

  const bedrooms = value(filters, 'bedrooms');
  if (bedrooms) parts.push(`${bedrooms}+ beds`);

  const bathrooms = value(filters, 'bathrooms');
  if (bathrooms) parts.push(`${bathrooms}+ baths`);

  if (value(filters, 'furnished') === 'true') parts.push('Furnished');
  if (value(filters, 'verified') === 'true') parts.push('Verified only');

  const min = value(filters, 'minPrice');
  const max = value(filters, 'maxPrice');
  if (min && max) parts.push(`${formatAed(min)} – ${formatAed(max)}`);
  else if (max) parts.push(`Up to ${formatAed(max)}`);
  else if (min) parts.push(`From ${formatAed(min)}`);

  const search = value(filters, 'search');
  if (search) parts.push(`“${search}”`);

  return parts;
}

function resultsHref(info: SavedSearchInfo) {
  const params = new URLSearchParams();
  const filters = info.filters ?? {};
  for (const key of FILTER_KEYS) {
    const item = value(filters, key);
    if (item) params.set(key, item);
  }
  if (!params.has('purpose') && info.purpose) params.set('purpose', info.purpose);
  return `/properties${params.size ? `?${params.toString()}` : ''}`;
}

export default function SavedSearchPage() {
  const params = useParams<{ token: string }>();
  const token = params.token;
  const [info, setInfo] = useState<SavedSearchInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api<SavedSearchInfo>(`/public/saved-searches/${token}`)
      .then((response) => {
        if (active) setInfo(response);
      })
      .catch((caught) => {
        if (active) {
          setError(caught instanceof Error ? caught.message : 'This saved search was not found.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  async function toggleAlerts() {
    if (!info) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const next = !info.alertsEnabled;
      const response = await api<{ ok: boolean; alertsEnabled: boolean }>(
        `/public/saved-searches/${token}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ alertsEnabled: next }),
        },
      );
      setInfo({ ...info, alertsEnabled: response.alertsEnabled });
      setNotice(
        response.alertsEnabled
          ? 'Alerts are back on. We will email you when a new verified listing matches.'
          : 'Alerts are off. You will not receive any more emails for this search.',
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The preference could not be saved.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-cream">
      <header className="border-b border-line/70 bg-white/80 backdrop-blur">
        <div className="container-pf flex h-16 items-center justify-between">
          <Logo />
          <Link
            href="/properties"
            className="flex items-center gap-1.5 text-[0.76rem] font-semibold text-ink-muted hover:text-ink"
          >
            <ArrowLeft size={14} /> Browse homes
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-5 py-10">
        <div className="w-full max-w-[560px]">
          {loading ? (
            <div className="card flex items-center justify-center gap-2 p-10 text-sm text-ink-muted">
              <Spinner /> Loading your saved search…
            </div>
          ) : !info ? (
            <div className="card p-8 text-center">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-red-50 text-red-600">
                <Search size={26} />
              </span>
              <h1 className="mt-4 text-xl font-bold text-ink">Saved search not found</h1>
              <p className="mt-2 text-sm leading-6 text-ink-muted">
                {error ?? 'This link is not valid. Save a new search from the marketplace.'}
              </p>
              <Link href="/properties" className="btn btn-primary mt-5">
                Browse properties
              </Link>
            </div>
          ) : (
            <div className="card overflow-hidden">
              <div className="border-b border-line/70 bg-sand/60 p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="eyebrow">Saved search</p>
                    <h1 className="mt-1.5 text-xl font-bold tracking-tight text-ink">
                      {info.name || 'Your Dubai property search'}
                    </h1>
                  </div>
                  <span
                    className={`badge ${
                      info.alertsEnabled
                        ? 'bg-brand-soft text-brand-dark'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {info.alertsEnabled ? <Bell size={10} /> : <BellOff size={10} />}
                    {info.alertsEnabled ? 'Alerts on' : 'Alerts off'}
                  </span>
                </div>
                <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.7rem] text-ink-muted">
                  <span className="flex items-center gap-1.5">
                    <Mail size={11} /> {info.email}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Clock3 size={11} /> Saved {new Date(info.createdAt).toLocaleDateString('en-AE')}
                  </span>
                </p>
              </div>

              <div className="space-y-5 p-6">
                <div>
                  <p className="flex items-center gap-1.5 text-[0.66rem] font-bold uppercase tracking-[0.14em] text-ink-muted">
                    <MapPin size={11} /> What you are looking for
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {summary(info).map((item) => (
                      <span key={item} className="badge bg-cream text-ink">
                        {item}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-line bg-white px-4 py-3">
                  <div className="flex items-start gap-3">
                    <span
                      className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${
                        info.alertsEnabled
                          ? 'bg-brand-soft text-brand-dark'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {info.alertsEnabled ? <Bell size={16} /> : <BellOff size={16} />}
                    </span>
                    <div>
                      <p className="text-[0.8rem] font-bold text-ink">
                        {info.alertsEnabled ? 'Email alerts are active' : 'Email alerts are paused'}
                      </p>
                      <p className="mt-1 text-[0.68rem] leading-5 text-ink-muted">
                        {info.alertsEnabled
                          ? 'We email you when a new listing matches this search. Every listing is published by an approved agency and recently confirmed.'
                          : 'Turn alerts back on whenever you want new matching listings emailed to you.'}
                      </p>
                    </div>
                  </div>
                </div>

                {notice && (
                  <p className="flex items-start gap-2 rounded-lg border border-brand/25 bg-brand-soft/50 px-3 py-2 text-[0.72rem] leading-5 text-brand-dark">
                    <CheckCircle2 size={13} className="mt-0.5 shrink-0" /> {notice}
                  </p>
                )}
                {error && (
                  <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[0.72rem] text-red-700">
                    {error}
                  </p>
                )}

                <div className="flex flex-col gap-2 sm:flex-row">
                  <Link href={resultsHref(info)} className="btn btn-primary flex-1">
                    <Search size={14} /> View matching homes
                    <ArrowRight size={14} />
                  </Link>
                  <button
                    type="button"
                    onClick={() => void toggleAlerts()}
                    disabled={saving}
                    className={`btn flex-1 ${
                      info.alertsEnabled ? 'btn-secondary' : 'btn-brand'
                    }`}
                  >
                    {saving ? (
                      <Spinner />
                    ) : info.alertsEnabled ? (
                      <BellOff size={14} />
                    ) : (
                      <Bell size={14} />
                    )}
                    {saving
                      ? 'Saving…'
                      : info.alertsEnabled
                        ? 'Turn off alerts'
                        : 'Turn alerts back on'}
                  </button>
                </div>

                <div className="flex items-start gap-2 border-t border-line/70 pt-4">
                  <ShieldCheck size={13} className="mt-0.5 shrink-0 text-brand-dark" />
                  <p className="text-[0.64rem] leading-5 text-ink-muted">
                    We never share your email. Alerts only include live, recently confirmed
                    listings from approved agencies. No prices or availability are generated by AI.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
