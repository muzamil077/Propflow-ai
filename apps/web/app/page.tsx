import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Building2,
  CalendarCheck,
  Check,
  Clock,
  MapPin,
  MessageCircle,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
} from 'lucide-react';
import { PublicHeader } from '@/components/public-header';
import { PublicFooter } from '@/components/public-footer';
import { PropertyCard } from '@/components/property-card';
import { HeroSearch } from '@/components/marketplace/hero-search';
import {
  MarketplaceAiBubble,
  OpenMarketplaceChatButton,
} from '@/components/marketplace/marketplace-ai-bubble';
import { serverApiSafe } from '@/lib/api';
import { formatAed } from '@/lib/format';
import { getDictionary } from '@/lib/i18n';
import { getLang } from '@/lib/lang-server';
import { GUIDES } from '@/lib/guides';
import type { MarketplaceResponse, Property } from '@/lib/types';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Dubai property marketplace',
  description:
    'Search verified Dubai homes for sale and rent, compare areas, ask an AI that only quotes real listings, and book a viewing with an approved agency.',
};

const AREA_IMAGES: Record<string, string> = {
  'Dubai Marina': '/images/areas/dubai-marina.jpg',
  'Palm Jumeirah': '/images/areas/palm-jumeirah.jpg',
  JLT: '/images/areas/jlt.jpg',
  'Jumeirah Lakes Towers': '/images/areas/jlt.jpg',
  'Downtown Dubai': '/images/areas/downtown-dubai.jpg',
  'Jumeirah Village Circle': '/images/properties/townhouse-garden.jpg',
  'Business Bay': '/images/areas/business-bay.jpg',
  'Dubai Hills Estate': '/images/areas/dubai-hills.jpg',
  'Dubai Islands': '/images/areas/dubai-islands.jpg',
  'Motor City': '/images/areas/motor-city.jpg',
  'Bluewaters Island': '/images/areas/dubai-marina.jpg',
};

const HERO_AREAS = [
  { label: 'Dubai Marina', href: '/properties?purpose=SALE&community=Dubai%20Marina' },
  { label: 'Palm Jumeirah', href: '/properties?purpose=SALE&community=Palm%20Jumeirah' },
  { label: 'Downtown Dubai', href: '/properties?purpose=SALE&community=Downtown%20Dubai' },
  { label: 'JVC', href: '/properties?purpose=SALE&community=Jumeirah%20Village%20Circle' },
  { label: 'Business Bay', href: '/properties?purpose=SALE&community=Business%20Bay' },
  { label: 'New projects', href: '/new-projects' },
];

const FALLBACK_AREAS = [
  { name: 'Dubai Marina', count: 4 },
  { name: 'Palm Jumeirah', count: 3 },
  { name: 'JLT', count: 2 },
  { name: 'Downtown Dubai', count: 2 },
  { name: 'Dubai Hills Estate', count: 1 },
  { name: 'Business Bay', count: 1 },
];

