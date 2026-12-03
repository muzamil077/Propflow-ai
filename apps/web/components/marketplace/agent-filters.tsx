'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useI18n } from '@/components/language';

export interface AgentFilterState {
  search: string;
  language: string;
  area: string;
}

export function AgentFilters({
  languages,
  areas,
  initial,
}: {
  languages: string[];
  areas: string[];
  initial: AgentFilterState;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const [form, setForm] = useState<AgentFilterState>(initial);

  function apply(next: AgentFilterState) {
    const params = new URLSearchParams();
    if (next.search.trim()) params.set('search', next.search.trim());
    if (next.language) params.set('language', next.language);
    if (next.area) params.set('area', next.area);
    router.push(`/agents${params.size ? `?${params.toString()}` : ''}`);
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        apply(form);
      }}
      className="card p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-ink">{t['search.filters']}</h2>
        <span className="grid h-7 w-7 place-items-center rounded-full bg-sand text-ink-muted">
          <SlidersHorizontal size={13} />
        </span>
      </div>

      <div className="mt-4 space-y-3">
        <div>
          <label className="label" htmlFor="agent-search">
            {t['agentsPage.search']}
          </label>
          <div className="relative">
            <Search
              size={14}
              className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-muted"
            />
            <input
              id="agent-search"
              value={form.search}
              onChange={(event) => setForm({ ...form, search: event.target.value })}
              placeholder={t['agentsPage.search']}
              className="input !ps-9"
            />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="agent-language">
            {t['agents.languages']}
          </label>
          <select
            id="agent-language"
            value={form.language}
            onChange={(event) => setForm({ ...form, language: event.target.value })}
            className="select"
          >
            <option value="">{t['agentsPage.allLanguages']}</option>
            {languages.map((language) => (
              <option key={language} value={language}>
                {language}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="label" htmlFor="agent-area">
            {t['agents.areas']}
          </label>
          <select
            id="agent-area"
            value={form.area}
            onChange={(event) => setForm({ ...form, area: event.target.value })}
            className="select"
          >
            <option value="">{t['agentsPage.allAreas']}</option>
            {areas.map((area) => (
              <option key={area} value={area}>
                {area}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-4 flex gap-2">
        <button type="submit" className="btn btn-primary btn-sm flex-1">
          {t['search.apply']}
        </button>
        <button
          type="button"
          onClick={() => {
            const cleared = { search: '', language: '', area: '' };
            setForm(cleared);
            router.push('/agents');
          }}
          className="btn btn-ghost btn-sm"
        >
          <X size={13} /> {t['search.clear']}
        </button>
      </div>
    </form>
  );
}
