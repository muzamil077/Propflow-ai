'use client';

import Link from 'next/link';
import { MapPin } from 'lucide-react';
import { formatAed } from '@/lib/format';
import type { Property } from '@/lib/types';

const AREAS = [
  { name: 'Dubai Marina', lat: 25.077, lng: 55.14 },
  { name: 'JLT', lat: 25.069, lng: 55.139 },
  { name: 'Palm Jumeirah', lat: 25.112, lng: 55.138 },
  { name: 'Downtown Dubai', lat: 25.197, lng: 55.274 },
  { name: 'Business Bay', lat: 25.185, lng: 55.263 },
  { name: 'Dubai Hills', lat: 25.11, lng: 55.245 },
];

const BOUNDS = { minLat: 24.98, maxLat: 25.32, minLng: 55.05, maxLng: 55.4 };

function project(lat: number, lng: number) {
  const x = ((lng - BOUNDS.minLng) / (BOUNDS.maxLng - BOUNDS.minLng)) * 100;
  const y = (1 - (lat - BOUNDS.minLat) / (BOUNDS.maxLat - BOUNDS.minLat)) * 100;
  return {
    left: Math.min(94, Math.max(5, x)),
    top: Math.min(90, Math.max(6, y)),
  };
}

export function PropertyMap({ properties }: { properties: Property[] }) {
  return (
    <div className="card overflow-hidden">
      <div className="relative h-[540px] overflow-hidden bg-[#e9efe9]">
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <rect width="100" height="100" fill="#eef2ec" />
          <path
            d="M0 0 H100 V50 C86 56 82 62 74 63 C64 64 60 70 52 74 C44 78 38 76 32 82 C26 88 20 90 12 100 H0 Z"
            fill="#dfe9e0"
          />
          <path
            d="M0 0 H100 V46 C88 51 84 57 76 58 C66 59 61 66 53 70 C45 74 39 72 33 78 C27 84 21 86 13 96 H0 Z"
            fill="none"
            stroke="#c3d5c8"
            strokeWidth="0.5"
          />
          <path d="M18 100 C24 86 30 80 34 72 C38 64 35 56 40 48" fill="none" stroke="#cbd9cd" strokeWidth="0.6" strokeDasharray="1.5 1.5" />
          <path d="M0 78 H100" stroke="#d5e1d6" strokeWidth="0.3" />
          <path d="M0 58 H100" stroke="#d5e1d6" strokeWidth="0.3" />
          <path d="M30 0 V100" stroke="#d5e1d6" strokeWidth="0.3" />
          <path d="M62 0 V100" stroke="#d5e1d6" strokeWidth="0.3" />
          {/* Palm Jumeirah silhouette */}
          <g transform="translate(53 31) scale(1.2)" fill="#d3e3d5" stroke="#b9cfbd" strokeWidth="0.4">
            <circle r="4.4" />
            <rect x="-0.5" y="4" width="1" height="4" />
            <rect x="-4.2" y="6.6" width="8.4" height="1" rx="0.5" />
          </g>
        </svg>

        {AREAS.map((area) => {
          const pos = project(area.lat, area.lng);
          return (
            <span
              key={area.name}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/70 px-2 py-0.5 text-[0.58rem] font-semibold text-ink-muted backdrop-blur"
              style={{ left: `${pos.left}%`, top: `${pos.top}%` }}
            >
              {area.name}
            </span>
          );
        })}

        {properties.map((property, index) => {
          if (property.latitude == null || property.longitude == null) return null;
          const pos = project(property.latitude + (index % 3) * 0.0015, property.longitude + (index % 2) * 0.0015);
          return (
            <Link
              key={property.id}
              href={`/properties/${property.id}`}
              className="group absolute z-10 -translate-x-1/2 -translate-y-full"
              style={{ left: `${pos.left}%`, top: `${pos.top}%` }}
              title={property.title}
            >
              <span className="flex items-center gap-1 whitespace-nowrap rounded-full bg-ink px-2.5 py-1 text-[0.62rem] font-bold text-white shadow-lift ring-2 ring-white transition-colors group-hover:bg-brand">
                <MapPin size={10} /> {formatAed(property.priceMinor, true)}
              </span>
              <span className="mx-auto block h-2 w-2 -translate-y-[3px] rotate-45 bg-ink transition-colors group-hover:bg-brand" />
            </Link>
          );
        })}

        <div className="absolute inset-x-3 bottom-3 rounded-xl border border-line bg-white/95 px-3 py-2 text-[0.65rem] text-ink-muted shadow-soft backdrop-blur">
          Map is indicative. Confirm the exact building and view with the agent before you book.
        </div>
      </div>
    </div>
  );
}
