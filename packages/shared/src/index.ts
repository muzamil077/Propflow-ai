// ─────────────────────────────────────────────────────────────────────────────
// PropFlow AI — shared domain constants, types, scoring rules and formatters.
// This package is safe to import from both the NestJS API and the Next.js app.
// ─────────────────────────────────────────────────────────────────────────────

export const ROLES = ['PLATFORM_ADMIN', 'AGENCY_OWNER', 'MANAGER', 'AGENT', 'CLIENT'] as const;
export type Role = (typeof ROLES)[number];

/** Roles that can belong to an agency team. Buyers and platform admins are separate. */
export const TEAM_ROLES = ['AGENCY_OWNER', 'MANAGER', 'AGENT'] as const;
export type TeamRole = (typeof TEAM_ROLES)[number];

export const AGENCY_STATUSES = ['PENDING', 'APPROVED', 'SUSPENDED', 'REJECTED'] as const;
export type AgencyStatus = (typeof AGENCY_STATUSES)[number];

export const PLANS = ['TRIAL', 'STARTER', 'PROFESSIONAL', 'ENTERPRISE'] as const;
export type Plan = (typeof PLANS)[number];

export const PROPERTY_PURPOSES = ['SALE', 'RENT'] as const;
export type PropertyPurpose = (typeof PROPERTY_PURPOSES)[number];

export const PROPERTY_TYPES = [
  'APARTMENT',
  'VILLA',
  'TOWNHOUSE',
  'PENTHOUSE',
  'STUDIO',
  'OFFICE',
  'LAND',
] as const;
export type PropertyType = (typeof PROPERTY_TYPES)[number];

export const PROPERTY_STATUSES = [
  'DRAFT',
  'AVAILABLE',
  'RESERVED',
  'SOLD',
  'RENTED',
  'ARCHIVED',
] as const;
export type PropertyStatus = (typeof PROPERTY_STATUSES)[number];

export const LEAD_STATUSES = [
  'NEW',
  'QUALIFYING',
  'QUALIFIED',
  'VIEWING_OFFERED',
  'VIEWING_BOOKED',
  'HANDED_OVER',
  'NURTURING',
  'NEGOTIATING',
  'WON',
  'LOST',
  'OPTED_OUT',
] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const LEAD_INTENTS = ['BUY', 'RENT', 'INVEST', 'UNKNOWN'] as const;
export type LeadIntent = (typeof LEAD_INTENTS)[number];

export const LEAD_TEMPERATURES = ['HOT', 'WARM', 'COLD'] as const;
export type LeadTemperature = (typeof LEAD_TEMPERATURES)[number];

export const TIMELINES = [
  'IMMEDIATE',
  'ONE_TO_THREE_MONTHS',
  'THREE_TO_SIX_MONTHS',
  'SIX_PLUS_MONTHS',
  'UNKNOWN',
] as const;
export type Timeline = (typeof TIMELINES)[number];

export const FINANCING_STATUSES = [
  'CASH',
  'MORTGAGE_APPROVED',
  'MORTGAGE_PRE_APPROVED',
  'NEEDS_MORTGAGE',
  'UNDECIDED',
] as const;
export type Financing = (typeof FINANCING_STATUSES)[number];

export const VIEWING_STATUSES = [
  'SCHEDULED',
  'CONFIRMED',
  'COMPLETED',
  'NO_SHOW',
  'CANCELLED',
  'RESCHEDULED',
] as const;
export type ViewingStatus = (typeof VIEWING_STATUSES)[number];

export const FOLLOW_UP_STATUSES = ['ACTIVE', 'PAUSED', 'COMPLETED', 'STOPPED'] as const;
export type FollowUpStatus = (typeof FOLLOW_UP_STATUSES)[number];

export const CHANNELS = ['EMAIL', 'WHATSAPP', 'SMS', 'IN_APP'] as const;
export type Channel = (typeof CHANNELS)[number];

