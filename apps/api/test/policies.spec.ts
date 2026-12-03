import {
  aedToFils,
  calculateLeadScore,
  filsToAed,
  formatAed,
  renderTemplate,
} from '@propflow/shared';
import { isQuietHours } from '../src/common/utils/time';
import {
  CONFIRMATION_WINDOW_DAYS,
  VISIBILITY_CUTOFF_DAYS,
  daysSinceConfirmed,
  verificationState,
  visibilityCutoff,
} from '../src/common/utils/verification';

const NOW = new Date('2026-12-03T12:00:00.000Z');
const DAY = 86_400_000;
const daysAgo = (days: number) => new Date(NOW.getTime() - days * DAY);

describe('listing freshness policy', () => {
  test.each([
    [null, 'UNCONFIRMED'],
    [0, 'VERIFIED'],
    [CONFIRMATION_WINDOW_DAYS, 'VERIFIED'],
    [CONFIRMATION_WINDOW_DAYS + 1, 'NOT_RECENTLY_CONFIRMED'],
    [VISIBILITY_CUTOFF_DAYS, 'NOT_RECENTLY_CONFIRMED'],
    [VISIBILITY_CUTOFF_DAYS + 1, 'HIDDEN'],
  ])('last confirmed %s days ago is %s', (days, expected) => {
    expect(verificationState(days === null ? null : daysAgo(days), NOW)).toBe(expected);
  });

  it('clamps future confirmation dates to zero days', () => {
    expect(daysSinceConfirmed(new Date(NOW.getTime() + 5 * DAY), NOW)).toBe(0);
  });

  it('hides listings older than the 45-day visibility cutoff', () => {
    expect(visibilityCutoff(NOW).toISOString()).toBe(daysAgo(45).toISOString());
    expect(verificationState(daysAgo(46), NOW)).toBe('HIDDEN');
  });
});

describe('quiet hours', () => {
  const overnight = {
    quietHoursEnabled: true,
    quietHoursStart: '22:00',
    quietHoursEnd: '07:00',
  };

  it('is disabled when the agency has not opted in', () => {
    expect(isQuietHours({ ...overnight, quietHoursEnabled: false }, 'Asia/Dubai', NOW)).toBe(
      false,
    );
  });

  it('covers the evening and early morning across midnight', () => {
    // 23:00 Dubai (UTC+4)
    expect(isQuietHours(overnight, 'Asia/Dubai', new Date('2026-12-03T19:00:00Z'))).toBe(true);
    // 06:30 Dubai
    expect(isQuietHours(overnight, 'Asia/Dubai', new Date('2026-12-03T02:30:00Z'))).toBe(true);
    // 12:00 Dubai
    expect(isQuietHours(overnight, 'Asia/Dubai', new Date('2026-12-03T08:00:00Z'))).toBe(false);
  });

  it('handles a same-day quiet window', () => {
    const daytime = {
      quietHoursEnabled: true,
      quietHoursStart: '09:00',
      quietHoursEnd: '17:00',
    };
    expect(isQuietHours(daytime, 'Asia/Dubai', new Date('2026-12-03T06:00:00Z'))).toBe(true);
    expect(isQuietHours(daytime, 'Asia/Dubai', new Date('2026-12-03T14:00:00Z'))).toBe(false);
  });
});

describe('lead scoring', () => {
  it('caps a fully qualified lead at 100 and marks it hot', () => {
    const result = calculateLeadScore({
      budgetMatchesListing: true,
      timeline: 'IMMEDIATE',
      financing: 'CASH',
      viewingRequested: true,
      hasContactDetails: true,
      repeatedEngagement: true,
      intentKnown: true,
    });
    expect(result.score).toBe(100);
    expect(result.temperature).toBe('HOT');
    expect(result.reasons.some((reason) => reason.label === 'Cash buyer')).toBe(true);
  });

  it('marks a vague inquiry as cold and never returns a negative score', () => {
    const result = calculateLeadScore({ vagueIntent: true });
    expect(result.score).toBe(5);
    expect(result.temperature).toBe('COLD');
  });
});

describe('AED formatting', () => {
  it('treats prices as fils and round-trips them', () => {
    const fils = aedToFils(2_450_000);
    expect(fils).toBe(245_000_000n);
    expect(filsToAed(fils)).toBe(2_450_000);
    expect(formatAed(fils).replace(/\u00a0/g, ' ')).toBe('AED 2,450,000');
  });

  it('formats compact prices', () => {
    expect(formatAed(aedToFils(18_500_000), true)).toBe('AED 18.5M');
  });
});

describe('follow-up templates', () => {
  it('replaces known tokens and drops unknown ones', () => {
    expect(
      renderTemplate('Hi {{firstName}}, is {{propertyTitle}} still free? {{missing}}', {
        firstName: 'Aisha',
        propertyTitle: 'Marina Heights',
      }),
    ).toBe('Hi Aisha, is Marina Heights still free? ');
  });
});
