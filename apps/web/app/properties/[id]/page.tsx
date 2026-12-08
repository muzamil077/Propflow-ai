import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Bath,
  BedDouble,
  Building2,
  CalendarCheck,
  Check,
  Clock,
  Mail,
  MapPin,
  Maximize2,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import { PROPERTY_TYPE_LABELS, type PropertyType } from '@propflow/shared';
import { PublicHeader } from '@/components/public-header';
import { PublicFooter } from '@/components/public-footer';
import { PropertyGallery } from '@/components/property-gallery';
import { PropertyCard } from '@/components/property-card';
import { FavoriteButton } from '@/components/buyer/favorite-button';
import { InquiryForm } from '@/components/inquiry-form';
import { ChatWidget, OpenChatButton } from '@/components/chat-widget';
import { serverApiSafe } from '@/lib/api';
import { formatDate, initials, price } from '@/lib/format';
import { getDictionary } from '@/lib/i18n';
import { getLang } from '@/lib/lang-server';
import type { Property } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const property = await serverApiSafe<Property>(`/public/properties/${id}`);
  return {
    title: property ? property.title : 'Property',
    description: property
      ? `${property.title} in ${property.community}, Dubai — ${price(property.priceMinor)}.`
      : 'Dubai property listing.',
  };
}

type SearchParams = Record<string, string | string[] | undefined>;