export const LEAD_SOURCES = [
  'WEBSITE_CHAT',
  'WEBSITE_FORM',
  'REFERRAL',
  'PORTAL',
  'SOCIAL',
  'PHONE',
  'WALK_IN',
  'CSV',
] as const;
export type LeadSource = (typeof LEAD_SOURCES)[number];

export const NOTIFICATION_TYPES = [
  'NEW_LEAD',
  'HOT_LEAD',
  'VIEWING_BOOKED',
  'VIEWING_REMINDER',
  'VIEWING_CANCELLED',
  'HANDOVER',
  'FOLLOW_UP',
  'SYSTEM',
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export const CONVERSATION_MODES = ['AI', 'HUMAN', 'CLOSED'] as const;
export type ConversationMode = (typeof CONVERSATION_MODES)[number];

export const MESSAGE_ROLES = ['USER', 'ASSISTANT', 'AGENT', 'SYSTEM'] as const;
export type MessageRole = (typeof MESSAGE_ROLES)[number];

export const KNOWLEDGE_STATUSES = ['DRAFT', 'APPROVED', 'ARCHIVED'] as const;
export type KnowledgeStatus = (typeof KNOWLEDGE_STATUSES)[number];

export const EMAIL_STATUSES = ['QUEUED', 'SENT', 'FAILED', 'DELIVERED', 'OPENED'] as const;
export type EmailStatus = (typeof EMAIL_STATUSES)[number];

export const VIEWING_REMINDER_TYPES = ['H24', 'H2'] as const;
export type ViewingReminderType = (typeof VIEWING_REMINDER_TYPES)[number];

// ── Labels ───────────────────────────────────────────────────────────────────

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  NEW: 'New',
  QUALIFYING: 'Qualifying',
  QUALIFIED: 'Qualified',
  VIEWING_OFFERED: 'Viewing offered',
  VIEWING_BOOKED: 'Viewing booked',
  HANDED_OVER: 'Handed over',
  NURTURING: 'Nurturing',
  NEGOTIATING: 'Negotiating',
  WON: 'Won',
  LOST: 'Lost',
  OPTED_OUT: 'Opted out',
};

export const TIMELINE_LABELS: Record<Timeline, string> = {
  IMMEDIATE: 'Within 30 days',
  ONE_TO_THREE_MONTHS: '1–3 months',
  THREE_TO_SIX_MONTHS: '3–6 months',
  SIX_PLUS_MONTHS: '6+ months',
  UNKNOWN: 'Not sure yet',
};

export const FINANCING_LABELS: Record<Financing, string> = {
  CASH: 'Cash',
  MORTGAGE_APPROVED: 'Mortgage approved',
  MORTGAGE_PRE_APPROVED: 'Pre-approved',
  NEEDS_MORTGAGE: 'Needs mortgage',
  UNDECIDED: 'Undecided',
};

export const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  APARTMENT: 'Apartment',
  VILLA: 'Villa',
  TOWNHOUSE: 'Townhouse',
  PENTHOUSE: 'Penthouse',
  STUDIO: 'Studio',
  OFFICE: 'Office',
  LAND: 'Land',
};

export const PURPOSE_LABELS: Record<PropertyPurpose, string> = {
  SALE: 'For sale',
  RENT: 'For rent',
};

export const PROPERTY_STATUS_LABELS: Record<PropertyStatus, string> = {
  DRAFT: 'Draft',
  AVAILABLE: 'Available',
  RESERVED: 'Reserved',
  SOLD: 'Sold',
  RENTED: 'Rented',
  ARCHIVED: 'Archived',
};

export const VIEWING_STATUS_LABELS: Record<ViewingStatus, string> = {
  SCHEDULED: 'Scheduled',
  CONFIRMED: 'Confirmed',
  COMPLETED: 'Completed',
  NO_SHOW: 'No show',
  CANCELLED: 'Cancelled',
  RESCHEDULED: 'Rescheduled',
};

// ── Lead scoring ─────────────────────────────────────────────────────────────
// Deliberately transparent and rule-based. No protected traits are ever used.

