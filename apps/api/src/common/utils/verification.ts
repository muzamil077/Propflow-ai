// Listing freshness policy, kept in one place so the public site, the AI tools
// and the agency dashboard can never disagree about whether a home is verified.
export const CONFIRMATION_WINDOW_DAYS = 30;
export const VISIBILITY_GRACE_DAYS = 15;
export const VISIBILITY_CUTOFF_DAYS = CONFIRMATION_WINDOW_DAYS + VISIBILITY_GRACE_DAYS;

const DAY_MS = 24 * 60 * 60 * 1000;

export type VerificationState =
  | 'UNCONFIRMED'
  | 'VERIFIED'
  | 'NOT_RECENTLY_CONFIRMED'
  | 'HIDDEN';

export function daysSinceConfirmed(
  lastConfirmedAt: Date | string | null | undefined,
  now: Date = new Date(),
): number | null {
  if (!lastConfirmedAt) return null;
  return Math.max(
    0,
    Math.floor((now.getTime() - new Date(lastConfirmedAt).getTime()) / DAY_MS),
  );
}

export function verificationState(
  lastConfirmedAt: Date | string | null | undefined,
  now: Date = new Date(),
): VerificationState {
  const days = daysSinceConfirmed(lastConfirmedAt, now);
  if (days === null) return 'UNCONFIRMED';
  if (days <= CONFIRMATION_WINDOW_DAYS) return 'VERIFIED';
  if (days <= VISIBILITY_CUTOFF_DAYS) return 'NOT_RECENTLY_CONFIRMED';
  return 'HIDDEN';
}

/** The oldest lastConfirmedAt that may still appear in public search. */
export function visibilityCutoff(now: Date = new Date()): Date {
  return new Date(now.getTime() - VISIBILITY_CUTOFF_DAYS * DAY_MS);
}

/** The oldest lastConfirmedAt that still earns the verified badge. */
export function verifiedCutoff(now: Date = new Date()): Date {
  return new Date(now.getTime() - CONFIRMATION_WINDOW_DAYS * DAY_MS);
}

export function confirmationDueAt(
  lastConfirmedAt: Date | string | null | undefined,
): Date | null {
  if (!lastConfirmedAt) return null;
  return new Date(new Date(lastConfirmedAt).getTime() + CONFIRMATION_WINDOW_DAYS * DAY_MS);
}