export default async function MarketplaceHomePage() {
  const [lang, marketplace] = await Promise.all([
    getLang(),
    serverApiSafe<MarketplaceResponse>('/public/marketplace'),
  ]);
  const t = getDictionary(lang);

  const featuredSale = marketplace?.featuredSale ?? [];
  const featuredRent = marketplace?.featuredRent ?? [];
  const projects = marketplace?.projects ?? [];
  const agents = marketplace?.agents ?? [];
  const areas = marketplace?.popularAreas?.length ? marketplace.popularAreas : FALLBACK_AREAS;
  const stats = marketplace?.stats;

  return (
    <div className="min-h-screen bg-cream">
      <PublicHeader />

      <section className="relative isolate overflow-hidden bg-ink text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/hero/dubai-skyline.jpg"
          alt="Dubai skyline at sunset"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-ink/85 via-ink/55 to-ink/95" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_18%,rgba(14,159,110,0.2),transparent_55%)]" />

        <div className="container-pf relative py-16 text-center sm:py-20 lg:py-24">
          <p className="eyebrow !text-emerald-300">
            <BadgeCheck size={12} /> {t['hero.eyebrow']}
          </p>
          <h1 className="display mx-auto mt-4 max-w-3xl text-4xl leading-[1.05] text-white sm:text-5xl lg:text-[3.5rem]">
            {t['hero.title']}
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-white/70">
            {t['hero.subtitle']}
          </p>

          <div className="mx-auto mt-8 max-w-5xl text-start">
            <HeroSearch />
          </div>

          <div className="mx-auto mt-4 flex max-w-5xl flex-wrap items-center justify-center gap-2">
            <span className="text-[0.62rem] font-bold uppercase tracking-[0.14em] text-white/45">
              {t['hero.popular']}
            </span>
            {HERO_AREAS.map((area) => (
              <Link
                key={area.label}
                href={area.href}
                className="rounded-full border border-white/20 bg-white/5 px-3 py-1 text-[0.68rem] font-semibold text-white/80 backdrop-blur transition-colors hover:border-white/45 hover:bg-white/10 hover:text-white"
              >
                {area.label}
              </Link>
            ))}
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[0.7rem] text-white/65">
            {[t['hero.trust1'], t['hero.trust2'], t['hero.trust3']].map((item) => (
              <span key={item} className="inline-flex items-center gap-1.5">
                <Check size={12} className="text-emerald-300" /> {item}
              </span>
            ))}
          </div>

          <div className="mx-auto mt-8 flex max-w-xl flex-wrap justify-center gap-x-10 gap-y-4 border-t border-white/15 pt-6">
            {[
              { value: stats?.liveListings, label: t['stats.listings'] },
              { value: stats?.verifiedAgents, label: t['stats.agents'] },
              { value: stats?.approvedAgencies, label: t['stats.agencies'] },
            ].map((stat) => (
              <div key={stat.label} className="text-center">
                <p className="text-2xl font-extrabold leading-none text-white">
                  {stat.value ?? '—'}
                </p>
                <p className="mt-1.5 text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-white/45">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-b border-line bg-white">
        <div className="container-pf flex flex-col gap-4 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand text-white shadow-[0_8px_20px_rgba(14,159,110,0.25)]">
              <Sparkles size={17} />
            </span>
            <div>
              <p className="text-[0.82rem] font-bold text-ink">Not sure where to start?</p>
              <p className="text-[0.68rem] leading-5 text-ink-muted">
                Tell the AI what you need — it only quotes confirmed listings.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {[t['hero.prompt1'], t['hero.prompt2'], t['hero.prompt3']].map((prompt) => (
              <OpenMarketplaceChatButton
                key={prompt}
                prompt={prompt}
                className="rounded-full border border-line bg-cream/70 px-2.5 py-1 text-[0.66rem] font-semibold text-ink-soft transition-colors hover:border-brand/40 hover:bg-brand-soft/40 hover:text-brand-dark"
              >
                {prompt}
              </OpenMarketplaceChatButton>
            ))}
            <OpenMarketplaceChatButton className="btn btn-primary btn-sm">
              Ask anything <ArrowRight size={13} className="rtl:rotate-180" />
            </OpenMarketplaceChatButton>
          </div>
        </div>
      </section>

      <section className="border-b border-line bg-white">
        <div className="container-pf grid gap-3 py-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Search,
              title: t['quick.search'],
              body: t['quick.searchBody'],
              href: '/properties?purpose=SALE',
            },
            {
              icon: MessageCircle,
              title: t['quick.ai'],
              body: t['quick.aiBody'],
              action: true,
            },
            {
              icon: Users,
              title: t['quick.agents'],
              body: t['quick.agentsBody'],
              href: '/agents',
            },
            {
              icon: Building2,
              title: t['quick.list'],
              body: t['quick.listBody'],
              href: '/list-your-property',
            },
          ].map((item) =>
            item.action ? (
              <OpenMarketplaceChatButton
                key={item.title}
                className="group flex items-start gap-3 rounded-xl border border-line bg-cream/50 p-3.5 text-start transition-colors hover:border-brand/35 hover:bg-brand-soft/25"
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-ink text-white">
                  <item.icon size={16} />
                </span>
                <span className="min-w-0">
                  <span className="flex items-center gap-1 text-[0.8rem] font-bold text-ink">
                    {item.title} <ArrowUpRight size={12} className="text-brand-dark" />
                  </span>
                  <span className="mt-0.5 block text-[0.68rem] leading-5 text-ink-muted">
                    {item.body}
                  </span>
                </span>
              </OpenMarketplaceChatButton>
            ) : (
              <Link
                key={item.title}
                href={item.href ?? '/properties'}
                className="group flex items-start gap-3 rounded-xl border border-line bg-cream/50 p-3.5 transition-colors hover:border-brand/35 hover:bg-brand-soft/25"
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-sand text-ink">
                  <item.icon size={16} />
                </span>
                <span className="min-w-0">
                  <span className="flex items-center gap-1 text-[0.8rem] font-bold text-ink">
                    {item.title} <ArrowUpRight size={12} className="text-brand-dark" />
                  </span>
                  <span className="mt-0.5 block text-[0.68rem] leading-5 text-ink-muted">
                    {item.body}
                  </span>
                </span>
              </Link>
            ),
          )}
        </div>
      </section>

      <section className="container-pf py-14">
        <SectionHeading title={t['areas.title']} subtitle={t['areas.subtitle']} href="/properties" />
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {areas.slice(0, 6).map((area) => (
            <Link
              key={area.name}
              href={`/properties?community=${encodeURIComponent(area.name)}`}
              className="group relative h-40 overflow-hidden rounded-2xl border border-line bg-ink shadow-soft"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={AREA_IMAGES[area.name] ?? '/images/areas/dubai-marina.jpg'}
                alt={area.name}
                className="h-full w-full object-cover opacity-80 transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/20 to-transparent" />
              <div className="absolute inset-x-4 bottom-3.5 flex items-end justify-between gap-2 text-white">
                <div>
                  <p className="flex items-center gap-1.5 text-sm font-bold">
                    <MapPin size={13} className="text-emerald-300" /> {area.name}
                  </p>
                  <p className="mt-0.5 text-[0.65rem] text-white/60">
                    {area.count} {t['areas.homes']}
                  </p>
                </div>
                <span className="grid h-7 w-7 place-items-center rounded-full bg-white/15 text-white transition-colors group-hover:bg-brand">
                  <ArrowRight size={13} className="rtl:rotate-180" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {featuredSale.length > 0 && (
        <section className="bg-white py-14">
          <div className="container-pf">
            <SectionHeading
              title={t['featured.sale']}
              subtitle="Verified homes from approved Dubai agencies"
              href="/properties?purpose=SALE"
            />
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {featuredSale.slice(0, 4).map((property) => (
                <PropertyCard key={property.id} property={property} />
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="container-pf py-14">
        <div className="relative overflow-hidden rounded-3xl bg-ink p-6 text-white sm:p-9">
          <div className="absolute -end-20 -top-20 h-72 w-72 rounded-full bg-brand/20 blur-3xl" />
          <div className="relative grid gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-center">
            <div>
              <p className="eyebrow !text-emerald-300">
                <Sparkles size={12} /> Grounded in real listings
              </p>
              <h2 className="display mt-3 max-w-lg text-2xl leading-tight text-white sm:text-3xl">
                An AI that knows the building — and admits when it does not.
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-6 text-white/60">
                Ask about service charges, viewings or a specific home. The assistant only quotes
                prices from confirmed listings and hands you to a human agent before anything is
                agreed.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {[
                  'No invented prices',
                  'Availability confirmed every 30 days',
                  'Takeover by a real agent',
                ].map((item) => (
                  <span
                    key={item}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-2.5 py-1 text-[0.65rem] text-white/70"
                  >
                    <ShieldCheck size={11} className="text-emerald-300" /> {item}
                  </span>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap gap-2 lg:justify-end">
              <OpenMarketplaceChatButton className="btn btn-brand">
                <MessageCircle size={15} /> {t['quick.ai']}
              </OpenMarketplaceChatButton>
              <Link href="/guides" className="btn btn-ghost !border-white/20 !text-white">
                {t['guides.title']} <ArrowRight size={14} className="rtl:rotate-180" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {featuredRent.length > 0 && (
        <section className="bg-white py-14">
          <div className="container-pf">
            <SectionHeading
              title={t['featured.rent']}
              subtitle="Furnished and unfurnished homes ready to move into"
              href="/properties?purpose=RENT"
            />
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {featuredRent.slice(0, 4).map((property) => (
                <PropertyCard key={property.id} property={property} />
              ))}
            </div>
          </div>
        </section>
      )}

      {projects.length > 0 && (
        <section className="container-pf py-14">
          <SectionHeading
            title={t['projects.title']}
            subtitle={t['projects.subtitle']}
            href="/new-projects"
          />
          <div className="mt-6 grid gap-4 lg:grid-cols-3">
            {projects.slice(0, 3).map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        </section>
      )}

      {agents.length > 0 && (
        <section className="bg-white py-14">
          <div className="container-pf">
            <SectionHeading
              title={t['agents.title']}
              subtitle={t['agents.subtitle']}
              href="/agents"
            />
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {agents.slice(0, 4).map((agent) => (
                <AgentCard key={agent.id} agent={agent} />
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="container-pf py-14">
        <div className="grid overflow-hidden rounded-3xl border border-line bg-sand/60 lg:grid-cols-[1.3fr_1fr]">
          <div className="p-7 sm:p-10">
            <p className="eyebrow">{t['owner.title']}</p>
            <h2 className="display mt-3 max-w-lg text-2xl leading-tight text-ink sm:text-[2rem]">
              {t['owner.title']}
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-7 text-ink-muted">{t['owner.body']}</p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Link href="/list-your-property" className="btn btn-primary">
                {t['owner.cta']} <ArrowRight size={14} className="rtl:rotate-180" />
              </Link>
              <Link href="/for-agencies#how-it-works" className="btn btn-ghost">
                {t['owner.secondary']}
              </Link>
            </div>
          </div>
          <div className="relative hidden border-s border-line bg-white p-7 lg:block">
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.14em] text-ink-muted">
              How it works
            </p>
            <ol className="mt-4 space-y-4">
              {[
                { title: 'Share the basics', body: 'Area, type and the price you have in mind.' },
                {
                  title: 'An approved agency reviews',
                  body: 'A verified agent checks the details and prepares a valuation.',
                },
                {
                  title: 'You approve before it goes live',
                  body: 'Nothing is published without your written approval.',
                },
              ].map((step, index) => (
                <li key={step.title} className="flex gap-3">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand-soft text-[0.7rem] font-bold text-brand-dark">
                    {index + 1}
                  </span>
                  <div>
                    <p className="text-[0.78rem] font-bold text-ink">{step.title}</p>
                    <p className="mt-0.5 text-[0.68rem] leading-5 text-ink-muted">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="bg-white py-14">
        <div className="container-pf">
          <SectionHeading
            title={t['guides.title']}
            subtitle={t['guides.subtitle']}
            href="/guides"
          />
          <div className="mt-6 grid gap-4 lg:grid-cols-3">
            {GUIDES.slice(0, 3).map((guide) => (
              <Link
                key={guide.slug}
                href={`/guides/${guide.slug}`}
                className="card card-lift group overflow-hidden"
              >
                <div className="relative h-36 overflow-hidden bg-sand">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={guide.image}
                    alt={guide.title}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <span className="absolute start-3 top-3 badge bg-white/95 text-ink shadow-sm">
                    {guide.category}
                  </span>
                </div>
                <div className="p-4">
                  <p className="text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                    {guide.readMinutes} min read · {guide.updated}
                  </p>
                  <h3 className="mt-1.5 line-clamp-2 text-sm font-bold leading-snug text-ink group-hover:text-brand-dark">
                    {guide.title}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-[0.7rem] leading-5 text-ink-muted">
                    {guide.excerpt}
                  </p>
                  <p className="mt-3 inline-flex items-center gap-1 text-[0.68rem] font-bold text-brand-dark">
                    {t['guides.read']} <ArrowRight size={12} className="rtl:rotate-180" />
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <PublicFooter />
      <MarketplaceAiBubble />
    </div>
  );
}

function SectionHeading({
  title,
  subtitle,
  href,
}: {
  title: string;
  subtitle?: string;
  href?: string;
}) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">{title}</h2>
        {subtitle && <p className="mt-1 text-[0.78rem] text-ink-muted">{subtitle}</p>}
      </div>
      {href && (
        <Link
          href={href}
          className="hidden shrink-0 items-center gap-1 text-[0.72rem] font-bold text-brand-dark hover:underline sm:inline-flex"
        >
          View all <ArrowRight size={13} className="rtl:rotate-180" />
        </Link>
      )}
    </div>
  );
}

function ProjectCard({ project }: { project: Property }) {
  const handover = project.handoverAt
    ? new Intl.DateTimeFormat('en-AE', { month: 'short', year: 'numeric' }).format(
        new Date(project.handoverAt),
      )
    : null;
  return (
    <Link href={`/properties/${project.id}`} className="card card-lift group overflow-hidden">
      <div className="relative h-48 overflow-hidden bg-sand">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={project.images?.[0]?.url ?? '/images/projects/sobha-orbis.jpg'}
          alt={project.title}
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent to-transparent" />
        <span className="absolute start-3 top-3 badge bg-white/95 text-ink shadow-sm">
          <Sparkles size={10} /> New project
        </span>
        <div className="absolute inset-x-4 bottom-3 flex items-end justify-between gap-2 text-white">
          <div>
            <p className="text-[0.62rem] uppercase tracking-[0.12em] text-white/60">
              {project.developerName ?? 'Developer'}
            </p>
            <p className="text-sm font-bold">{formatAed(project.priceMinor, true)}</p>
          </div>
          {handover && (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-1 text-[0.6rem]">
              <CalendarCheck size={10} /> {handover}
            </span>
          )}
        </div>
      </div>
      <div className="p-4">
        <h3 className="line-clamp-2 text-sm font-bold leading-snug text-ink group-hover:text-brand-dark">
          {project.title}
        </h3>
        <p className="mt-1 flex items-center gap-1 text-[0.68rem] text-ink-muted">
          <MapPin size={11} className="text-brand" /> {project.community}
        </p>
        <div className="mt-3 flex items-center gap-3 border-t border-line/70 pt-2.5 text-[0.66rem] text-ink-muted">
          <span>{project.bedrooms === 0 ? 'Studio' : `${project.bedrooms} bed`}</span>
          <span>{project.bathrooms} bath</span>
          <span>{new Intl.NumberFormat('en-AE').format(project.sizeSqft)} sq ft</span>
        </div>
      </div>
    </Link>
  );
}

function AgentCard({ agent }: { agent: MarketplaceResponse['agents'][number] }) {
  return (
    <Link href={`/agents/${agent.id}`} className="card card-lift group p-4">
      <div className="flex items-start gap-3">
        <span
          className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-full text-sm font-bold text-white"
          style={{ backgroundColor: agent.agency.brandColor }}
        >
          {agent.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={agent.avatarUrl} alt={agent.name} className="h-full w-full object-cover" />
          ) : (
            agent.name
              .split(' ')
              .map((part) => part[0])
              .slice(0, 2)
              .join('')
          )}
        </span>
        <div className="min-w-0">
          <p className="flex items-center gap-1 truncate text-[0.82rem] font-bold text-ink group-hover:text-brand-dark">
            {agent.name}
            {agent.verified && <BadgeCheck size={13} className="shrink-0 text-brand" />}
          </p>
          <p className="truncate text-[0.65rem] text-ink-muted">
            {agent.title ?? 'Property consultant'} · {agent.agency.name}
          </p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-1">
        {agent.specialties.slice(0, 2).map((item) => (
          <span key={item} className="badge bg-sand text-ink-muted">
            {item}
          </span>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-line/70 pt-2.5 text-[0.64rem] text-ink-muted">
        <span className="inline-flex items-center gap-1">
          <Clock size={11} className="text-brand" /> replies in {agent.avgResponseMinutes ?? '—'} min
        </span>
        <span className="inline-flex items-center gap-1">
          <Star size={10} className="text-amber-500" /> Verified
        </span>
      </div>
    </Link>
  );
}
