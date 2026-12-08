import { Building2 } from 'lucide-react';

const TONES: Record<string, string> = {
  NEW: 'bg-sky-50 text-sky-700',
  QUALIFYING: 'bg-sky-50 text-sky-700',
  QUALIFIED: 'bg-brand-soft text-brand-dark',
  VIEWING_OFFERED: 'bg-amber-50 text-amber-700',
  VIEWING_BOOKED: 'bg-amber-50 text-amber-700',
  HANDED_OVER: 'bg-violet-50 text-violet-700',
  NURTURING: 'bg-slate-100 text-slate-600',
  NEGOTIATING: 'bg-violet-50 text-violet-700',
  WON: 'bg-brand-soft text-brand-dark',
  LOST: 'bg-slate-100 text-slate-500',
  OPTED_OUT: 'bg-slate-100 text-slate-500',
  SCHEDULED: 'bg-sky-50 text-sky-700',
  CONFIRMED: 'bg-brand-soft text-brand-dark',
  COMPLETED: 'bg-slate-100 text-slate-600',
  RESCHEDULED: 'bg-amber-50 text-amber-700',
  CANCELLED: 'bg-red-50 text-red-600',
  NO_SHOW: 'bg-red-50 text-red-600',
};

const LABELS: Record<string, string> = {
  VIEWING_OFFERED: 'Viewing offered',
  VIEWING_BOOKED: 'Viewing booked',
  HANDED_OVER: 'Handed over',
  OPTED_OUT: 'Opted out',
  NO_SHOW: 'No show',
};

export function BuyerStatus({ status }: { status: string }) {
  const tone = TONES[status] ?? 'bg-slate-100 text-slate-600';
  const label =
    LABELS[status] ??
    status
      .toLowerCase()
      .replaceAll('_', ' ')
      .replace(/^\w/, (letter) => letter.toUpperCase());
  return <span className={`badge ${tone}`}>{label}</span>;
}

export function PropertyThumb({
  src,
  alt,
  className = 'h-16 w-20',
}: {
  src?: string | null;
  alt: string;
  className?: string;
}) {
  return (
    <div className={`shrink-0 overflow-hidden rounded-lg bg-sand ${className}`}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} className="h-full w-full object-cover" />
      ) : (
        <span className="grid h-full w-full place-items-center text-ink-muted/50">
          <Building2 size={20} />
        </span>
      )}
    </div>
  );
}

export function AgencyMark({
  name,
  brandColor,
  className = 'h-8 w-8 text-[0.6rem]',
}: {
  name: string;
  brandColor?: string;
  className?: string;
}) {
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-lg font-extrabold text-white ${className}`}
      style={{ backgroundColor: brandColor ?? '#0E9F6E' }}
      aria-hidden
    >
      {name
        .split(' ')
        .map((part) => part[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()}
    </span>
  );
}
