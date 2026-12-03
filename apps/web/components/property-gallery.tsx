'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, ImageOff } from 'lucide-react';
import type { PropertyImage } from '@/lib/types';

export function PropertyGallery({
  images,
  title,
}: {
  images: PropertyImage[];
  title: string;
}) {
  const [active, setActive] = useState(0);
  const list = images.length > 0 ? images : [];
  const current = list[active];

  if (!current) {
    return (
      <div className="flex aspect-[16/10] items-center justify-center rounded-2xl border border-line bg-sand text-ink-muted">
        <div className="text-center">
          <ImageOff size={26} className="mx-auto" />
          <p className="mt-2 text-xs font-medium">No photos yet</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="group relative aspect-[16/10] overflow-hidden rounded-2xl border border-line bg-sand">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={current.url}
          alt={current.alt ?? title}
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-x-0 top-0 flex items-start justify-between p-4">
          <span className="badge bg-ink/80 text-white backdrop-blur">Photo {active + 1}</span>
          <span className="badge bg-white/90 text-ink">
            {active + 1} / {list.length}
          </span>
        </div>
        {list.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => setActive((value) => (value - 1 + list.length) % list.length)}
              className="absolute left-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-ink opacity-0 shadow transition-opacity hover:bg-white group-hover:opacity-100"
              aria-label="Previous photo"
            >
              <ChevronLeft size={17} />
            </button>
            <button
              type="button"
              onClick={() => setActive((value) => (value + 1) % list.length)}
              className="absolute right-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-ink opacity-0 shadow transition-opacity hover:bg-white group-hover:opacity-100"
              aria-label="Next photo"
            >
              <ChevronRight size={17} />
            </button>
          </>
        )}
      </div>

      {list.length > 1 && (
        <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1 hide-scrollbar">
          {list.map((image, index) => (
            <button
              key={image.id ?? `${image.url}-${index}`}
              type="button"
              onClick={() => setActive(index)}
              className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 transition-colors ${
                index === active ? 'border-brand' : 'border-transparent opacity-70 hover:opacity-100'
              }`}
              aria-label={`Show photo ${index + 1}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image.url} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
