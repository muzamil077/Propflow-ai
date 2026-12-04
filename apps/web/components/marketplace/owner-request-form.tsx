'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Send, ShieldCheck } from 'lucide-react';
import { PROPERTY_TYPES, PROPERTY_TYPE_LABELS, type PropertyType } from '@propflow/shared';
import { useI18n } from '@/components/language';
import { ErrorNote, Spinner } from '@/components/ui';
import { api } from '@/lib/api';
import type { AgencySummary, OwnerRequestResponse } from '@/lib/types';

const COMMUNITIES = [
  'Dubai Marina',
  'JLT',
  'Palm Jumeirah',
  'Downtown Dubai',
  'Business Bay',
  'Dubai Hills Estate',
  'Jumeirah Village Circle',
  'Dubai Sports City',
  'Bluewaters Island',
  'Jumeirah Bay',
  'Al Sufouh',
];

export function OwnerRequestForm() {
  const { t } = useI18n();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    kind: 'SELL' as 'SELL' | 'RENT',
    propertyType: '' as '' | PropertyType,
    community: '',
    bedrooms: '',
    expectedPriceAed: '',
    notes: '',
    agencySlug: '',
    consentContact: false,
  });
  const [agencies, setAgencies] = useState<AgencySummary[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<OwnerRequestResponse | null>(null);

  useEffect(() => {
    let active = true;
    api<AgencySummary[]>('/public/agencies')
      .then((response) => {
        if (active) setAgencies(response);
      })
      .catch(() => {
        // Routing still works without the optional agency picker.
      });
    return () => {
      active = false;
    };
  }, []);

  if (result) {
    return (
      <div className="card p-6 text-center sm:p-8">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand-soft text-brand-dark">
          <CheckCircle2 size={28} />
        </span>
        <h2 className="mt-4 text-xl font-bold text-ink">{t['ownerPage.success']}</h2>
        <p className="mt-2 text-sm leading-6 text-ink-muted">{result.message}</p>
        <div className="mx-auto mt-5 max-w-sm rounded-xl border border-line bg-cream px-4 py-3 text-left">
          <p className="flex items-center justify-between gap-3 text-[0.72rem]">
            <span className="text-ink-muted">{t['ownerPage.reference']}</span>
            <span className="font-bold text-ink">{result.reference}</span>
          </p>
          <p className="mt-2 flex items-center justify-between gap-3 text-[0.72rem]">
            <span className="text-ink-muted">{t['ownerPage.routedTo']}</span>
            <span className="font-semibold text-ink">{result.agency.name}</span>
          </p>
          {result.assignedTo && (
            <p className="mt-2 flex items-center justify-between gap-3 text-[0.72rem]">
              <span className="text-ink-muted">Agent</span>
              <span className="font-semibold text-ink">{result.assignedTo.name}</span>
            </p>
          )}
        </div>
        <p className="mx-auto mt-4 max-w-sm text-[0.68rem] leading-5 text-ink-muted">
          {t['ownerPage.notPublished']}
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={() => {
              setResult(null);
              setForm({
                name: '',
                email: '',
                phone: '',
                kind: 'SELL',
                propertyType: '',
                community: '',
                bedrooms: '',
                expectedPriceAed: '',
                notes: '',
                agencySlug: '',
                consentContact: false,
              });
            }}
            className="btn btn-secondary btn-sm"
          >
            {t['ownerPage.another']}
          </button>
          <Link href="/properties" className="btn btn-primary btn-sm">
            Browse homes
          </Link>
        </div>
      </div>
    );
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const response = await fetch('/api/public/owner-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim() || undefined,
          kind: form.kind,
          propertyType: form.propertyType || undefined,
          community: form.community.trim(),
          bedrooms: form.bedrooms === '' ? undefined : Number(form.bedrooms),
          expectedPriceAed: form.expectedPriceAed
            ? Number(form.expectedPriceAed)
            : undefined,
          notes: form.notes.trim() || undefined,
          agencySlug: form.agencySlug || undefined,
          consentContact: form.consentContact,
        }),
      });
      const data = (await response.json()) as OwnerRequestResponse & { message?: string | string[] };
      if (!response.ok) {
        const message = Array.isArray(data.message) ? data.message.join(', ') : data.message;
        throw new Error(message ?? 'The request could not be sent.');
      }
      setResult(data);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The request could not be sent.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="card p-5 sm:p-7">
      <div>
        <h2 className="text-lg font-bold text-ink">{t['ownerPage.formTitle']}</h2>
        <p className="mt-1 text-[0.72rem] leading-5 text-ink-muted">{t['ownerPage.formBody']}</p>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="owner-name">
            {t['ownerPage.name']} *
          </label>
          <input
            id="owner-name"
            required
            minLength={2}
            maxLength={80}
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
            className="input"
            autoComplete="name"
          />
        </div>
        <div>
          <label className="label" htmlFor="owner-email">
            {t['ownerPage.email']} *
          </label>
          <input
            id="owner-email"
            type="email"
            required
            value={form.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })}
            className="input"
            autoComplete="email"
          />
        </div>
        <div>
          <label className="label" htmlFor="owner-phone">
            {t['ownerPage.phone']} <span className="font-normal">({t['ownerPage.optional']})</span>
          </label>
          <input
            id="owner-phone"
            value={form.phone}
            onChange={(event) => setForm({ ...form, phone: event.target.value })}
            className="input"
            autoComplete="tel"
            placeholder="+971 50 000 0000"
          />
        </div>
        <div>
          <label className="label">{t['ownerPage.kind']}</label>
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-sand/70 p-1">
            {(['SELL', 'RENT'] as const).map((kind) => (
              <button
                key={kind}
                type="button"
                onClick={() => setForm({ ...form, kind })}
                className={`rounded-md px-2 py-2 text-[0.7rem] font-bold transition-colors ${
                  form.kind === kind ? 'bg-ink text-white shadow-sm' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {kind === 'SELL' ? t['ownerPage.sell'] : t['ownerPage.rentOut']}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="owner-type">
            {t['ownerPage.type']}
          </label>
          <select
            id="owner-type"
            value={form.propertyType}
            onChange={(event) =>
              setForm({ ...form, propertyType: event.target.value as '' | PropertyType })
            }
            className="select"
          >
            <option value="">{t['ownerPage.select']}</option>
            {PROPERTY_TYPES.map((type) => (
              <option key={type} value={type}>
                {PROPERTY_TYPE_LABELS[type]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="owner-community">
            {t['ownerPage.community']} *
          </label>
          <input
            id="owner-community"
            required
            minLength={2}
            maxLength={120}
            list="owner-communities"
            value={form.community}
            onChange={(event) => setForm({ ...form, community: event.target.value })}
            className="input"
            placeholder="Dubai Marina"
          />
          <datalist id="owner-communities">
            {COMMUNITIES.map((community) => (
              <option key={community} value={community} />
            ))}
          </datalist>
        </div>
        <div>
          <label className="label" htmlFor="owner-beds">
            {t['ownerPage.beds']}
          </label>
          <select
            id="owner-beds"
            value={form.bedrooms}
            onChange={(event) => setForm({ ...form, bedrooms: event.target.value })}
            className="select"
          >
            <option value="">{t['ownerPage.select']}</option>
            <option value="0">Studio</option>
            {[1, 2, 3, 4, 5].map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="owner-price">
            {t['ownerPage.price']}{' '}
            <span className="font-normal">({t['ownerPage.optional']})</span>
          </label>
          <input
            id="owner-price"
            type="number"
            min={0}
            inputMode="numeric"
            value={form.expectedPriceAed}
            onChange={(event) => setForm({ ...form, expectedPriceAed: event.target.value })}
            className="input"
            placeholder="2500000"
          />
        </div>
      </div>

      <div className="mt-3">
        <label className="label" htmlFor="owner-agency">
          {t['ownerPage.agency']}{' '}
          <span className="font-normal">({t['ownerPage.optional']})</span>
        </label>
        <select
          id="owner-agency"
          value={form.agencySlug}
          onChange={(event) => setForm({ ...form, agencySlug: event.target.value })}
          className="select"
        >
          <option value="">{t['ownerPage.agencyAuto']}</option>
          {agencies.map((agency) => (
            <option key={agency.slug} value={agency.slug}>
              {agency.name}
              {agency.city ? ` · ${agency.city}` : ''}
            </option>
          ))}
        </select>
        <p className="mt-1.5 text-[0.62rem] leading-5 text-ink-muted">
          {t['ownerPage.agencyHint']}
        </p>
      </div>

      <div className="mt-3">
        <label className="label" htmlFor="owner-notes">
          {t['ownerPage.notes']} <span className="font-normal">({t['ownerPage.optional']})</span>
        </label>
        <textarea
          id="owner-notes"
          rows={4}
          maxLength={2000}
          value={form.notes}
          onChange={(event) => setForm({ ...form, notes: event.target.value })}
          className="input resize-y"
          placeholder="Condition, tenancy, view, service charges, when you want to move…"
        />
      </div>

      <label className="mt-4 flex cursor-pointer items-start gap-2.5 rounded-xl border border-line bg-cream/70 px-3 py-3">
        <input
          type="checkbox"
          required
          checked={form.consentContact}
          onChange={(event) => setForm({ ...form, consentContact: event.target.checked })}
          className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-[#0E9F6E]"
        />
        <span className="text-[0.7rem] leading-5 text-ink-soft">{t['ownerPage.consent']}</span>
      </label>

      {error && (
        <div className="mt-3">
          <ErrorNote message={error} />
        </div>
      )}

      <button type="submit" disabled={busy || !form.consentContact} className="btn btn-primary mt-4 w-full">
        {busy ? <Spinner className="text-white" /> : <Send size={14} />}
        {t['ownerPage.submit']}
      </button>

      <p className="mt-3 flex items-start gap-1.5 text-[0.62rem] leading-5 text-ink-muted">
        <ShieldCheck size={12} className="mt-0.5 shrink-0 text-brand-dark" />
        {t['ownerPage.privacy']}
      </p>
    </form>
  );
}
