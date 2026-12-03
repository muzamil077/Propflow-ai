import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  CalendarCheck,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { PublicHeader } from '@/components/public-header';
import { PublicFooter } from '@/components/public-footer';
import { MarketplaceAiBubble } from '@/components/marketplace/marketplace-ai-bubble';
import { serverApiSafe } from '@/lib/api';
import { formatAed, formatDate } from '@/lib/format';
import { getDictionary } from '@/lib/i18n';
import { getLang } from '@/lib/lang-server';
import type { ProjectListResponse, Property } from '@/lib/types';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'New projects in Dubai',
  description:
    'Explore off-plan Dubai projects with confirmed starting prices, developers and expected handover dates from approved agencies.',
};

type SearchParams = Record<string, string | string[] | undefined>;

function one(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function NewProjectsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const [raw, lang] = await Promise.all([searchParams, getLang()]);
  const t = getDictionary(lang);
  const developer = one(raw.developer) ?? '';
  const search = (one(raw.search) ?? '').trim().toLowerCase();
  const data = await serverApiSafe<ProjectListResponse>('/public/projects');
  const projects = (data?.items ?? []).filter((project) => {
    if (developer && project.developerName !== developer) return false;
    if (!search) return true;
    return [project.title, project.community, project.developerName ?? '']
      .join(' ')
      .toLowerCase()
      .includes(search);
  });
  const developers = data?.developers ?? [];

  return (
    <div className="min-h-screen bg-cream">
      <PublicHeader />

      <section className="relative overflow-hidden bg-ink py-12 text-white sm:py-16">
        <div className="absolute inset-0 bg-grain opacity-30" />
        <div className="absolute -end-24 -top-24 h-80 w-80 rounded-full bg-brand/20 blur-3xl" />
        <div className="container-pf relative">
          <p className="eyebrow !text-emerald-300">
            <Sparkles size={12} /> {t['projects.title']}
          </p>
          <h1 className="display mt-3 max-w-2xl text-3xl leading-tight text-white sm:text-4xl lg:text-5xl">
            {t['projectsPage.title']}
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-white/60">
            {t['projectsPage.subtitle']}
          </p>
          <form action="/new-projects" className="mt-6 flex max-w-xl flex-col gap-2 sm:flex-row">
            <input
              name="search"
              defaultValue={one(raw.search) ?? ''}
              placeholder={t['hero.projectsPlaceholder']}
              className="h-12 flex-1 rounded-xl border border-white/15 bg-white/10 px-4 text-sm text-white outline-none placeholder:text-white/45 focus:border-emerald-300/60"
            />
            <button type="submit" className="btn btn-brand h-12 shrink-0 !rounded-xl px-6">
              {t['hero.searchProjects']}
            </button>
          </form>
        </div>
      </section>

      <main className="container-pf py-8">
        {developers.length > 0 && (
          <section>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="eyebrow">{t['projectsPage.developers']}</p>
                <h2 className="mt-1.5 text-xl font-bold tracking-tight text-ink">
                  {developers.length} developers with live projects
                </h2>
              </div>
              {developer && (
                <Link href="/new-projects" className="text-[0.7rem] font-bold text-brand-dark hover:underline">
                  {t['search.clear']}
                </Link>
              )}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                href="/new-projects"
                className={`rounded-full border px-3 py-1.5 text-[0.7rem] font-semibold transition-colors ${
                  developer
                    ? 'border-line bg-white text-ink-muted hover:border-brand/40'
                    : 'border-ink bg-ink text-white'
                }`}
              >
                All developers
              </Link>
              {developers.map((item) => (
                <Link
                  key={item.name}
                  href={`/new-projects?developer=${encodeURIComponent(item.name)}`}
                  className={`rounded-full border px-3 py-1.5 text-[0.7rem] font-semibold transition-colors ${
                    developer === item.name
                      ? 'border-ink bg-ink text-white'
                      : 'border-line bg-white text-ink-muted hover:border-brand/40 hover:text-ink'
                  }`}
                >
                  {item.name} · {formatAed(item.fromPriceMinor, true)}
                </Link>
              ))}
            </div>
          </section>
        )}

        {projects.length === 0 ? (
          <div className="card mt-8 flex flex-col items-center justify-center px-6 py-20 text-center">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-sand text-ink-muted">
              <Building2 size={22} />
            </span>
            <p className="mt-4 text-base font-bold text-ink">{t['projectsPage.noResults']}</p>
            <p className="mt-1 max-w-sm text-xs leading-5 text-ink-muted">
              Try another developer or browse all live listings.
            </p>
            <Link href="/new-projects" className="btn btn-primary btn-sm mt-5">
              {t['search.clear']}
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-5 lg:grid-cols-2">
            {projects.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        )}

        <div className="mt-8 flex items-start gap-2 rounded-xl border border-dashed border-line bg-white/60 px-4 py-3 text-[0.68rem] leading-5 text-ink-muted">
          <BadgeCheck size={14} className="mt-0.5 shrink-0 text-brand" />
          Off-plan prices and handover dates are supplied by the listing agency and confirmed within
          the last 30 days. Payment plans and availability must be verified with the developer before
          any reservation.
        </div>
      </main>

      <PublicFooter />
      <MarketplaceAiBubble />
    </div>
  );
}

function ProjectCard({ project }: { project: Property }) {
  const handover = project.handoverAt ? formatDate(project.handoverAt) : null;
  return (
    <article className="card card-lift group overflow-hidden">
      <Link href={`/properties/${project.id}`} className="relative block h-56 overflow-hidden bg-sand">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={project.images?.[0]?.url ?? '/images/projects/sobha-orbis.jpg'}
          alt={project.title}
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/10 to-transparent" />
        <div className="absolute inset-x-4 top-4 flex flex-wrap gap-1.5">
          <span className="badge bg-white/95 text-ink shadow-sm">
            <Sparkles size={10} /> {project.verified ? 'Verified' : 'New project'}
          </span>
          {project.featured && (
            <span className="badge bg-amber-400 text-ink shadow-sm">Featured</span>
          )}
        </div>
        <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3 text-white">
          <div>
            <p className="text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-white/65">
              {project.developerName ?? 'Developer'}
            </p>
            <p className="mt-0.5 text-lg font-extrabold">{formatAed(project.priceMinor, true)}</p>
          </div>
          {handover && (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[0.62rem] backdrop-blur">
              <CalendarCheck size={11} /> {handover}
            </span>
          )}
        </div>
      </Link>

      <div className="p-5">
        <Link href={`/properties/${project.id}`}>
          <h3 className="text-base font-bold leading-snug text-ink transition-colors group-hover:text-brand-dark">
            {project.title}
          </h3>
        </Link>
        <p className="mt-1.5 flex items-center gap-1 text-[0.72rem] text-ink-muted">
          <MapPin size={12} className="text-brand" /> {project.community}
          {project.address ? ` · ${project.address}` : ''}
        </p>

        <div className="mt-4 grid grid-cols-3 gap-2 border-y border-line/70 py-3 text-[0.66rem] text-ink-muted">
          <span>{project.bedrooms === 0 ? 'Studio' : `${project.bedrooms} bed`}</span>
          <span>{project.bathrooms} bath</span>
          <span>{new Intl.NumberFormat('en-AE').format(project.sizeSqft)} sq ft</span>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-[0.7rem] font-semibold text-ink">
              {project.agency?.name ?? 'Approved agency'}
            </p>
            <p className="text-[0.62rem] text-ink-muted">
              {handover ? `Handover ${handover}` : 'Handover to be confirmed'}
            </p>
          </div>
          <Link
            href={`/properties/${project.id}`}
            className="inline-flex shrink-0 items-center gap-1 text-[0.7rem] font-bold text-brand-dark hover:underline"
          >
            View project <ArrowRight size={12} className="rtl:rotate-180" />
          </Link>
        </div>
      </div>
    </article>
  );
}