export interface LeadScoreInput {
  budgetMatchesListing?: boolean;
  timeline?: Timeline | null;
  financing?: Financing | null;
  viewingRequested?: boolean;
  hasContactDetails?: boolean;
  vagueIntent?: boolean;
  repeatedEngagement?: boolean;
  intentKnown?: boolean;
}

export interface ScoreReason {
  label: string;
  points: number;
}

export interface LeadScoreResult {
  score: number;
  temperature: LeadTemperature;
  reasons: ScoreReason[];
}

export const SCORE_WEIGHTS = {
  budgetMatch: 20,
  timelineImmediate: 20,
  timelineOneToThree: 12,
  timelineThreeToSix: 6,
  financingCash: 15,
  financingApproved: 12,
  financingPreApproved: 8,
  financingNeedsMortgage: 3,
  viewingRequested: 15,
  contactDetails: 10,
  intentKnown: 5,
  repeatedEngagement: 5,
  vagueIntent: -15,
  base: 20,
} as const;

export function calculateLeadScore(input: LeadScoreInput): LeadScoreResult {
  const reasons: ScoreReason[] = [];
  let score = SCORE_WEIGHTS.base;
  reasons.push({ label: 'New inquiry', points: SCORE_WEIGHTS.base });

  if (input.budgetMatchesListing) {
    score += SCORE_WEIGHTS.budgetMatch;
    reasons.push({ label: 'Budget matches available listings', points: SCORE_WEIGHTS.budgetMatch });
  }
  if (input.intentKnown) {
    score += SCORE_WEIGHTS.intentKnown;
    reasons.push({ label: 'Buy or rent intent confirmed', points: SCORE_WEIGHTS.intentKnown });
  }

  switch (input.timeline) {
    case 'IMMEDIATE':
      score += SCORE_WEIGHTS.timelineImmediate;
      reasons.push({
        label: 'Wants to move within 30 days',
        points: SCORE_WEIGHTS.timelineImmediate,
      });
      break;
    case 'ONE_TO_THREE_MONTHS':
      score += SCORE_WEIGHTS.timelineOneToThree;
      reasons.push({
        label: 'Plans to move in 1–3 months',
        points: SCORE_WEIGHTS.timelineOneToThree,
      });
      break;
    case 'THREE_TO_SIX_MONTHS':
      score += SCORE_WEIGHTS.timelineThreeToSix;
      reasons.push({
        label: 'Plans to move in 3–6 months',
        points: SCORE_WEIGHTS.timelineThreeToSix,
      });
      break;
    default:
      break;
  }

  switch (input.financing) {
    case 'CASH':
      score += SCORE_WEIGHTS.financingCash;
      reasons.push({ label: 'Cash buyer', points: SCORE_WEIGHTS.financingCash });
      break;
    case 'MORTGAGE_APPROVED':
      score += SCORE_WEIGHTS.financingApproved;
      reasons.push({ label: 'Mortgage approved', points: SCORE_WEIGHTS.financingApproved });
      break;
    case 'MORTGAGE_PRE_APPROVED':
      score += SCORE_WEIGHTS.financingPreApproved;
      reasons.push({ label: 'Mortgage pre-approved', points: SCORE_WEIGHTS.financingPreApproved });
      break;
    case 'NEEDS_MORTGAGE':
      score += SCORE_WEIGHTS.financingNeedsMortgage;
      reasons.push({ label: 'Needs mortgage guidance', points: SCORE_WEIGHTS.financingNeedsMortgage });
      break;
    default:
      break;
  }

  if (input.viewingRequested) {
    score += SCORE_WEIGHTS.viewingRequested;
    reasons.push({ label: 'Requested a viewing', points: SCORE_WEIGHTS.viewingRequested });
  }
  if (input.hasContactDetails) {
    score += SCORE_WEIGHTS.contactDetails;
    reasons.push({ label: 'Contact details shared', points: SCORE_WEIGHTS.contactDetails });
  }
  if (input.repeatedEngagement) {
    score += SCORE_WEIGHTS.repeatedEngagement;
    reasons.push({ label: 'Returning or highly engaged lead', points: SCORE_WEIGHTS.repeatedEngagement });
  }
  if (input.vagueIntent) {
    score += SCORE_WEIGHTS.vagueIntent;
    reasons.push({ label: 'Vague requirements', points: SCORE_WEIGHTS.vagueIntent });
  }

  const clamped = Math.max(0, Math.min(100, score));
  return {
    score: clamped,
    temperature: clamped >= 70 ? 'HOT' : clamped >= 45 ? 'WARM' : 'COLD',
    reasons,
  };
}

