import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, MapPin, Search, SlidersHorizontal } from 'lucide-react';
import { PROPERTY_TYPE_LABELS, type PropertyType } from '@propflow/shared';
import { PublicHeader } from '@/components/public-header';
import { PublicFooter } from '@/components/public-footer';
import { PropertyCard } from '@/components/property-card';
import { ChatWidget } from '@/components/chat-widget';
import { serverApiSafe } from '@/lib/api';
import type { AgencySummary, PropertyListResponse } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const agency = await serverApiSafe<AgencySummary>(`/public/agencies/${slug}`);
  return {
    title: agency ? `${agency.name} listings` : 'Listings',
    description: agency
      ? `Browse live property listings from ${agency.name} in Dubai.`
      : 'Browse Dubai property listings.',
  };
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function value(input: string | string[] | undefined): string {
  return Array.isArray(input) ? (input[0] ?? '') : (input ?? '');
}

function buildQuery(
  current: Record<string, string | string[] | undefined>,
  overrides: Record<string, string | undefined>,
) {
  const params = new URLSearchParams();
  for (const [key, raw] of Object.entries(current)) {
    const single = value(raw);
    if (single) params.set(key, single);
  }
  for (const [key, raw] of Object.entries(overrides)) {
    if (raw === undefined || raw === '') params.delete(key);
    else params.set(key, raw);
  }
  const query = params.toString();
  return query ? `?${query}` : '';
}

