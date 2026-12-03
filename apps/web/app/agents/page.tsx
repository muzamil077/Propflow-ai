import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  Clock,
  Languages,
  MapPin,
  Sparkles,
  UserRound,
} from 'lucide-react';
import { PublicHeader } from '@/components/public-header';
import { PublicFooter } from '@/components/public-footer';
import { AgentFilters } from '@/components/marketplace/agent-filters';
import { MarketplaceAiBubble } from '@/components/marketplace/marketplace-ai-bubble';
import { serverApiSafe } from '@/lib/api';
import { initials } from '@/lib/format';
import { getDictionary } from '@/lib/i18n';
import { getLang } from '@/lib/lang-server';
import type { PublicAgent } from '@/lib/types';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Dubai estate agents',
  description:
    'Browse verified Dubai property agents by language and area. See live listings, response times and contact an approved agency.',
};

const LANGUAGES = [
  'English',
  'Arabic',
  'Urdu',
  'Hindi',
  'Bengali',
  'French',
  'Russian',
  'Chinese',
];

const AREAS = [
  'Dubai Marina',
  'Jumeirah Lakes Towers',
  'Palm Jumeirah',
  'Bluewaters Island',
  'Downtown Dubai',
  'Jumeirah Bay',
  'Al Sufouh',
  'Jumeirah Village Circle',
  'Dubai Sports City',
];

type SearchParams = Record<string, string | string[] | undefined>;

function one(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AgentsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const [raw, lang] = await Promise.all([searchParams, getLang()]);
  const t = getDictionary(lang);
  const search = one(raw.search) ?? '';
  const language = one(raw.language) ?? '';
  const area = one(raw.area) ?? '';

  const query = new URLSearchParams();
  if (search) query.set('search', search);
  if (language) query.set('language', language);
  if (area) query.set('area', area);
  const agents =
    (await serverApiSafe<PublicAgent[]>(
      `/public/agents${query.size ? `?${query.toString()}` : ''}`,
    )) ?? [];
  const filtered = Boolean(search || language || area);

  return (
    <div className="min-h-screen bg-cream">
      <PublicHeader />

      <section className="relative overflow-hidden bg-ink py-12 text-white sm:py-16">
        <div className="absolute inset-0 bg-grain opacity-30" />
        <div className="absolute -end-32 top-0 h-80 w-80 rounded-full bg-brand/20 blur-3xl" />
        <div className="container-pf relative">
          <p className="eyebrow !text-emerald-300">
            <Sparkles size={12} /> {t['agentsPage.verified']}
          </p>
          <h1 className="display mt-3 max-w-2xl text-3xl leading-tight text-white sm:text-4xl lg:text-5xl">
            {t['agentsPage.title']}
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-white/60">
            {t['agentsPage.subtitle']}
          </p>
        </div>
      </section>

      <main className="container-pf grid gap-5 py-8 lg:grid-cols-[300px_1fr]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <AgentFilters
            languages={LANGUAGES}
            areas={AREAS}
            initial={{ search, language, area }}
          />
          <div className="mt-3 rounded-xl border border-line bg-white px-4 py-3 text-[0.68rem] leading-5 text-ink-muted">
            Every agent belongs to an approved agency. Leads are never shared between agencies.
          </div>
        </aside>

        <div className="min-w-0">
          <div className="flex flex-col gap-2 rounded-xl border border-line bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-bold text-ink">
                {agents.length} {agents.length === 1 ? 'agent' : 'agents'}
              </p>
              <p className="text-[0.68rem] text-ink-muted">
                {filtered
                  ? 'Filtered by your selection'
                  : 'Verified specialists from approved Dubai agencies'}
              </p>
            </div>
            {filtered && (
              <Link href="/agents" className="text-[0.68rem] font-bold text-brand-dark hover:underline">
                {t['agentsPage.clear']}
              </Link>
            )}
          </div>

          {agents.length === 0 ? (
            <div className="card mt-4 flex flex-col items-center justify-center px-6 py-20 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-sand text-ink-muted">
                <UserRound size={22} />
              </span>
              <p className="mt-4 text-base font-bold text-ink">{t['agentsPage.noResults']}</p>
              <p className="mt-1 max-w-sm text-xs leading-5 text-ink-muted">
                {t['agentsPage.noResultsBody']}
              </p>
              <Link href="/agents" className="btn btn-primary btn-sm mt-5">
                {t['agentsPage.clear']}
              </Link>
            </div>
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {agents.map((agent) => (
                <article key={agent.id} className="card card-lift flex flex-col p-4">
                  <div className="flex items-start gap-3">
                    <span
                      className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-2xl text-sm font-extrabold text-white"
                      style={{ backgroundColor: agent.agency.brandColor || '#0E9F6E' }}
                    >
                      {agent.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={agent.avatarUrl}
                          alt={agent.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        initials(agent.name)
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1.5 text-[0.9rem] font-bold leading-tight text-ink">
                        <span className="truncate">{agent.name}</span>
                        {agent.verified && <BadgeCheck size={14} className="shrink-0 text-brand" />}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-[0.68rem] leading-5 text-ink-muted">
                        {agent.title ?? 'Property consultant'}
                      </p>
                      <p className="mt-1 flex items-center gap-1 truncate text-[0.62rem] text-ink-muted">
                        <Building2 size={10} className="shrink-0" /> {agent.agency.name}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1">
                    {agent.specialties.slice(0, 2).map((specialty) => (
                      <span key={specialty} className="badge bg-sand text-ink-muted">
                        {specialty}
                      </span>
                    ))}
                    {agent.languages.slice(0, 2).map((item) => (
                      <span
                        key={item}
                        className="badge border border-line bg-white text-ink-muted"
                      >
                        {item}
                      </span>
                    ))}
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 border-y border-line/70 py-2.5 text-[0.62rem] text-ink-muted">
                    <span className="inline-flex items-center gap-1">
                      <Clock size={10} className="text-brand" />
                      {agent.avgResponseMinutes ?? '—'} min
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin size={10} className="text-brand" />
                      <span className="truncate">
                        {agent.agency.areasServed?.[0] ?? agent.agency.city ?? 'Dubai'}
                      </span>
                    </span>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[0.62rem] text-ink-muted">
                      <Languages size={11} /> {agent.languages.join(', ') || 'English'}
                    </span>
                    <Link
                      href={`/agents/${agent.id}`}
                      className="inline-flex items-center gap-1 text-[0.68rem] font-bold text-brand-dark hover:underline"
                    >
                      {t['agentsPage.view']} <ArrowRight size={12} className="rtl:rotate-180" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </main>

      <PublicFooter />
      <MarketplaceAiBubble />
    </div>
  );
}