export function temperatureForScore(score: number): LeadTemperature {
  return score >= 70 ? 'HOT' : score >= 45 ? 'WARM' : 'COLD';
}

// ── Follow-up defaults ───────────────────────────────────────────────────────

export interface FollowUpTemplate {
  day: number;
  name: string;
  subject: string;
  body: string;
}

export const DEFAULT_FOLLOW_UP_STEPS: FollowUpTemplate[] = [
  {
    day: 1,
    name: 'Friendly check-in',
    subject: 'Still interested in {{propertyTitle}}?',
    body:
      'Hi {{firstName}},\n\nJust checking in on your property search. {{propertyTitle}} in {{community}} is still on our radar, and I would be happy to answer any questions or arrange a viewing.\n\nBest,\n{{agencyName}}',
  },
  {
    day: 3,
    name: 'New matching listings',
    subject: 'A few new matches for your search',
    body:
      'Hi {{firstName}},\n\nI found a few new listings that match your budget and preferred area. Would you like me to send the details or book a viewing?\n\nBest,\n{{agencyName}}',
  },
  {
    day: 7,
    name: 'Helpful reminder',
    subject: 'Can we help with your move?',
    body:
      'Hi {{firstName}},\n\nWe are still here if you would like help shortlisting properties or arranging a viewing. Just reply to this email and we will take it from there.\n\nBest,\n{{agencyName}}',
  },
  {
    day: 14,
    name: 'Final check-in',
    subject: 'Should we close your file?',
    body:
      'Hi {{firstName}},\n\nWe have not heard back, so we will pause your search updates. If you would still like help, reply to this email and we will pick things up again.\n\nBest,\n{{agencyName}}',
  },
];

// ── Formatters ───────────────────────────────────────────────────────────────

const aedFormatter = new Intl.NumberFormat('en-AE', {
  style: 'currency',
  currency: 'AED',
  maximumFractionDigits: 0,
});

/** Prices are stored as integer fils (AED × 100). */
export function formatAed(minorUnits: number | string | bigint, compact = false): string {
  const value = Number(minorUnits) / 100;
  if (compact) {
    if (value >= 1_000_000) return `AED ${(value / 1_000_000).toFixed(value % 1_000_000 === 0 ? 0 : 1)}M`;
    if (value >= 1_000) return `AED ${Math.round(value / 1_000)}K`;
  }
  return aedFormatter.format(value);
}

export function aedToFils(aed: number): bigint {
  return BigInt(Math.round(aed * 100));
}

export function filsToAed(minorUnits: number | string | bigint): number {
  return Number(minorUnits) / 100;
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-AE').format(value);
}

export function formatDate(
  value: Date | string,
  options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' },
  timeZone = 'Asia/Dubai',
): string {
  return new Intl.DateTimeFormat('en-AE', { ...options, timeZone }).format(new Date(value));
}

export function formatDateTime(value: Date | string, timeZone = 'Asia/Dubai'): string {
  return formatDate(
    value,
    { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true },
    timeZone,
  );
}

export function formatTime(value: Date | string, timeZone = 'Asia/Dubai'): string {
  return formatDate(value, { hour: 'numeric', minute: '2-digit', hour12: true }, timeZone);
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function titleCase(value: string): string {
  return value
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function relativeTime(value: Date | string): string {
  const date = new Date(value);
  const diffMs = Date.now() - date.getTime();
  const minutes = Math.round(diffMs / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(date, { day: 'numeric', month: 'short' });
}

export function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function normalizePhone(value: string): string {
  return value.replace(/[^\d+]/g, '');
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function renderTemplate(template: string, data: Record<string, string | undefined>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => data[key] ?? '');
}
