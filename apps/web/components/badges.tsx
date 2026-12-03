import { Flame, Snowflake, Sun } from 'lucide-react';
import { LEAD_STATUS_LABELS } from '@propflow/shared';
import type { LeadStatus } from '@propflow/shared';
import { initials } from '@/lib/format';

const STATUS_STYLES: Record<string, string> = {
  NEW: 'bg-sky-50 text-sky-700 ring-sky-600/15',
  QUALIFYING: 'bg-amber-50 text-amber-800 ring-amber-600/15',
  QUALIFIED: 'bg-brand-soft text-brand-dark ring-brand/20',
  VIEWING_OFFERED: 'bg-indigo-50 text-indigo-700 ring-indigo-600/15',
  VIEWING_BOOKED: 'bg-brand-soft text-brand-dark ring-brand/20',
  HANDED_OVER: 'bg-orange-50 text-orange-700 ring-orange-600/15',
  NURTURING: 'bg-violet-50 text-violet-700 ring-violet-600/15',
  NEGOTIATING: 'bg-amber-50 text-amber-800 ring-amber-600/15',
  WON: 'bg-brand text-white ring-brand',
  LOST: 'bg-slate-100 text-slate-600 ring-slate-500/15',
  OPTED_OUT: 'bg-red-50 text-red-700 ring-red-600/15',
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`badge ring-1 ring-inset ${STATUS_STYLES[status] ?? 'bg-slate-100 text-slate-600 ring-slate-500/15'}`}
    >
      {LEAD_STATUS_LABELS[status as LeadStatus] ?? status.replaceAll('_', ' ').toLowerCase()}
    </span>
  );
}

const PROPERTY_STATUS_STYLES: Record<string, string> = {
  AVAILABLE: 'bg-brand-soft text-brand-dark ring-brand/20',
  RESERVED: 'bg-amber-50 text-amber-800 ring-amber-600/15',
  DRAFT: 'bg-slate-100 text-slate-600 ring-slate-500/15',
  SOLD: 'bg-ink text-white ring-ink',
  RENTED: 'bg-ink text-white ring-ink',
  ARCHIVED: 'bg-slate-100 text-slate-500 ring-slate-500/15',
};

export function PropertyStatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`badge ring-1 ring-inset ${PROPERTY_STATUS_STYLES[status] ?? 'bg-slate-100 text-slate-600 ring-slate-500/15'}`}
    >
      {status.toLowerCase()}
    </span>
  );
}

export function TemperatureBadge({
  temperature,
  score,
  showScore = true,
}: {
  temperature: 'HOT' | 'WARM' | 'COLD' | string;
  score?: number;
  showScore?: boolean;
}) {
  const config =
    temperature === 'HOT'
      ? { className: 'bg-red-50 text-red-700 ring-red-600/15', Icon: Flame }
      : temperature === 'WARM'
        ? { className: 'bg-amber-50 text-amber-800 ring-amber-600/15', Icon: Sun }
        : { className: 'bg-sky-50 text-sky-700 ring-sky-600/15', Icon: Snowflake };

  return (
    <span className={`badge ring-1 ring-inset ${config.className}`}>
      <config.Icon size={11} strokeWidth={2.4} />
      {temperature.toLowerCase()}
      {showScore && score !== undefined ? ` · ${score}` : ''}
    </span>
  );
}

export function ModeBadge({ mode }: { mode: string }) {
  if (mode === 'HUMAN') {
    return <span className="badge bg-orange-50 text-orange-700 ring-1 ring-inset ring-orange-600/15">Agent live</span>;
  }
  if (mode === 'CLOSED') {
    return <span className="badge bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-500/15">Closed</span>;
  }
  return <span className="badge bg-brand-soft text-brand-dark ring-1 ring-inset ring-brand/20">AI handling</span>;
}

export function Avatar({
  name,
  src,
  size = 32,
  className = '',
}: {
  name: string;
  src?: string | null;
  size?: number;
  className?: string;
}) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={name}
      width={size}
      height={size}
      className={`shrink-0 rounded-full object-cover ring-2 ring-white ${className}`}
      style={{ width: size, height: size }}
    />
  ) : (
    <span
      className={`grid shrink-0 place-items-center rounded-full bg-ink font-bold text-white ring-2 ring-white ${className}`}
      style={{ width: size, height: size, fontSize: size * 0.34 }}
    >
      {initials(name)}
    </span>
  );
}

export function ScoreRing({
  score,
  size = 44,
  label = true,
}: {
  score: number;
  size?: number;
  label?: boolean;
}) {
  const radius = (size - 6) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, score)) / 100) * circumference;
  const color = score >= 70 ? '#d97706' : score >= 45 ? '#b7791f' : '#0284c7';

  return (
    <span className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#eeeae1" strokeWidth="4" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      {label && (
        <span className="absolute text-[0.66rem] font-extrabold text-ink" style={{ fontSize: size * 0.24 }}>
          {score}
        </span>
      )}
    </span>
  );
}
