'use client';

import Link from 'next/link';
import {
  BadgeCheck,
  Bath,
  BedDouble,
  Building2,
  Mail,
  MapPin,
  Maximize2,
  MessageCircle,
  Phone,
  Star,
} from 'lucide-react';
import type { Property } from '@/lib/types';
import { price } from '@/lib/format';
import { useI18n } from './language';
import { FavoriteButton } from './buyer/favorite-button';

export function PropertyCard({ property }: { property: Property }) {
  const { t } = useI18n();
  const image = property.images?.[0]?.url ?? '/images/properties/marina-living.jpg';
  const verified = property.verified ?? property.verification === 'VERIFIED';
  const stale = property.verification === 'NOT_RECENTLY_CONFIRMED';
  const phone = property.agency?.phone;
  const email = property.agency?.email;
  const subject = encodeURIComponent(`Enquiry: ${property.reference} — ${property.title}`);
  const body = encodeURIComponent(
    `Hello ${property.agency?.name ?? ''},\n\nI would like to know more about ${property.title} (${property.reference}) in ${property.community}.\n\nThank you.`,
  );

  return (
    <article className="card card-lift group flex flex-col overflow-hidden">
      <div className="relative">
        <Link href={`/properties/${property.id}`} className="relative block aspect-[4/3] overflow-hidden bg-sand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image}
            alt={property.images?.[0]?.alt ?? property.title}
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
          />
          <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
            <div className="flex flex-wrap gap-1.5">
              <span
                className={`badge ${
                  property.purpose === 'RENT' ? 'bg-ink text-white' : 'bg-brand text-white'
                }`}
              >
                {property.purpose === 'RENT' ? t['nav.rent'] : t['nav.buy']}
              </span>
              {verified && (
                <span className="badge bg-white/95 text-brand-dark shadow-sm">
                  <BadgeCheck size={11} /> {t['featured.verified']}
                </span>
              )}
              {stale && (
                <span className="badge bg-amber-50 text-amber-700 shadow-sm">
                  {t['property.notRecent']}
                </span>
              )}
              {property.featured && (
                <span className="badge bg-amber-400 text-ink shadow-sm">
                  <Star size={10} className="fill-ink" /> Featured
                </span>
              )}
              {property.isNewProject && (
                <span className="badge bg-white/95 text-ink shadow-sm">New project</span>
              )}
            </div>
            {property.furnished && (
              <span className="badge bg-white/95 text-ink shadow-sm">Furnished</span>
            )}
          </div>
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/80 to-transparent px-3 pb-2.5 pt-8">
            <p className="pe-9 text-lg font-extrabold tracking-tight text-white">
              {price(property.priceMinor)}
              {property.purpose === 'RENT' && (
                <span className="ms-1 text-[0.65rem] font-medium text-white/70">/ year</span>
              )}
            </p>
          </div>
        </Link>
        <FavoriteButton
          propertyId={property.id}
          className="absolute bottom-2.5 end-2.5 z-10"
        />
      </div>

      <div className="flex flex-1 flex-col p-4">
        <Link href={`/properties/${property.id}`} className="group/title">
          <h3 className="line-clamp-2 text-[0.9rem] font-bold leading-snug text-ink group-hover/title:text-brand-dark">
            {property.title}
          </h3>
        </Link>
        <p className="mt-1.5 flex items-center gap-1 text-[0.7rem] text-ink-muted">
          <MapPin size={11} className="shrink-0 text-brand" />
          <span className="truncate">{property.community}</span>
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-y border-line/70 py-2.5 text-[0.7rem] text-ink-soft">
          <span className="inline-flex items-center gap-1.5">
            <BedDouble size={13} className="text-ink-muted" />
            {property.bedrooms === 0 ? 'Studio' : `${property.bedrooms} ${t['featured.beds']}`}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Bath size={13} className="text-ink-muted" />
            {property.bathrooms} {t['featured.baths']}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Maximize2 size={13} className="text-ink-muted" />
            {new Intl.NumberFormat('en-AE').format(property.sizeSqft)} {t['featured.sqft']}
          </span>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="flex items-center gap-1 truncate text-[0.68rem] font-semibold text-ink">
              <Building2 size={11} className="shrink-0 text-ink-muted" />
              {property.agency?.name ?? 'PropFlow agency'}
            </p>
            {property.agent?.name && (
              <p className="truncate text-[0.62rem] text-ink-muted">{property.agent.name}</p>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {phone && (
              <a
                href={`tel:${phone.replace(/\s/g, '')}`}
                className="grid h-7 w-7 place-items-center rounded-full border border-line text-ink-muted transition-colors hover:border-brand/40 hover:text-brand-dark"
                aria-label={`${t['featured.call']} ${property.agency?.name ?? ''}`}
                title={t['featured.call']}
              >
                <Phone size={12} />
              </a>
            )}
            {email && (
              <a
                href={`mailto:${email}?subject=${subject}&body=${body}`}
                className="grid h-7 w-7 place-items-center rounded-full border border-line text-ink-muted transition-colors hover:border-brand/40 hover:text-brand-dark"
                aria-label={t['featured.email']}
                title={t['featured.email']}
              >
                <Mail size={12} />
              </a>
            )}
            <Link
              href={`/properties/${property.id}?ask=1`}
              className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2.5 py-1.5 text-[0.65rem] font-bold text-brand-dark transition-colors hover:bg-brand hover:text-white"
              title={t['featured.ask']}
            >
              <MessageCircle size={11} /> {t['featured.ask']}
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
