'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Bath,
  BedDouble,
  Building2,
  Heart,
  HeartOff,
  MapPin,
  Maximize2,
  Search,
  Trash2,
} from 'lucide-react';
import { api } from '@/lib/api';
import { formatDateShort, price } from '@/lib/format';
import { setFavoriteState } from '@/components/buyer/favorites-store';
import { AgencyMark } from '@/components/buyer/ui';
import { EmptyState, ErrorNote, Spinner } from '@/components/ui';
import type { BuyerFavorite } from '@/lib/types';

export default function SavedHomesPage() {
  const [items, setItems] = useState<BuyerFavorite[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api<{ items: BuyerFavorite[] }>('/buyer/favorites')
      .then((response) => {
        if (active) setItems(response.items);
      })
      .catch((caught) => {
        if (active) {
          setError(caught instanceof Error ? caught.message : 'Could not load your saved homes.');
        }
      });
    return () => {
      active = false;
    };
  }, []);

  async function remove(propertyId: string) {
    setRemoving(propertyId);
    setError(null);
    try {
      await api(`/buyer/favorites/${encodeURIComponent(propertyId)}`, { method: 'DELETE' });
      setFavoriteState(propertyId, false);
      setItems((current) => current?.filter((item) => item.propertyId !== propertyId) ?? null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not remove this home.');
    } finally {
      setRemoving(null);
    }
  }

  if (!items) {
    return (
      <div>
        {error ? (
          <ErrorNote message={error} />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((index) => (
              <div key={index} className="skeleton h-72" />
            ))}
          </div>
        )}
      </div>
    );
  }

  const available = items.filter((item) => item.available);
  const gone = items.filter((item) => !item.available);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Your shortlist</p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink">Saved homes</h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-6 text-ink-muted">
            {items.length === 0
              ? 'Homes you save from the marketplace appear here.'
              : `${available.length} available ${
                  available.length === 1 ? 'home' : 'homes'
                }${gone.length > 0 ? ` · ${gone.length} no longer available` : ''}.`}
          </p>
        </div>
        <Link href="/properties" className="btn btn-brand btn-sm">
          <Search size={14} /> Browse more homes
        </Link>
      </div>

      {error && <ErrorNote message={error} />}

      {items.length === 0 ? (
        <EmptyState
          icon={<Heart size={22} />}
          title="Your shortlist is empty"
          body="Tap the heart on any listing to keep it here. Saved homes stay private to your buyer account."
          action={
            <Link href="/properties" className="btn btn-primary btn-sm">
              Start browsing
            </Link>
          }
        />
      ) : (
        <>
          {available.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {available.map((item) => (
                <SavedHomeCard
                  key={item.id}
                  item={item}
                  removing={removing === item.propertyId}
                  onRemove={() => void remove(item.propertyId)}
                />
              ))}
            </div>
          )}

          {gone.length > 0 && (
            <section className="space-y-3 pt-2">
              <div>
                <h2 className="text-sm font-bold text-ink">No longer available</h2>
                <p className="mt-0.5 text-[0.7rem] text-ink-muted">
                  These homes were unconfirmed, sold, rented or withdrawn by the agency. Remove them
                  whenever you like.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {gone.map((item) => (
                  <SavedHomeCard
                    key={item.id}
                    item={item}
                    removing={removing === item.propertyId}
                    onRemove={() => void remove(item.propertyId)}
                  />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}

function SavedHomeCard({
  item,
  removing,
  onRemove,
}: {
  item: BuyerFavorite;
  removing: boolean;
  onRemove: () => void;
}) {
  const property = item.property;
  const image = property.images?.[0];
  const available = item.available;

  return (
    <article
      className={`card card-lift group flex flex-col overflow-hidden ${
        available ? '' : 'opacity-80'
      }`}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-sand">
        {available ? (
          <Link href={`/properties/${property.id}`} className="block h-full w-full">
            {image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={image.url}
                alt={image.alt ?? property.title}
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
              />
            ) : (
              <span className="grid h-full w-full place-items-center text-ink-muted/40">
                <Building2 size={28} />
              </span>
            )}
          </Link>
        ) : (
          <div className="h-full w-full">
            {image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={image.url}
                alt={image.alt ?? property.title}
                className="h-full w-full object-cover grayscale"
              />
            ) : (
              <span className="grid h-full w-full place-items-center text-ink-muted/40">
                <Building2 size={28} />
              </span>
            )}
          </div>
        )}

        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
          <div className="flex flex-wrap gap-1.5">
            <span
              className={`badge ${
                property.purpose === 'RENT' ? 'bg-ink text-white' : 'bg-brand text-white'
              }`}
            >
              {property.purpose === 'RENT' ? 'Rent' : 'Buy'}
            </span>
            {!available && <span className="badge bg-white/95 text-ink-muted">Unavailable</span>}
            {available && property.lastConfirmedAt && (
              <span className="badge bg-white/95 text-brand-dark shadow-sm">
                Confirmed {formatDateShort(property.lastConfirmedAt)}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onRemove}
            disabled={removing}
            className="grid h-8 w-8 place-items-center rounded-full border border-white/70 bg-white/95 text-ink-muted shadow-sm transition-colors hover:text-rose-600 disabled:cursor-wait"
            aria-label="Remove from saved homes"
            title="Remove from saved homes"
          >
            {removing ? <Spinner className="text-ink-muted" /> : <HeartOff size={14} />}
          </button>
        </div>

        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/80 to-transparent px-3 pb-2.5 pt-8">
          <p className="text-lg font-extrabold tracking-tight text-white">
            {price(property.priceMinor)}
            {property.purpose === 'RENT' && (
              <span className="ms-1 text-[0.65rem] font-medium text-white/70">/ year</span>
            )}
          </p>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        {available ? (
          <Link href={`/properties/${property.id}`} className="group/title">
            <h2 className="line-clamp-2 text-[0.9rem] font-bold leading-snug text-ink group-hover/title:text-brand-dark">
              {property.title}
            </h2>
          </Link>
        ) : (
          <h2 className="line-clamp-2 text-[0.9rem] font-bold leading-snug text-ink/70">
            {property.title}
          </h2>
        )}
        <p className="mt-1.5 flex items-center gap-1 text-[0.7rem] text-ink-muted">
          <MapPin size={11} className="shrink-0 text-brand" />
          <span className="truncate">{property.community}</span>
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-y border-line/70 py-2.5 text-[0.7rem] text-ink-soft">
          <span className="inline-flex items-center gap-1.5">
            <BedDouble size={13} className="text-ink-muted" />
            {property.bedrooms === 0 ? 'Studio' : `${property.bedrooms} beds`}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Bath size={13} className="text-ink-muted" />
            {property.bathrooms} baths
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Maximize2 size={13} className="text-ink-muted" />
            {new Intl.NumberFormat('en-AE').format(property.sizeSqft)} sqft
          </span>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <AgencyMark
              name={property.agency.name}
              brandColor={property.agency.brandColor}
              className="h-6 w-6 text-[0.5rem]"
            />
            <p className="truncate text-[0.68rem] font-semibold text-ink">
              {property.agency.name}
            </p>
          </div>
          {available ? (
            <Link
              href={`/properties/${property.id}`}
              className="shrink-0 text-[0.68rem] font-bold text-brand-dark hover:underline"
            >
              View home
            </Link>
          ) : (
            <span className="shrink-0 text-[0.62rem] font-semibold text-ink-muted">
              Removed by agency
            </span>
          )}
        </div>

        {!available && (
          <button
            type="button"
            onClick={onRemove}
            disabled={removing}
            className="btn btn-ghost btn-sm mt-3 w-full !text-rose-600"
          >
            <Trash2 size={13} /> Remove from shortlist
          </button>
        )}
      </div>
    </article>
  );
}