function one(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function PropertyPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ id }, rawSearch, lang] = await Promise.all([params, searchParams, getLang()]);
  const t = getDictionary(lang);
  const property = await serverApiSafe<Property>(`/public/properties/${id}`);
  if (!property) notFound();

  const ask = one(rawSearch.ask) === '1';
  const agency = property.agency;
  const agent = property.agent;
  const similar = property.similar ?? [];
  const verification = property.verification ?? 'UNCONFIRMED';
  const verified = verification === 'VERIFIED' && property.status === 'AVAILABLE';
  const stale = verification === 'NOT_RECENTLY_CONFIRMED';
  const pricePerSqft =
    property.sizeSqft > 0 ? Math.round(Number(property.priceMinor) / 100 / property.sizeSqft) : 0;
  const mailSubject = encodeURIComponent(`Enquiry: ${property.reference} — ${property.title}`);
  const mailBody = encodeURIComponent(
    `Hello ${agency?.name ?? ''},\n\nI would like to know more about ${property.title} (${property.reference}) in ${property.community}.\n\nThank you.`,
  );

  const facts = [
    {
      Icon: BedDouble,
      label: t['property.beds'],
      value: property.bedrooms === 0 ? 'Studio' : String(property.bedrooms),
    },
    { Icon: Bath, label: t['property.baths'], value: String(property.bathrooms) },
    {
      Icon: Maximize2,
      label: t['property.size'],
      value: `${new Intl.NumberFormat('en-AE').format(property.sizeSqft)} sq ft`,
    },
    {
      Icon: Building2,
      label: t['search.type'],
      value: PROPERTY_TYPE_LABELS[property.type as PropertyType] ?? property.type,
    },
  ];

  if (property.isNewProject) {
    facts.push({
      Icon: Sparkles,
      label: t['property.developer'],
      value: property.developerName ?? 'Developer',
    });
    facts.push({
      Icon: CalendarCheck,
      label: t['property.handover'],
      value: property.handoverAt ? formatDate(property.handoverAt) : 'To be confirmed',
    });
  }

  return (
    <div className="min-h-screen bg-cream">
      <PublicHeader />

      <div className="border-b border-line/70 bg-white/60">
        <div className="container-pf flex flex-wrap items-center gap-2 py-3 text-[0.7rem] text-ink-muted">
          <Link href="/" className="hover:text-ink">
            Home
          </Link>
          <span>/</span>
          <Link href="/properties" className="hover:text-ink">
            {lang === 'ur' ? 'جائیدادیں' : 'Properties'}
          </Link>
          {agency && (
            <>
              <span>/</span>
              <Link href={`/agencies/${agency.slug}`} className="hover:text-ink">
                {agency.name}
              </Link>
            </>
          )}
          <span>/</span>
          <span className="truncate text-ink">{property.reference}</span>
        </div>
      </div>

      <section className="py-8 lg:py-10">
        <div className="container-pf">
          <div className="grid gap-8 lg:grid-cols-[1.55fr_0.95fr]">
            <div>
              <PropertyGallery images={property.images ?? []} title={property.title} />

              <div className="mt-7">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="badge bg-ink text-white">
                    {property.purpose === 'RENT' ? t['nav.rent'] : t['nav.buy']}
                  </span>
                  <span
                    className={`badge ${
                      verified
                        ? 'bg-brand-soft text-brand-dark'
                        : stale
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-white text-ink-muted ring-1 ring-inset ring-line'
                    }`}
                  >
                    {verified ? <BadgeCheck size={11} /> : stale ? <AlertTriangle size={11} /> : null}
                    {verified
                      ? t['property.verified']
                      : stale
                        ? t['property.notRecent']
                        : property.status === 'RESERVED'
                          ? t['property.reserved']
                          : property.status === 'AVAILABLE'
                            ? t['property.available']
                            : property.status.toLowerCase()}
                  </span>
                  {property.featured && (
                    <span className="badge bg-amber-50 text-amber-800">
                      <Star size={10} className="fill-amber-500 text-amber-500" /> Featured
                    </span>
                  )}
                  {property.isNewProject && (
                    <span className="badge bg-white text-ink ring-1 ring-inset ring-line">
                      <Sparkles size={10} /> {t['property.newProject']}
                    </span>
                  )}
                  <span className="badge bg-white text-ink-muted ring-1 ring-inset ring-line">
                    {PROPERTY_TYPE_LABELS[property.type as PropertyType] ?? property.type}
                  </span>
                  {property.furnished && (
                    <span className="badge bg-sand text-ink-muted">
                      {t['property.furnished']}
                    </span>
                  )}
                </div>

                <h1 className="mt-4 text-3xl font-bold leading-tight tracking-[-0.03em] text-ink sm:text-4xl">
                  {property.title}
                </h1>
                <p className="mt-2 flex items-center gap-1.5 text-[0.85rem] text-ink-muted">
                  <MapPin size={14} className="text-brand" />
                  {property.address ? `${property.address}, ` : ''}
                  {property.community}
                  {property.city ? `, ${property.city}` : ', Dubai'}
                </p>

                <div className="mt-4">
                  {verified ? (
                    <p className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft/70 px-3 py-1.5 text-[0.7rem] font-semibold text-brand-dark">
                      <BadgeCheck size={13} />
                      {t['property.confirmedAgo']} {property.daysSinceConfirmed ?? 0} {t['property.daysAgo']}
                      {property.lastConfirmedAt ? ` · ${formatDate(property.lastConfirmedAt)}` : ''}
                    </p>
                  ) : stale ? (
                    <p className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-[0.7rem] leading-5 text-amber-800">
                      <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                      <span>
                        <strong>{t['property.notRecent']}.</strong> {t['property.reconfirm']}
                        {property.daysSinceConfirmed != null
                          ? ` (${property.daysSinceConfirmed} ${t['property.daysAgo']})`
                          : ''}
                      </span>
                    </p>
                  ) : null}
                </div>

                <div className="mt-6 flex flex-wrap items-baseline gap-x-4 gap-y-1 border-y border-line/70 py-4">
                  <p className="text-3xl font-extrabold tracking-tight text-ink">
                    {price(property.priceMinor)}
                    {property.purpose === 'RENT' && (
                      <span className="ms-1 text-sm font-medium text-ink-muted">
                        / {t['property.perYear']}
                      </span>
                    )}
                  </p>
                  {pricePerSqft > 0 && (
                    <p className="text-[0.78rem] text-ink-muted">
                      ≈ AED {new Intl.NumberFormat('en-AE').format(pricePerSqft)}{' '}
                      {t['property.perSqft']}
                    </p>
                  )}
                  <div className="ms-auto flex flex-wrap items-center gap-3">
                    <span className="text-[0.7rem] text-ink-muted">
                      {t['property.listed']} {formatDate(property.listedAt ?? property.createdAt)}
                    </span>
                    <FavoriteButton propertyId={property.id} withLabel />
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {facts.map((fact) => (
                    <div key={fact.label} className="rounded-xl border border-line bg-white px-3 py-3">
                      <fact.Icon size={16} className="text-brand" />
                      <p className="mt-2 text-[0.85rem] font-bold leading-tight text-ink">
                        {fact.value}
                      </p>
                      <p className="mt-0.5 text-[0.62rem] font-semibold uppercase tracking-wide text-ink-muted">
                        {fact.label}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-8">
                  <h2 className="text-lg font-bold text-ink">{t['property.about']}</h2>
                  <div className="prose-pf mt-3">
                    {property.description.split('\n').filter(Boolean).map((paragraph, index) => (
                      <p key={index}>{paragraph}</p>
                    ))}
                  </div>
                </div>

                {property.features.length > 0 && (
                  <div className="mt-8">
                    <h2 className="text-lg font-bold text-ink">{t['property.featuresTitle']}</h2>
                    <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3">
                      {property.features.map((feature) => (
                        <p
                          key={feature.id ?? feature.label}
                          className="flex items-center gap-2 text-[0.8rem] text-ink-soft"
                        >
                          <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-dark">
                            <Check size={10} />
                          </span>
                          {feature.label}
                        </p>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-8 rounded-2xl border border-line bg-white p-5">
                  <h2 className="text-lg font-bold text-ink">{t['property.locationTitle']}</h2>
                  <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_1.2fr] sm:items-center">
                    <div>
                      <p className="text-[0.82rem] font-semibold text-ink">{property.community}</p>
                      <p className="mt-1 text-[0.78rem] leading-6 text-ink-muted">
                        {property.address ?? property.community}, {property.city ?? 'Dubai'}, United
                        Arab Emirates
                      </p>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {['Dubai Metro', 'Schools', 'Retail', 'Beach access'].map((amenity) => (
                          <span
                            key={amenity}
                            className="rounded-full border border-line bg-cream px-2.5 py-1 text-[0.64rem] font-medium text-ink-muted"
                          >
                            {amenity}
                          </span>
                        ))}
                      </div>
                      <p className="mt-3 text-[0.64rem] text-ink-muted">
                        Map is illustrative. Verify distances with the agency.
                      </p>
                    </div>
                    <div className="relative h-44 overflow-hidden rounded-xl border border-line bg-sand">
                      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_40%,#dcebe2_0%,#f4efe6_55%,#e6ddcc_100%)]" />
                      <div className="absolute inset-0 opacity-40 [background-image:linear-gradient(#0b1b26_1px,transparent_1px),linear-gradient(90deg,#0b1b26_1px,transparent_1px)] [background-size:34px_34px]" />
                      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
                        <span className="mx-auto grid h-10 w-10 place-items-center rounded-full bg-ink text-white shadow-lift">
                          <MapPin size={17} />
                        </span>
                        <span className="mt-2 inline-block rounded-full bg-white px-3 py-1 text-[0.66rem] font-bold text-ink shadow">
                          {property.community}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-8 rounded-2xl border border-brand/20 bg-brand-soft/50 p-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand text-white">
                        <MessageCircle size={17} />
                      </span>
                      <div>
                        <p className="text-[0.88rem] font-bold text-ink">{t['property.questions']}</p>
                        <p className="mt-1 text-[0.76rem] leading-5 text-ink-muted">
                          {t['property.questionsBody']}
                        </p>
                      </div>
                    </div>
                    <OpenChatButton className="btn btn-brand btn-sm shrink-0">
                      {t['property.askAi']} <ArrowUpRight size={14} />
                    </OpenChatButton>
                  </div>
                </div>

                <p className="mt-6 flex items-start gap-2 rounded-xl bg-sand/60 px-4 py-3 text-[0.68rem] leading-5 text-ink-muted">
                  <ShieldCheck size={14} className="mt-0.5 shrink-0 text-brand-dark" />
                  {t['property.disclaimer']}
                </p>
              </div>
            </div>

            <aside className="space-y-3 lg:sticky lg:top-[86px] lg:self-start">
              <div className="card p-5">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-2xl font-extrabold tracking-tight text-ink">
                    {price(property.priceMinor)}
                    {property.purpose === 'RENT' && (
                      <span className="ms-1 text-[0.7rem] font-medium text-ink-muted">
                        / {t['property.perYear']}
                      </span>
                    )}
                  </p>
                  <span
                    className={`badge ${
                      verified ? 'bg-brand-soft text-brand-dark' : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {verified ? t['property.available'] : t['property.notRecent']}
                  </span>
                </div>
                <p className="mt-1 text-[0.72rem] text-ink-muted">
                  {property.bedrooms === 0 ? 'Studio' : `${property.bedrooms} ${t['property.beds']}`}{' '}
                  · {property.bathrooms} {t['property.baths']} ·{' '}
                  {new Intl.NumberFormat('en-AE').format(property.sizeSqft)} sq ft
                </p>

                <div className="mt-4 space-y-2">
                  <OpenChatButton className="btn btn-brand w-full">
                    <CalendarCheck size={15} /> {t['property.book']}
                  </OpenChatButton>
                  {agency?.phone && (
                    <a
                      href={`tel:${agency.phone.replace(/\s/g, '')}`}
                      className="btn btn-secondary w-full"
                    >
                      <Phone size={15} /> {t['property.call']}
                    </a>
                  )}
                  {agency?.email && (
                    <a
                      href={`mailto:${agency.email}?subject=${mailSubject}&body=${mailBody}`}
                      className="btn btn-ghost w-full"
                    >
                      <Mail size={15} /> {t['property.email']}
                    </a>
                  )}
                </div>

                <div className="mt-4 rounded-xl bg-cream px-3 py-2.5 text-[0.66rem] leading-5 text-ink-muted">
                  {property.lastConfirmedAt ? (
                    <>
                      <span className="font-semibold text-ink">{t['property.lastConfirmed']}:</span>{' '}
                      {formatDate(property.lastConfirmedAt)} · {property.daysSinceConfirmed ?? 0}{' '}
                      {t['property.daysAgo']}
                    </>
                  ) : (
                    'This listing has not been confirmed by the agency yet.'
                  )}
                </div>

                {agent && (
                  <div className="mt-5 border-t border-line/70 pt-4">
                    <p className="text-[0.65rem] font-bold uppercase tracking-[0.12em] text-ink-muted">
                      {t['property.agent']}
                    </p>
                    <Link
                      href={`/agents/${agent.id}`}
                      className="mt-3 flex items-center gap-3 rounded-xl border border-line p-3 transition-colors hover:border-brand/40 hover:bg-brand-soft/20"
                    >
                      <span
                        className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full text-xs font-extrabold text-white"
                        style={{ backgroundColor: agency?.brandColor || '#0E9F6E' }}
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
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1 text-[0.8rem] font-bold text-ink">
                          <span className="truncate">{agent.name}</span>
                          {agent.verified && (
                            <BadgeCheck size={13} className="shrink-0 text-brand" />
                          )}
                        </span>
                        <span className="block truncate text-[0.65rem] text-ink-muted">
                          {agent.title ?? 'Property consultant'}
                        </span>
                        <span className="mt-0.5 flex items-center gap-1 text-[0.62rem] text-ink-muted">
                          <Clock size={10} className="text-brand" />
                          {t['property.responseTime']} {agent.avgResponseMinutes ?? '—'} min
                        </span>
                      </span>
                      <ArrowRight size={14} className="shrink-0 text-ink-muted rtl:rotate-180" />
                    </Link>
                    {agent.languages.length > 0 && (
                      <p className="mt-2 text-[0.62rem] text-ink-muted">
                        {t['agents.languages']}: {agent.languages.join(' · ')}
                      </p>
                    )}
                  </div>
                )}

                {agency && (
                  <div className="mt-4 flex items-center gap-3 border-t border-line/70 pt-4">
                    <span
                      className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-xs font-extrabold text-white"
                      style={{ backgroundColor: agency.brandColor || '#0E9F6E' }}
                    >
                      {initials(agency.name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[0.78rem] font-bold text-ink">{agency.name}</p>
                      <p className="text-[0.62rem] text-ink-muted">
                        {agency.city ?? 'Dubai'} · {t['property.approved']}
                      </p>
                    </div>
                    <Link
                      href={`/agencies/${agency.slug}`}
                      className="shrink-0 text-[0.66rem] font-semibold text-brand-dark hover:underline"
                    >
                      Visit
                    </Link>
                  </div>
                )}

                <div className="mt-5 border-t border-line/70 pt-4">
                  <p className="text-[0.65rem] font-bold uppercase tracking-[0.12em] text-ink-muted">
                    {t['property.inquiryTitle']}
                  </p>
                  <div className="mt-3">
                    <InquiryForm
                      agencySlug={agency?.slug ?? ''}
                      propertyId={property.id}
                      propertyTitle={property.title}
                    />
                  </div>
                </div>
              </div>

              <Link
                href={agency ? `/agencies/${agency.slug}/properties` : '/properties'}
                className="btn btn-ghost btn-sm w-full"
              >
                <ArrowLeft size={14} className="rtl:rotate-180" /> {t['property.backListings']}
              </Link>
            </aside>
          </div>

          {similar.length > 0 && (
            <div className="mt-14 border-t border-line/70 pt-10">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="eyebrow">{t['property.similarTitle']}</p>
                  <h2 className="mt-1.5 text-xl font-bold tracking-tight text-ink sm:text-2xl">
                    {t['property.similarTitle']}
                  </h2>
                </div>
                <Link
                  href={`/properties?community=${encodeURIComponent(property.community)}`}
                  className="hidden shrink-0 items-center gap-1 text-[0.72rem] font-bold text-brand-dark hover:underline sm:inline-flex"
                >
                  {t['property.allListings']} <ArrowRight size={13} className="rtl:rotate-180" />
                </Link>
              </div>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {similar.map((item) => (
                  <PropertyCard key={item.id} property={item} />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <PublicFooter />
      <ChatWidget
        agencySlug={agency?.slug ?? ''}
        agencyName={agency?.name ?? 'PropFlow'}
        brandColor={agency?.brandColor}
        propertyId={property.id}
        propertyTitle={property.title}
        defaultOpen={ask}
      />
    </div>
  );
}
