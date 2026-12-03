import Link from 'next/link';

export function Logo({
  light = false,
  href = '/',
  compact = false,
}: {
  light?: boolean;
  href?: string;
  compact?: boolean;
}) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5" aria-label="PropFlow AI home">
      <span className="relative grid h-9 w-9 place-items-center rounded-[11px] bg-brand text-white shadow-[0_6px_16px_rgba(14,159,110,0.28)]">
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M4 11.2 12 4l8 7.2"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M6.6 10.4v8.2c0 .6.5 1.1 1.1 1.1h8.6c.6 0 1.1-.5 1.1-1.1v-8.2"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <path
            d="M9.7 16.2h4.6"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        </svg>
      </span>
      {!compact && (
        <span className="flex items-baseline gap-1.5">
          <span
            className={`text-[1.18rem] font-bold tracking-[-0.045em] ${light ? 'text-white' : 'text-ink'}`}
          >
            propflow
          </span>
          <span
            className={`rounded-[5px] px-1.5 py-0.5 text-[0.55rem] font-extrabold tracking-[0.12em] ${
              light ? 'bg-white/15 text-white' : 'bg-brand-soft text-brand-dark'
            }`}
          >
            AI
          </span>
        </span>
      )}
    </Link>
  );
}
