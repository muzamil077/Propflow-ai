'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import {
  BedDouble,
  Bot,
  Building2,
  ChevronDown,
  MapPin,
  Search,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import { PROPERTY_TYPES, PROPERTY_TYPE_LABELS, type PropertyType } from '@propflow/shared';
import { useI18n } from '@/components/language';

type Tab = 'properties' | 'projects' | 'agents' | 'ai';

const AREAS = [
  'Dubai Marina',
  'Palm Jumeirah',
  'Downtown Dubai',
  'Jumeirah Lakes Towers',
  'Business Bay',
  'Jumeirah Village Circle',
  'Dubai Hills Estate',
  'Bluewaters Island',
  'Dubai Islands',
  'Motor City',
];

const SALE_BUDGETS = [500_000, 1_000_000, 1_500_000, 2_000_000, 3_000_000, 5_000_000, 10_000_000, 20_000_000];
const RENT_BUDGETS = [50_000, 75_000, 100_000, 150_000, 200_000, 300_000, 500_000];

function budgetLabel(value: number, purpose: 'SALE' | 'RENT') {
  if (value >= 1_000_000) return `AED ${value / 1_000_000}M`;
  return `AED ${value / 1_000}k${purpose === 'RENT' ? '/yr' : ''}`;
}

export function HeroSearch({ initialPurpose = 'SALE' }: { initialPurpose?: 'SALE' | 'RENT' }) {
  const { t } = useI18n();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('properties');
  const [purpose, setPurpose] = useState<'SALE' | 'RENT'>(initialPurpose);
  const [query, setQuery] = useState('');
  const [community, setCommunity] = useState('');
  const [type, setType] = useState('');
  const [beds, setBeds] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  const budgets = purpose === 'RENT' ? RENT_BUDGETS : SALE_BUDGETS;

  function openAi(prompt?: string) {
    window.dispatchEvent(
      new CustomEvent('pf:open-marketplace-chat', { detail: { prompt: prompt?.trim() || undefined } }),
    );
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (tab === 'ai') {
      openAi(query);
      return;
    }

    if (tab === 'projects') {
      const params = new URLSearchParams();
      if (query.trim()) params.set('search', query.trim());
      router.push(`/new-projects${params.size ? `?${params.toString()}` : ''}`);
      return;
    }

    if (tab === 'agents') {
      const params = new URLSearchParams();
      if (query.trim()) params.set('search', query.trim());
      router.push(`/agents${params.size ? `?${params.toString()}` : ''}`);
      return;
    }

    const params = new URLSearchParams({ purpose });
    if (query.trim()) params.set('search', query.trim());
    if (community) params.set('community', community);
    if (type) params.set('type', type);
    if (beds) params.set('bedrooms', beds);
    if (maxPrice) params.set('maxPrice', maxPrice);
    router.push(`/properties?${params.toString()}`);
  }

  const tabs: Array<{ key: Tab; label: string; icon: typeof Building2 }> = [
    { key: 'properties', label: t['hero.tabProperties'], icon: Building2 },
    { key: 'projects', label: t['hero.tabProjects'], icon: Sparkles },
    { key: 'agents', label: t['hero.tabAgents'], icon: Users },
    { key: 'ai', label: t['hero.tabAi'], icon: Bot },
  ];

  return (
    <form
      onSubmit={submit}
      className="w-full overflow-hidden rounded-2xl bg-white text-ink shadow-[0_30px_80px_-24px_rgba(0,0,0,0.65)] ring-1 ring-black/5"
    >
      <div role="tablist" className="flex flex-wrap items-center gap-1 border-b border-line px-2 pt-1.5">
        {tabs.map((item) => {
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.key)}
              className={`relative inline-flex items-center gap-1.5 rounded-t-lg px-3 py-2.5 text-[0.76rem] font-bold transition-colors sm:px-4 ${
                active ? 'text-brand-dark' : 'text-ink-muted hover:bg-cream/70 hover:text-ink'
              }`}
            >
              <item.icon size={14} />
              {item.label}
              {active && <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-brand" />}
            </button>
          );
        })}
        <span className="ms-auto hidden items-center gap-1 pe-2 text-[0.62rem] font-semibold text-ink-muted sm:flex">
          <span className="h-1.5 w-1.5 rounded-full bg-brand" /> Live verified listings
        </span>
      </div>

      {tab === 'properties' && (
        <div className="grid gap-2 p-2.5 sm:grid-cols-2 lg:grid-cols-[auto_1.15fr_1fr_0.72fr_0.9fr_auto]">
          <div className="flex h-[58px] items-center rounded-xl bg-cream/70 p-1">
            {(['SALE', 'RENT'] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => {
                  setPurpose(value);
                  setMaxPrice('');
                }}
                className={`h-full flex-1 rounded-lg px-3 text-[0.74rem] font-bold transition-colors ${
                  purpose === value
                    ? 'bg-ink text-white shadow-sm'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {value === 'SALE' ? t['hero.buy'] : t['hero.rent']}
              </button>
            ))}
          </div>

          <FieldShell icon={MapPin} label={t['hero.location']}>
            <select
              value={community}
              onChange={(event) => setCommunity(event.target.value)}
              className="mt-0.5 w-full appearance-none bg-transparent pe-4 text-[0.78rem] font-semibold text-ink outline-none"
              aria-label={t['hero.location']}
            >
              <option value="">{t['hero.anyLocation']}</option>
              {AREAS.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </select>
          </FieldShell>

          <FieldShell icon={Building2} label={t['hero.type']}>
            <select
              value={type}
              onChange={(event) => setType(event.target.value)}
              className="mt-0.5 w-full appearance-none bg-transparent pe-4 text-[0.78rem] font-semibold text-ink outline-none"
              aria-label={t['hero.type']}
            >
              <option value="">{t['hero.anyType']}</option>
              {PROPERTY_TYPES.map((item) => (
                <option key={item} value={item}>
                  {PROPERTY_TYPE_LABELS[item as PropertyType]}
                </option>
              ))}
            </select>
          </FieldShell>

          <FieldShell icon={BedDouble} label={t['hero.beds']}>
            <select
              value={beds}
              onChange={(event) => setBeds(event.target.value)}
              className="mt-0.5 w-full appearance-none bg-transparent pe-4 text-[0.78rem] font-semibold text-ink outline-none"
              aria-label={t['hero.beds']}
            >
              <option value="">{t['hero.anyBeds']}</option>
              {[0, 1, 2, 3, 4, 5].map((value) => (
                <option key={value} value={value}>
                  {value === 0 ? 'Studio' : `${value}+`}
                </option>
              ))}
            </select>
          </FieldShell>

          <FieldShell icon={Wallet} label={t['hero.budget']}>
            <select
              value={maxPrice}
              onChange={(event) => setMaxPrice(event.target.value)}
              className="mt-0.5 w-full appearance-none bg-transparent pe-4 text-[0.78rem] font-semibold text-ink outline-none"
              aria-label={t['hero.budget']}
            >
              <option value="">{t['hero.anyBudget']}</option>
              {budgets.map((value) => (
                <option key={value} value={value}>
                  {budgetLabel(value, purpose)}
                </option>
              ))}
            </select>
          </FieldShell>

          <button type="submit" className="btn btn-primary h-[58px] !rounded-xl px-5">
            <Search size={16} /> <span className="hidden sm:inline">{t['hero.search']}</span>
            <span className="sm:hidden">{t['hero.search']}</span>
          </button>
        </div>
      )}

      {tab === 'projects' && (
        <div className="flex flex-col gap-2 p-2.5 sm:flex-row">
          <SearchField
            icon={Sparkles}
            value={query}
            onChange={setQuery}
            placeholder={t['hero.projectsPlaceholder']}
          />
          <button type="submit" className="btn btn-primary h-[58px] shrink-0 !rounded-xl px-6">
            <Search size={16} /> {t['hero.searchProjects']}
          </button>
        </div>
      )}

      {tab === 'agents' && (
        <div className="flex flex-col gap-2 p-2.5 sm:flex-row">
          <SearchField
            icon={Users}
            value={query}
            onChange={setQuery}
            placeholder={t['hero.agentsPlaceholder']}
          />
          <button type="submit" className="btn btn-primary h-[58px] shrink-0 !rounded-xl px-6">
            <Search size={16} /> {t['hero.searchAgents']}
          </button>
        </div>
      )}

      {tab === 'ai' && (
        <div className="p-2.5">
          <div className="flex flex-col gap-2 sm:flex-row">
            <SearchField
              icon={Sparkles}
              value={query}
              onChange={setQuery}
              placeholder={t['hero.aiPlaceholder']}
            />
            <button type="submit" className="btn btn-primary h-[58px] shrink-0 !rounded-xl px-6">
              <Bot size={16} /> {t['hero.aiCta']}
            </button>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-1.5 px-1">
            <span className="text-[0.62rem] font-bold uppercase tracking-[0.12em] text-ink-muted">
              {t['hero.popular']}
            </span>
            {[t['hero.prompt1'], t['hero.prompt2'], t['hero.prompt3']].map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => openAi(prompt)}
                className="rounded-full border border-line bg-cream/70 px-2.5 py-1 text-[0.65rem] font-semibold text-ink-soft transition-colors hover:border-brand/40 hover:bg-brand-soft/40 hover:text-brand-dark"
              >
                {prompt}
              </button>
            ))}
          </div>
          <p className="mt-2 px-1 text-[0.62rem] leading-5 text-ink-muted">{t['hero.aiHint']}</p>
        </div>
      )}
    </form>
  );
}

function FieldShell({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof Building2;
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="relative flex h-[58px] cursor-pointer items-center gap-2.5 rounded-xl bg-cream/70 px-3 transition-colors hover:bg-cream">
      <Icon size={16} className="shrink-0 text-brand-dark" />
      <span className="min-w-0 flex-1">
        <span className="block text-[0.55rem] font-bold uppercase tracking-[0.12em] text-ink-muted">
          {label}
        </span>
        {children}
      </span>
      <ChevronDown size={13} className="pointer-events-none shrink-0 text-ink-muted" />
    </label>
  );
}

function SearchField({
  icon: Icon,
  value,
  onChange,
  placeholder,
}: {
  icon: typeof Building2;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <div className="flex h-[58px] flex-1 items-center gap-3 rounded-xl bg-cream/70 px-3.5 transition-colors focus-within:bg-white focus-within:ring-2 focus-within:ring-brand/25">
      <Icon size={17} className="shrink-0 text-brand-dark" />
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="h-full w-full bg-transparent text-[0.84rem] font-medium text-ink outline-none placeholder:text-ink-muted/75"
        aria-label={placeholder}
      />
    </div>
  );
}
