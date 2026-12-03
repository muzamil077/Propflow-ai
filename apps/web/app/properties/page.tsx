import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Building2, SearchX } from 'lucide-react';
import { PublicHeader } from '@/components/public-header';
import { PublicFooter } from '@/components/public-footer';
import { PropertyCard } from '@/components/property-card';
import { PropertyFilters } from '@/components/marketplace/property-filters';
import { SearchToolbar } from '@/components/marketplace/search-toolbar';
import { PropertyMap } from '@/components/marketplace/property-map';
import { MarketplaceAiBubble } from '@/components/marketplace/marketplace-ai-bubble';
import { serverApiSafe } from '@/lib/api';
import { getDictionary } from '@/lib/i18n';
import { getLang } from '@/lib/lang-server';
import type { MarketplaceSearchResponse, PublicAgency } from '@/lib/types';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Search Dubai property',
  description:
    'Filter verified Dubai homes for sale and rent by area, price, bedrooms, size and furnishing. Only recently confirmed listings appear.',
};

type SearchParams = Record<string, string | string[] | undefined>;

function one(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function PropertiesSearchPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const raw = await searchParams;
  const lang = await getLang();
  const t = getDictionary(lang);

  const purpose = one(raw.purpose) === 'RENT' ? 'RENT' : one(raw.purpose) === 'SALE' ? 'SALE' : '';
  const search = one(raw.search) ?? '';
  const community = one(raw.community) ?? '';
  const type = one(raw.type) ?? '';
  const minPrice = one(raw.minPrice) ?? '';
  const maxPrice = one(raw.maxPrice) ?? '';
  const bedrooms = one(raw.bedrooms) ?? '';
  const bathrooms = one(raw.bathrooms) ?? '';
  const minSize = one(raw.minSize) ?? '';
  const furnished = one(raw.furnished) === 'true' ? 'true' : '';
  const verified = one(raw.verified) === 'true' ? 'true' : '';
  const sort = one(raw.sort) ?? 'featured';
  const view = one(raw.view) === 'map' ? 'map' : 'list';
  const page = Math.max(1, Number(one(raw.page) ?? 1) || 1);

  const query = new URLSearchParams({ page: String(page), pageSize: '18', sort });
  if (purpose) query.set('purpose', purpose);
  if (search) query.set('search', search);
  if (community) query.set('community', community);
  if (type) query.set('type', type);
  if (minPrice) query.set('minPrice', minPrice);
  if (maxPrice) query.set('maxPrice', maxPrice);
  if (bedrooms) query.set('bedrooms', bedrooms);
  if (bathrooms) query.set('bathrooms', bathrooms);
  if (minSize) query.set('minSize', minSize);
  if (furnished) query.set('furnished', 'true');
  if (verified) query.set('verified', 'true');

  const [results, agencies] = await Promise.all([
    serverApiSafe<MarketplaceSearchResponse>(`/public/search?${query.toString()}`),
    serverApiSafe<PublicAgency[]>('/public/agencies'),
  ]);

  const items = results?.items ?? [];
  const total = results?.total ?? 0;
  const communities = results?.facets?.communities ?? [];
  const pageSize = results?.pageSize ?? 18;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const initial = {
    purpose,
    search,
    community,
    type,
    minPrice,
    maxPrice,
    bedrooms,
    bathrooms,
    minSize,
    furnished,
    verified,
    sort,
    view,
  };

  const filters: Record<string, string> = {};
  for (const [key, value] of Object.entries(initial)) {
    if (value && key !== 'sort' && key !== 'view') filters[key] = value;
  }

  const title = community
    ? `${community} · ${purpose === 'RENT' ? 'homes for rent' : purpose === 'SALE' ? 'homes for sale' : 'property'}`
    : purpose === 'RENT'
      ? 'Homes for rent in Dubai'
      : purpose === 'SALE'
        ? 'Homes for sale in Dubai'
        : t['search.title'];

  function pageHref(nextPage: number) {
    const next = new URLSearchParams();
    for (const [key, value] of Object.entries(raw)) {
      const single = one(value);
      if (single && key !== 'page') next.set(key, single);
    }
    next.set('page', String(nextPage));
    return `/properties?${next.toString()}`;
  }

  return (
    <div className="min-h-screen bg-cream">
      <PublicHeader />

      <section className="border-b border-line bg-ink py-10 text-white">
        <div className="container-pf">
          <p className="eyebrow !text-emerald-300">Verified Dubai marketplace</p>
          <h1 className="display mt-2 text-3xl text-white sm:text-4xl">{title}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-white/55">
            Every listing is confirmed by an approved agency. If a home has not been confirmed
            recently, it is hidden from search and never offered by the AI.
          </p>
          {agencies && agencies.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {agencies.slice(0, 4).map((agency) => (
                <Link
                  key={agency.id}
                  href={`/agencies/${agency.slug}`}
                  className="rounded-full border border-white/15 px-2.5 py-1 text-[0.65rem] text-white/70 hover:border-white/35 hover:text-white"
                >
                  {agency.name}
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      <main className="container-pf grid gap-5 py-8 lg:grid-cols-[280px_1fr]">
        <aside>
          <PropertyFilters communities={communities} initial={initial} />
        </aside>

        <div className="min-w-0 space-y-4">
          <SearchToolbar total={total} sort={sort} view={view} filters={filters} title={title} />

          {items.length === 0 ? (
            <div className="card flex flex-col items-center justify-center px-6 py-20 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-sand text-ink-muted">
                <SearchX size={22} />
              </span>
              <p className="mt-4 text-base font-bold text-ink">{t['search.noResults']}</p>
              <p className="mt-1 max-w-sm text-xs leading-5 text-ink-muted">
                {t['search.noResultsBody']}
              </p>
              <Link href="/properties" className="btn btn-primary btn-sm mt-5">
                {t['search.clear']}
              </Link>
            </div>
          ) : view === 'map' ? (
            <PropertyMap properties={items} />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((property) => (
                <PropertyCard key={property.id} property={property} />
              ))}
            </div>
          )}

          {items.length > 0 && totalPages > 1 && (
            <div className="flex items-center justify-between rounded-xl border border-line bg-white px-4 py-3">
              <p className="text-[0.68rem] text-ink-muted">
                {t['search.showing']} {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)}{' '}
                {t['search.of']} {total}
              </p>
              <div className="flex items-center gap-2">
                {page > 1 ? (
                  <Link href={pageHref(page - 1)} className="btn btn-secondary btn-sm !px-2.5" aria-label="Previous page">
                    <ArrowLeft size={14} className="rtl:rotate-180" />
                  </Link>
                ) : (
                  <span className="btn btn-secondary btn-sm !px-2.5 opacity-40">
                    <ArrowLeft size={14} className="rtl:rotate-180" />
                  </span>
                )}
                <span className="text-[0.68rem] font-semibold text-ink">
                  {page} / {totalPages}
                </span>
                {page < totalPages ? (
                  <Link href={pageHref(page + 1)} className="btn btn-secondary btn-sm !px-2.5" aria-label="Next page">
                    <ArrowRight size={14} className="rtl:rotate-180" />
                  </Link>
                ) : (
                  <span className="btn btn-secondary btn-sm !px-2.5 opacity-40">
                    <ArrowRight size={14} className="rtl:rotate-180" />
                  </span>
                )}
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 rounded-xl border border-dashed border-line bg-white/60 px-4 py-3 text-[0.68rem] leading-5 text-ink-muted">
            <Building2 size={14} className="shrink-0 text-brand" />
            Listings are shown for 30 days after confirmation, with a 15-day grace period before
            they are hidden. Verified homes rank above unconfirmed ones.
          </div>
        </div>
      </main>

      <PublicFooter />
      <MarketplaceAiBubble />
    </div>
  );
}
