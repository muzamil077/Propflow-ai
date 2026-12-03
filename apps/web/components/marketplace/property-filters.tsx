'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { SlidersHorizontal, X } from 'lucide-react';
import { PROPERTY_TYPES, PROPERTY_TYPE_LABELS, type PropertyType } from '@propflow/shared';
import { useI18n } from '@/components/language';

export interface SearchFilterState {
  purpose: string;
  search: string;
  community: string;
  type: string;
  minPrice: string;
  maxPrice: string;
  bedrooms: string;
  bathrooms: string;
  minSize: string;
  furnished: string;
  verified: string;
  sort: string;
  view: string;
}

export function PropertyFilters({
  communities,
  initial,
}: {
  communities: Array<{ name: string; count: number }>;
  initial: SearchFilterState;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<SearchFilterState>(initial);

  function apply() {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(form)) {
      if (value) params.set(key, value);
    }
    router.push(`/properties?${params.toString()}`);
    setOpen(false);
  }

  function clear() {
    setForm({
      purpose: '',
      search: '',
      community: '',
      type: '',
      minPrice: '',
      maxPrice: '',
      bedrooms: '',
      bathrooms: '',
      minSize: '',
      furnished: '',
      verified: '',
      sort: 'featured',
      view: 'list',
    });
    router.push('/properties');
    setOpen(false);
  }

  return (
    <div className="lg:sticky lg:top-24">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="btn btn-secondary mb-3 w-full lg:hidden"
      >
        <SlidersHorizontal size={15} /> {t['search.filters']}
        <span className="ms-auto rounded-full bg-brand px-2 py-0.5 text-[0.6rem] font-bold text-white">
          {countActive(form)}
        </span>
      </button>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          apply();
        }}
        className={`card p-4 ${open ? 'block' : 'hidden'} lg:block`}
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-ink">{t['search.filters']}</h2>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="grid h-7 w-7 place-items-center rounded-full text-ink-muted hover:bg-cream lg:hidden"
            aria-label={t['common.close']}
          >
            <X size={15} />
          </button>
        </div>

        <div className="mt-4 space-y-3.5">
          <Field label={t['search.purpose']}>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-sand/70 p-1">
              {[
                { value: '', label: t['search.any'] },
                { value: 'SALE', label: t['hero.buy'] },
                { value: 'RENT', label: t['hero.rent'] },
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setForm({ ...form, purpose: option.value })}
                  className={`rounded-md px-2 py-1.5 text-[0.68rem] font-bold transition-colors ${
                    form.purpose === option.value
                      ? 'bg-ink text-white shadow-sm'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </Field>

          <Field label={t['search.location']}>
            <select
              value={form.community}
              onChange={(event) => setForm({ ...form, community: event.target.value })}
              className="select"
            >
              <option value="">{t['search.anyLocation']}</option>
              {communities.map((community) => (
                <option key={community.name} value={community.name}>
                  {community.name} ({community.count})
                </option>
              ))}
            </select>
          </Field>

          <Field label={t['search.type']}>
            <select
              value={form.type}
              onChange={(event) => setForm({ ...form, type: event.target.value })}
              className="select"
            >
              <option value="">{t['search.anyType']}</option>
              {PROPERTY_TYPES.map((type) => (
                <option key={type} value={type}>
                  {PROPERTY_TYPE_LABELS[type as PropertyType]}
                </option>
              ))}
            </select>
          </Field>

          <Field label={t['search.price']}>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={0}
                inputMode="numeric"
                value={form.minPrice}
                onChange={(event) => setForm({ ...form, minPrice: event.target.value })}
                placeholder={t['search.min']}
                className="input"
              />
              <input
                type="number"
                min={0}
                inputMode="numeric"
                value={form.maxPrice}
                onChange={(event) => setForm({ ...form, maxPrice: event.target.value })}
                placeholder={t['search.max']}
                className="input"
              />
            </div>
          </Field>

          <div className="grid grid-cols-2 gap-2">
            <Field label={t['search.beds']}>
              <select
                value={form.bedrooms}
                onChange={(event) => setForm({ ...form, bedrooms: event.target.value })}
                className="select"
              >
                <option value="">{t['search.any']}</option>
                {[0, 1, 2, 3, 4, 5].map((value) => (
                  <option key={value} value={value}>
                    {value === 0 ? 'Studio' : `${value}+`}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t['search.baths']}>
              <select
                value={form.bathrooms}
                onChange={(event) => setForm({ ...form, bathrooms: event.target.value })}
                className="select"
              >
                <option value="">{t['search.any']}</option>
                {[1, 2, 3, 4, 5].map((value) => (
                  <option key={value} value={value}>
                    {value}+
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <Field label={t['search.size']}>
            <input
              type="number"
              min={0}
              inputMode="numeric"
              value={form.minSize}
              onChange={(event) => setForm({ ...form, minSize: event.target.value })}
              placeholder="e.g. 900"
              className="input"
            />
          </Field>

          <Field label={t['search.keyword']}>
            <input
              value={form.search}
              onChange={(event) => setForm({ ...form, search: event.target.value })}
              placeholder={t['search.keywordPlaceholder']}
              className="input"
            />
          </Field>

          <div className="space-y-2">
            <label className="flex cursor-pointer items-center gap-2 text-[0.72rem] font-medium text-ink-soft">
              <input
                type="checkbox"
                checked={form.furnished === 'true'}
                onChange={(event) =>
                  setForm({ ...form, furnished: event.target.checked ? 'true' : '' })
                }
                className="h-3.5 w-3.5 accent-[#0E9F6E]"
              />
              {t['search.furnished']}
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-[0.72rem] font-medium text-ink-soft">
              <input
                type="checkbox"
                checked={form.verified === 'true'}
                onChange={(event) =>
                  setForm({ ...form, verified: event.target.checked ? 'true' : '' })
                }
                className="h-3.5 w-3.5 accent-[#0E9F6E]"
              />
              {t['search.verified']}
            </label>
          </div>
        </div>

        <div className="mt-4 flex gap-2">
          <button type="submit" className="btn btn-primary btn-sm flex-1">
            {t['search.apply']}
          </button>
          <button type="button" onClick={clear} className="btn btn-ghost btn-sm">
            {t['search.clear']}
          </button>
        </div>
      </form>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
    </div>
  );
}

function countActive(form: SearchFilterState) {
  return [
    form.purpose,
    form.search,
    form.community,
    form.type,
    form.minPrice,
    form.maxPrice,
    form.bedrooms,
    form.bathrooms,
    form.minSize,
    form.furnished,
    form.verified,
  ].filter(Boolean).length;
}
