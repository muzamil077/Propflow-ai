import type { LeadIntent, LeadStatus, LeadTemperature, Timeline, Financing, PropertyType } from '@propflow/shared';

export interface AiState {
  stage:
    | 'GREETING'
    | 'QUALIFY'
    | 'MATCH'
    | 'OFFER_VIEWING'
    | 'BOOKED'
    | 'HANDOVER'
    | 'OPTED_OUT'
    | 'FAQ'
    | 'CLOSED';
  intent?: LeadIntent;
  budgetMinAed?: number;
  budgetMaxAed?: number;
  budgetSkipped?: boolean;
  areas?: string[];
  areaSkipped?: boolean;
  propertyType?: PropertyType;
  bedrooms?: number;
  timeline?: Timeline;
  financing?: Financing;
  firstName?: string;
  email?: string;
  phone?: string;
  consentEmail?: boolean;
  consentAsked?: boolean;
  vagueIntent?: boolean;
  repeatedEngagement?: boolean;
  pendingPropertyId?: string;
  lastListingIds?: string[];
  offeredSlots?: Array<{ startsAt: string; endsAt: string; agentId: string; agentName: string }>;
  pendingViewing?: boolean;
  awaiting?: string;
  qualificationComplete?: boolean;
  viewingId?: string;
  manageUrl?: string;
  messageCount?: number;
}

export interface ListingCard {
  type: 'listing';
  id: string;
  reference: string;
  title: string;
  community: string;
  price: string;
  priceMinor: string;
  bedrooms: number;
  bathrooms: number;
  sizeSqft: number;
  image?: string;
  status: string;
  purpose: string;
}

export interface ViewingCard {
  type: 'viewing';
  id: string;
  reference: string;
  propertyTitle: string;
  startsAt: string;
  agentName: string;
  manageUrl: string;
}

export type ChatCard = ListingCard | ViewingCard;

export interface AiTurn {
  replies: string[];
  quickReplies?: string[];
  cards?: ChatCard[];
  state: AiState;
  handover?: boolean;
  optOut?: boolean;
  mode?: 'AI' | 'HUMAN' | 'CLOSED';
}

export interface AiToolContext {
  agencyId: string;
  leadId: string;
  conversationId: string;
}

export interface ToolSuccess {
  ok: true;
  data: Record<string, unknown>;
}

export interface ToolFailure {
  ok: false;
  error: string;
}

export type ToolResult = ToolSuccess | ToolFailure;

export interface ToolRunner {
  call(name: string, input: Record<string, unknown>, context: AiToolContext): Promise<ToolResult>;
}

export interface AiProviderInput {
  agency: {
    id: string;
    name: string;
    timezone: string;
    brandColor: string;
  };
  lead: {
    id: string;
    firstName: string;
    lastName?: string | null;
    email?: string | null;
    phone?: string | null;
    intent: LeadIntent;
    status: LeadStatus;
    temperature: LeadTemperature;
    score: number;
  };
  conversationId: string;
  state: AiState;
  message: string | null;
  history: Array<{ role: string; content: string }>;
  communities: string[];
  propertyContext?: {
    id: string;
    reference: string;
    title: string;
    community: string;
    price: string;
    purpose: string;
    status: string;
    bedrooms: number;
    bathrooms: number;
    sizeSqft: number;
  } | null;
  tools: ToolRunner;
}

export interface AiProvider {
  name: string;
  run(input: AiProviderInput): Promise<AiTurn>;
}

export const AI_PROVIDER = Symbol('AI_PROVIDER');