export default async function AgencyListingsPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: SearchParams;
}) {
  const { slug } = await params;
  const query = await searchParams;

  const search = value(query.search);
  const purpose = value(query.purpose);
  const type = value(query.type);
  const bedrooms = value(query.bedrooms);
  const minPrice = value(query.minPrice);
  const maxPrice = value(query.maxPrice);
  const page = Math.max(1, Number(value(query.page)) || 1);

  const paramsForApi = new URLSearchParams({ page: String(page), pageSize: '12' });
  if (search) paramsForApi.set('search', search);
  if (purpose) paramsForApi.set('purpose', purpose);
  if (type) paramsForApi.set('type', type);
  if (bedrooms) paramsForApi.set('bedrooms', bedrooms);
  if (minPrice) paramsForApi.set('minPrice', minPrice);
  if (maxPrice) paramsForApi.set('maxPrice', maxPrice);

  const [agency, listings] = await Promise.all([
    serverApiSafe<AgencySummary>(`/public/agencies/${slug}`),
    serverApiSafe<PropertyListResponse>(
      `/public/agencies/${slug}/properties?${paramsForApi.toString()}`,
    ),
  ]);

  if (!agency) notFound();

  const items = listings?.items ?? [];
  const total = listings?.total ?? 0;
  const pageSize = listings?.pageSize ?? 12;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const brandColor = agency.brandColor || '#0E9F6E';
  const hasFilters = Boolean(search || purpose || type || bedrooms || minPrice || maxPrice);

  return (
    <div className="min-h-screen bg-cream">
      <PublicHeader />

      <section className="relative overflow-hidden border-b border-line/70 text-white">
        <div
          className="absolute inset-0"
          style={{ background: `linear-gradient(120deg, ${brandColor} 0%, #0B1B26 90%)` }}
        />
        <div className="absolute inset-0 bg-grain opacity-25" />
        <div className="container-pf relative py-10">
          <Link
            href={`/agencies/${agency.slug}`}
            className="inline-flex items-center gap-1.5 text-[0.72rem] text-white/60 hover:text-white"
          >
            <ArrowLeft size={13} /> Back to {agency.name}
          </Link>
          <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                {agency.name} listings
              </h1>
              <p className="mt-2 flex items-center gap-1.5 text-[0.82rem] text-white/65">
                <MapPin size={13} /> {(agency.areasServed ?? [agency.city ?? 'Dubai']).join(' · ')}
              </p>
            </div>
            <div className="flex gap-2">
              <span className="badge bg-white/15 text-white">{total} live listings</span>
              <span className="badge bg-white/15 text-white">
                {agency.counts?.team ?? agency.team?.length ?? 0} agents
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="py-8 lg:py-10">
        <div className="container-pf">
          <form
            method="get"
            className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-12 lg:items-end"
          >
            <div className="lg:col-span-4">
              <label className="label" htmlFor="search">
                Search
              </label>
              <div className="relative">
                <Search
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
                />
                <input
                  id="search"
                  name="search"
                  defaultValue={search}
                  placeholder="Community, building or keyword"
                  className="input !pl-9"
                />
              </div>
            </div>
            <div className="lg:col-span-2">
              <label className="label" htmlFor="purpose">
                Purpose
              </label>
              <select id="purpose" name="purpose" defaultValue={purpose} className="select">
                <option value="">Buy or rent</option>
                <option value="SALE">For sale</option>
                <option value="RENT">For rent</option>
              </select>
            </div>
            <div className="lg:col-span-2">
              <label className="label" htmlFor="type">
                Type
              </label>
              <select id="type" name="type" defaultValue={type} className="select">
                <option value="">Any type</option>
                {(Object.keys(PROPERTY_TYPE_LABELS) as PropertyType[]).map((key) => (
                  <option key={key} value={key}>
                    {PROPERTY_TYPE_LABELS[key]}
                  </option>
                ))}
              </select>
            </div>
            <div className="lg:col-span-1">
              <label className="label" htmlFor="bedrooms">
                Beds
              </label>
              <select id="bedrooms" name="bedrooms" defaultValue={bedrooms} className="select">
                <option value="">Any</option>
                <option value="1">1+</option>
                <option value="2">2+</option>
                <option value="3">3+</option>
                <option value="4">4+</option>
                <option value="5">5+</option>
              </select>
            </div>
            <div className="lg:col-span-2">
              <label className="label" htmlFor="maxPrice">
                Max price (AED)
              </label>
              <input
                id="maxPrice"
                name="maxPrice"
                type="number"
                min={0}
                step={50000}
                defaultValue={maxPrice}
                placeholder="Any budget"
                className="input"
              />
            </div>
            <div className="flex gap-2 lg:col-span-1">
              <button type="submit" className="btn btn-brand w-full">
                <SlidersHorizontal size={14} /> Filter
              </button>
            </div>
          </form>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[0.8rem] text-ink-muted">
              Showing <strong className="text-ink">{items.length}</strong> of{' '}
              <strong className="text-ink">{total}</strong> homes
              {search ? ` for “${search}”` : ''}
            </p>
            {hasFilters && (
              <Link
                href={`/agencies/${agency.slug}/properties`}
                className="text-[0.75rem] font-semibold text-brand-dark hover:underline"
              >
                Clear all filters
              </Link>
            )}
          </div>

          {items.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-line bg-white px-6 py-16 text-center">
              <Search size={26} className="mx-auto text-ink-muted" />
              <p className="mt-3 text-sm font-semibold text-ink">No homes match those filters</p>
              <p className="mt-1 text-xs text-ink-muted">
                Try widening the budget or asking the AI assistant for alternatives.
              </p>
              <Link
                href={`/agencies/${agency.slug}/properties`}
                className="btn btn-secondary btn-sm mt-4"
              >
                Reset filters
              </Link>
            </div>
          ) : (
            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((property) => (
                <PropertyCard key={property.id} property={property} />
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="mt-8 flex items-center justify-between">
              <Link
                href={`/agencies/${agency.slug}/properties${buildQuery(query, {
                  page: String(Math.max(1, page - 1)),
                })}`}
                aria-disabled={page <= 1}
                className={`btn btn-secondary btn-sm ${page <= 1 ? 'pointer-events-none opacity-40' : ''}`}
              >
                <ArrowLeft size={14} /> Previous
              </Link>
              <p className="text-[0.75rem] font-semibold text-ink-muted">
                Page {page} of {totalPages}
              </p>
              <Link
                href={`/agencies/${agency.slug}/properties${buildQuery(query, {
                  page: String(Math.min(totalPages, page + 1)),
                })}`}
                aria-disabled={page >= totalPages}
                className={`btn btn-secondary btn-sm ${page >= totalPages ? 'pointer-events-none opacity-40' : ''}`}
              >
                Next <ArrowRight size={14} />
              </Link>
            </div>
          )}
        </div>
      </section>

      <ChatWidget
        agencySlug={agency.slug}
        agencyName={agency.name}
        brandColor={brandColor}
      />
      <PublicFooter />
    </div>
  );
}
