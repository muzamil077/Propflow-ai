import { formatAed } from '@propflow/shared';

export { formatAed };

const DATE_TIME = new Intl.DateTimeFormat('en-AE', {
  timeZone: 'Asia/Dubai',
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});

const DATE = new Intl.DateTimeFormat('en-AE', {
  timeZone: 'Asia/Dubai',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const DATE_SHORT = new Intl.DateTimeFormat('en-AE', {
  timeZone: 'Asia/Dubai',
  day: 'numeric',
  month: 'short',
});

const TIME = new Intl.DateTimeFormat('en-AE', {
  timeZone: 'Asia/Dubai',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});

export function formatDateTime(value?: string | Date | null): string {
  if (!value) return '—';
  return DATE_TIME.format(new Date(value));
}

export function formatDate(value?: string | Date | null): string {
  if (!value) return '—';
  return DATE.format(new Date(value));
}

export function formatDateShort(value?: string | Date | null): string {
  if (!value) return '—';
  return DATE_SHORT.format(new Date(value));
}

export function formatTime(value?: string | Date | null): string {
  if (!value) return '—';
  return TIME.format(new Date(value));
}

export function timeAgo(value?: string | Date | null): string {
  if (!value) return '—';
  const diff = Date.now() - new Date(value).getTime();
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  const weeks = Math.round(days / 7);
  if (weeks < 5) return `${weeks}w ago`;
  return formatDateShort(value);
}

export function relativeToNow(value: string): string {
  const diff = new Date(value).getTime() - Date.now();
  const minutes = Math.round(diff / 60000);
  if (minutes < 0) return timeAgo(value);
  if (minutes < 60) return `in ${minutes}m`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `in ${hours}h`;
  const days = Math.round(hours / 24);
  if (days < 7) return `in ${days}d`;
  return formatDateShort(value);
}

export function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export function price(valueMinor: string | number | bigint): string {
  return formatAed(valueMinor);
}

export function priceShort(valueMinor: string | number | bigint): string {
  return formatAed(valueMinor, true);
}

export function number(value: number): string {
  return new Intl.NumberFormat('en-AE').format(value);
}

export function scoreTone(score: number): 'hot' | 'warm' | 'cold' {
  if (score >= 70) return 'hot';
  if (score >= 45) return 'warm';
  return 'cold';
}

export function sourceLabel(source: string): string {
  const labels: Record<string, string> = {
    WEBSITE_CHAT: 'AI chat',
    WEBSITE_FORM: 'Website form',
    REFERRAL: 'Referral',
    PORTAL: 'Portal',
    SOCIAL: 'Social',
    PHONE: 'Phone',
    WALK_IN: 'Walk-in',
    CSV: 'CSV import',
  };
  return labels[source] ?? source;
}
