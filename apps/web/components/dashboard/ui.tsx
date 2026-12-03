import type { ReactNode } from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';

export function StatCard({
  label,
  value,
  hint,
  icon,
  trend,
  tone = 'default',
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  icon?: ReactNode;
  trend?: number;
  tone?: 'default' | 'brand' | 'ink' | 'amber' | 'red';
}) {
  const iconTone =
    tone === 'brand'
      ? 'bg-brand-soft text-brand-dark'
      : tone === 'ink'
        ? 'bg-ink text-white'
        : tone === 'amber'
          ? 'bg-amber-50 text-amber-700'
          : tone === 'red'
            ? 'bg-red-50 text-red-700'
            : 'bg-sand text-ink';

  return (
    <div className="card p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[0.68rem] font-bold uppercase tracking-[0.1em] text-ink-muted">{label}</p>
        {icon && (
          <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${iconTone}`}>
            {icon}
          </span>
        )}
      </div>
      <p className="mt-2 text-2xl font-extrabold leading-none tracking-tight text-ink sm:text-[1.7rem]">
        {value}
      </p>
      <div className="mt-2 flex items-center gap-2">
        {trend !== undefined && (
          <span
            className={`flex items-center gap-0.5 text-[0.66rem] font-bold ${
              trend >= 0 ? 'text-brand-dark' : 'text-red-600'
            }`}
          >
            {trend >= 0 ? <ArrowUpRight size={11} /> : <ArrowDownRight size={11} />}
            {Math.abs(trend)}%
          </span>
        )}
        {hint && <p className="text-[0.66rem] text-ink-muted">{hint}</p>}
      </div>
    </div>
  );
}

export function SectionCard({
  title,
  description,
  action,
  children,
  className = '',
  bodyClassName = 'p-4 sm:p-5',
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={`card overflow-hidden ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-3 border-b border-line/70 px-4 py-3.5 sm:px-5">
          <div>
            {title && <h2 className="text-[0.9rem] font-bold text-ink">{title}</h2>}
            {description && <p className="mt-0.5 text-[0.7rem] text-ink-muted">{description}</p>}
          </div>
          {action}
        </div>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

export function ProgressBar({
  value,
  max = 100,
  tone = 'brand',
  className = '',
}: {
  value: number;
  max?: number;
  tone?: 'brand' | 'ink' | 'amber';
  className?: string;
}) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  const color =
    tone === 'ink' ? 'bg-ink' : tone === 'amber' ? 'bg-amber-500' : 'bg-brand';
  return (
    <div className={`h-1.5 overflow-hidden rounded-full bg-sand ${className}`}>
      <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Tabs({
  tabs,
  active,
  onChange,
}: {
  tabs: Array<{ key: string; label: string; count?: number }>;
  active: string;
  onChange: (key: string) => void;
}) {
  return (
    <div className="flex gap-1 overflow-x-auto rounded-xl border border-line bg-white p-1 hide-scrollbar">
      {tabs.map((tab) => (
        <button
          key={tab.key}
          type="button"
          onClick={() => onChange(tab.key)}
          className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-[0.75rem] font-semibold transition-colors ${
            active === tab.key
              ? 'bg-ink text-white'
              : 'text-ink-muted hover:bg-cream hover:text-ink'
          }`}
        >
          {tab.label}
          {tab.count !== undefined && (
            <span
              className={`rounded-full px-1.5 py-0.5 text-[0.6rem] font-bold ${
                active === tab.key ? 'bg-white/15 text-white' : 'bg-sand text-ink-muted'
              }`}
            >
              {tab.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
