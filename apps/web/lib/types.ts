export interface SessionUser {
  id: string;
  email: string;
  name: string;
  phone?: string | null;
  avatarUrl?: string | null;
  role: 'PLATFORM_ADMIN' | 'AGENCY_OWNER' | 'MANAGER' | 'AGENT' | 'CLIENT';
  agencyId: string | null;
  isPlatformAdmin: boolean;
  isBuyer?: boolean;
}

export interface SessionAgency {
  id: string;
  name: string;
  slug: string;
  status: 'PENDING' | 'APPROVED' | 'SUSPENDED' | 'REJECTED';
  plan: 'TRIAL' | 'STARTER' | 'PROFESSIONAL' | 'ENTERPRISE';
  brandColor: string;
  city: string;
  timezone: string;
  trialEndsAt?: string | null;
}

export interface Session {
  user: SessionUser;
  agency: SessionAgency | null;
}

export interface AgencySummary {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  logoUrl?: string | null;
  brandColor: string;
  city?: string;
  areasServed?: string[];
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  address?: string | null;
  propertyCount?: number;
  teamSize?: number;
  counts?: { properties: number; team: number };
  consentText?: string | null;
  viewingDurationMinutes?: number;
  featured?: Property[];
  team?: Array<{
    id: string;
    name: string;
    avatarUrl?: string | null;
    title?: string | null;
    role: string;
  }>;
}

export interface PropertyImage {
  id?: string;
  url: string;
  alt?: string | null;
  sortOrder?: number;
}

export interface PropertyFeature {
  id?: string;
  label: string;
}

export interface Property {
  id: string;
  reference: string;
  title: string;
  description: string;
  purpose: 'SALE' | 'RENT';
  type: string;
  status: string;
  priceMinor: string;
  currency?: string;
  bedrooms: number;
  bathrooms: number;
  sizeSqft: number;
  community: string;
  address?: string | null;
  city?: string;
  latitude?: number | null;
  longitude?: number | null;
  featured: boolean;
  featuredUntil?: string | null;
  furnished?: boolean;
  isNewProject?: boolean;
  developerName?: string | null;
  handoverAt?: string | null;
  lastConfirmedAt?: string | null;
  listedAt?: string | null;
  createdAt?: string;
  images: PropertyImage[];
  features: PropertyFeature[];
  verified?: boolean;
  verification?: 'VERIFIED' | 'NOT_RECENTLY_CONFIRMED' | 'HIDDEN' | 'UNCONFIRMED';
  daysSinceConfirmed?: number | null;
  confirmationDueAt?: string | null;
  agent?: PropertyAgent | null;
  similar?: Property[];
  agency?: {
    id: string;
    name: string;
    slug: string;
    brandColor: string;
    phone?: string | null;
    email?: string | null;
    status?: string;
    city?: string;
    address?: string | null;
  };
  _count?: { viewings: number; primaryLeads: number };
}

export interface PropertyAgent {
  id: string;
  name: string;
  title?: string | null;
  email: string;
  phone?: string | null;
  avatarUrl?: string | null;
  languages: string[];
  specialties: string[];
  bio?: string | null;
  verified: boolean;
  avgResponseMinutes?: number | null;
}

export interface PublicAgent {
  id: string;
  name: string;
  title?: string | null;
  email: string;
  phone?: string | null;
  avatarUrl?: string | null;
  languages: string[];
  specialties: string[];
  bio?: string | null;
  verified: boolean;
  avgResponseMinutes?: number | null;
  stats: { viewings: number };
  agency: {
    id: string;
    name: string;
    slug: string;
    brandColor: string;
    city?: string;
    areasServed?: string[];
    propertyCount?: number;
    phone?: string | null;
    email?: string | null;
    address?: string | null;
  };
  listings?: Property[];
}

export interface MarketplacePopularArea {
  name: string;
  count: number;
}

export interface MarketplaceResponse {
  featuredSale: Property[];
  featuredRent: Property[];
  projects: Property[];
  agents: PublicAgent[];
  popularAreas: MarketplacePopularArea[];
  stats: {
    liveListings: number;
    verifiedAgents: number;
    approvedAgencies: number;
  };
}

export interface MarketplaceSearchResponse extends PropertyListResponse {
  facets: { communities: MarketplacePopularArea[] };
}

export interface ProjectListResponse {
  items: Property[];
  total: number;
  developers: Array<{
    name: string;
    count: number;
    fromPriceMinor: string;
    earliestHandover: string | null;
  }>;
}

export interface OwnerRequestResponse {
  ok: boolean;
  reference: string;
  status: string;
  agency: { id: string; name: string; slug: string; phone?: string | null; email?: string | null };
  assignedTo: { id: string; name: string } | null;
  message: string;
}

export interface DashboardOwnerRequest {
  id: string;
  reference: string;
  name: string;
  email: string;
  phone?: string | null;
  kind: 'SELL' | 'RENT' | string;
  propertyType?: string | null;
  community: string;
  bedrooms?: number | null;
  expectedPriceMinor?: string | null;
  notes?: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
  assignedTo?: { id: string; name: string; email: string; avatarUrl?: string | null } | null;
}

export interface OwnerRequestListResponse {
  items: DashboardOwnerRequest[];
  counts: Record<string, number>;
}

export interface SavedSearchResponse {
  ok: boolean;
  token: string;
  email: string;
  alertsEnabled: boolean;
  message: string;
}

export interface PropertyListResponse {
  items: Property[];
  total: number;
  page: number;
  pageSize: number;
  agency?: AgencySummary;
}

export interface LeadPreferences {
  budgetMinMinor?: string | null;
  budgetMaxMinor?: string | null;
  areas: string[];
  propertyType?: string | null;
  bedrooms?: number | null;
  timeline?: string | null;
  financing?: string | null;
  notes?: string | null;
}

export interface LeadSummary {
  id: string;
  reference: string;
  firstName: string;
  lastName?: string | null;
  email?: string | null;
  phone?: string | null;
  source: string;
  status: string;
  temperature: 'HOT' | 'WARM' | 'COLD';
  score: number;
  intent: string;
  assignedTo?: { id: string; name: string; email: string; avatarUrl?: string | null } | null;
  preferences?: LeadPreferences | null;
  primaryProperty?: {
    id: string;
    title: string;
    community: string;
    priceMinor: string;
    images?: PropertyImage[];
  } | null;
  lastMessage?: ChatMessage | null;
  lastMessageRole?: string | null;
  conversationMode?: string | null;
  conversationId?: string | null;
  followUpSequence?: { id: string; status: string } | null;
  _count?: { viewings: number };
  lastActivityAt: string;
  createdAt: string;
}

export interface LeadListResponse {
  items: LeadSummary[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ChatMessage {
  id: string;
  role: 'USER' | 'ASSISTANT' | 'AGENT' | 'SYSTEM';
  content: string;
  createdAt: string;
  agentId?: string | null;
  metadata?: {
    quickReplies?: string[];
    cards?: ChatCard[];
  } | null;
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

export interface Conversation {
  id: string;
  mode: 'AI' | 'HUMAN' | 'CLOSED';
  summary?: string | null;
  publicToken: string;
  assignedAgent?: { id: string; name: string } | null;
  messages: ChatMessage[];
  toolCalls?: Array<{ id: string; toolName: string; status: string; createdAt: string }>;
  lastMessageAt?: string | null;
  _count?: { toolCalls: number };
}

export interface LeadDetail extends LeadSummary {
  scoreReasons?: Array<{ label: string; points: number }> | null;
  scores?: Array<{
    id?: string;
    score: number;
    temperature: string;
    reasons: Array<{ label: string; points: number }>;
    source: string;
    createdAt: string;
  }>;
  notes?: Array<{
    id: string;
    body: string;
    createdAt: string;
    author: { id: string; name: string; avatarUrl?: string | null };
  }>;
  statusHistory?: Array<{
    id: string;
    fromStatus?: string | null;
    toStatus: string;
    reason?: string | null;
    createdAt: string;
    changedBy?: { id: string; name: string } | null;
  }>;
  assignments?: Array<{
    id: string;
    isActive: boolean;
    reason?: string | null;
    createdAt: string;
    agent: { id: string; name: string };
    assignedBy?: { id: string; name: string } | null;
  }>;
  propertyLinks?: Array<{
    id: string;
    property: {
      id: string;
      title: string;
      community: string;
      priceMinor: string;
      status: string;
      images?: PropertyImage[];
    };
  }>;
  conversations?: Conversation[];
  viewings?: Array<{
    id: string;
    reference: string;
    startsAt: string;
    status: string;
    manageToken: string;
    property: { id: string; title: string; community: string; images?: PropertyImage[] };
    agent: { id: string; name: string };
  }>;
  followUpSequence?: {
    id: string;
    status: string;
    startedAt: string;
    stoppedAt?: string | null;
    stopReason?: string | null;
    messages: Array<{
      id: string;
      day: number;
      status: string;
      scheduledFor: string;
      sentAt?: string | null;
      subject: string;
      body: string;
    }>;
  } | null;
  optOut?: { id: string; reason?: string | null; createdAt: string } | null;
  consentRecords?: Array<{
    id: string;
    channel: string;
    granted: boolean;
    source: string;
    createdAt: string;
  }>;
}

export interface AnalyticsOverview {
  kpis: {
    totalLeads: number;
    openLeads: number;
    newThisWeek: number;
    newLastWeek: number;
    hotLeads: number;
    wonLeads: number;
    lostLeads: number;
    optedOut: number;
    availableProperties: number;
    totalProperties: number;
    upcomingViewings: number;
    viewingsThisMonth: number;
    completedViewings: number;
    noShowViewings: number;
    aiConversations: number;
    humanConversations: number;
    activeFollowUps: number;
    unreadNotifications: number;
  };
  rates: {
    conversion: number;
    handover: number;
    showRate: number;
    weekOverWeek: number;
  };
  recentLeads: Array<{
    id: string;
    reference: string;
    firstName: string;
    lastName?: string | null;
    score: number;
    temperature: string;
    status: string;
    createdAt: string;
    primaryProperty?: { title: string; community: string } | null;
  }>;
  upcomingViewings: Array<{
    id: string;
    reference: string;
    startsAt: string;
    status: string;
    lead: { id: string; firstName: string; lastName?: string | null };
    property: { id: string; title: string; community: string };
    agent: { id: string; name: string };
  }>;
}

export interface FunnelStage {
  key: string;
  label: string;
  count: number;
}

export interface TrendPoint {
  date: string;
  leads: number;
  viewings: number;
}

export interface AgentOption {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  role: string;
  title?: string | null;
}

export interface Viewing {
  id: string;
  reference: string;
  startsAt: string;
  endsAt: string;
  status: string;
  notes?: string | null;
  manageToken: string;
  lead: {
    id: string;
    reference?: string;
    firstName: string;
    lastName?: string | null;
    email?: string | null;
    phone?: string | null;
    temperature?: string;
    score?: number;
  };
  property: {
    id: string;
    title: string;
    community: string;
    priceMinor: string;
    images?: PropertyImage[];
  };
  agent: { id: string; name: string; email?: string };
  reminders?: Array<{ id: string; type: string; status: string; scheduledFor: string }>;
}

export interface FollowUpSequence {
  id: string;
  status: string;
  startedAt: string;
  stoppedAt?: string | null;
  stopReason?: string | null;
  lead: {
    id: string;
    reference: string;
    firstName: string;
    lastName?: string | null;
    email?: string | null;
    status: string;
    temperature: string;
    score: number;
  };
  messages: Array<{
    id: string;
    day: number;
    status: string;
    scheduledFor: string;
    sentAt?: string | null;
    subject: string;
    body: string;
  }>;
}

export interface FollowUpStep {
  id: string;
  day: number;
  name: string;
  subject: string;
  body: string;
  channel: string;
  isActive: boolean;
  sortOrder: number;
}

export interface KnowledgeSource {
  id: string;
  title: string;
  type: string;
  description?: string | null;
  status: string;
  updatedAt: string;
  documents: Array<{
    id: string;
    title: string;
    content: string;
    status: string;
    approvedAt?: string | null;
    _count?: { chunks: number };
  }>;
}

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
  lead?: { id: string; reference: string; firstName: string; lastName?: string | null } | null;
}

export interface AdminAgencyCounts {
  properties: number;
  leads: number;
  members: number;
  conversations: number;
  viewings: number;
}

export interface AdminAgencyListItem {
  id: string;
  name: string;
  slug: string;
  status: string;
  plan: string;
  brandColor: string;
  city: string;
  createdAt: string;
  approvedAt?: string | null;
  rejectionReason?: string | null;
  owner?: {
    id: string;
    name: string;
    email: string;
    lastLoginAt?: string | null;
  } | null;
  settings?: { quietHoursEnabled: boolean; autoAssign: boolean } | null;
  _count: AdminAgencyCounts;
}

export interface AdminAgencyDetail {
  id: string;
  name: string;
  slug: string;
  status: string;
  plan: string;
  brandColor: string;
  description?: string | null;
  city: string;
  timezone: string;
  email?: string | null;
  phone?: string | null;
  website?: string | null;
  createdAt: string;
  approvedAt?: string | null;
  trialEndsAt?: string | null;
  members: Array<{
    id: string;
    role: string;
    title?: string | null;
    isActive: boolean;
    user: {
      id: string;
      name: string;
      email: string;
      lastLoginAt?: string | null;
      isActive: boolean;
      createdAt: string;
    };
  }>;
  settings?: {
    quietHoursEnabled: boolean;
    quietHoursStart: string;
    quietHoursEnd: string;
    autoAssign: boolean;
    hotLeadThreshold: number;
  } | null;
  _count: AdminAgencyCounts & { followUpSequences: number };
  auditLogs: AuditRecord[];
}

export interface AdminOverview {
  kpis: {
    totalAgencies: number;
    pendingAgencies: number;
    approvedAgencies: number;
    suspendedAgencies: number;
    totalUsers: number;
    totalProperties: number;
    totalLeads: number;
    totalConversations: number;
    totalViewings: number;
    openTickets: number;
  };
  plans: Array<{ plan: string; count: number }>;
  recentAgencies: Array<{
    id: string;
    name: string;
    slug: string;
    status: string;
    plan: string;
    brandColor: string;
    createdAt: string;
    _count: { properties: number; leads: number; members: number };
    members: Array<{ user: { name: string; email: string } }>;
  }>;
  recentAudit: AuditRecord[];
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  isPlatformAdmin: boolean;
  isActive: boolean;
  lastLoginAt?: string | null;
  createdAt: string;
  memberships: Array<{
    id: string;
    role: string;
    agency: { id: string; name: string; slug: string; status: string };
  }>;
}

export interface SupportTicket {
  id: string;
  agencyId: string;
  subject: string;
  description: string;
  status: string;
  priority: string;
  createdAt: string;
  updatedAt: string;
  agency: { id: string; name: string; slug: string };
  lead?: { id: string; reference: string; firstName: string; lastName?: string | null } | null;
  assignedTo?: { id: string; name: string } | null;
}

export interface PublicAgency {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  logoUrl?: string | null;
  brandColor: string;
  city?: string;
  areasServed?: string[];
  propertyCount?: number;
  teamSize?: number;
}

export interface ChatSession {
  token: string;
  conversationId: string;
  mode: 'AI' | 'HUMAN' | 'CLOSED';
  agency: {
    id: string;
    name: string;
    slug: string;
    brandColor: string;
    logoUrl?: string | null;
    phone?: string | null;
  };
  lead: { id: string; firstName: string; reference: string };
  messages: ChatMessage[];
  quickReplies: string[];
  cards: ChatCard[];
}

export interface ChatConversationState {
  mode: 'AI' | 'HUMAN' | 'CLOSED';
  agency: { id: string; name: string; slug: string; brandColor: string; phone?: string | null };
  lead: { id: string; firstName: string; reference: string };
  assignedAgent?: { id: string; name: string } | null;
  messages: ChatMessage[];
  quickReplies: string[];
  cards: ChatCard[];
}

export interface AiMetrics {
  conversations: number;
  messages: number;
  toolCalls: number;
  handovers: number;
  tokens: { input: number; output: number; costUsd: number };
  topTools: Array<{ name: string; count: number }>;
  recent: Array<{
    id: string;
    mode: string;
    summary?: string | null;
    lastMessageAt?: string | null;
    lead: {
      id: string;
      firstName: string;
      lastName?: string | null;
      score: number;
      temperature: string;
    };
    assignedAgent?: { id: string; name: string } | null;
    _count: { messages: number; toolCalls: number };
  }>;
}

export interface AgentPerformance {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  role: string;
  title?: string | null;
  assignedLeads: number;
  hotLeads: number;
  upcomingViewings: number;
  completedViewings: number;
  wonLeads: number;
  avgResponseMinutes: number | null;
}

export interface SourceCount {
  source: string;
  count: number;
}

export interface TeamMember {
  id: string;
  userId: string;
  role: string;
  title?: string | null;
  isActive: boolean;
  createdAt: string;
  activeLeads: number;
  upcomingViewings: number;
  user: {
    id: string;
    name: string;
    email: string;
    phone?: string | null;
    avatarUrl?: string | null;
    lastLoginAt?: string | null;
    isActive: boolean;
  };
}

export interface Invitation {
  id: string;
  email: string;
  role: string;
  status: string;
  token: string;
  expiresAt: string;
  createdAt: string;
  invitedBy?: { id: string; name: string } | null;
}

export interface KnowledgeStats {
  sources: number;
  documents: number;
  chunks: number;
  approved: number;
  drafts: number;
  archived: number;
}

export interface EmailRecord {
  id: string;
  toEmail: string;
  subject: string;
  body?: string;
  status: string;
  provider: string;
  error?: string | null;
  sentAt?: string | null;
  createdAt: string;
  lead?: { id: string; firstName: string; lastName?: string | null } | null;
}

export interface AuditRecord {
  id: string;
  action: string;
  entity: string;
  entityId?: string | null;
  ip?: string | null;
  createdAt: string;
  actor?: { name: string; email?: string } | null;
  agency?: { name: string; slug: string } | null;
  after?: unknown;
  before?: unknown;
}

export interface AgencyProfile {
  id: string;
  name: string;
  slug: string;
  status: string;
  plan: string;
  description?: string | null;
  logoUrl?: string | null;
  brandColor: string;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  address?: string | null;
  city: string;
  timezone: string;
  areasServed: string[];
  trialEndsAt?: string | null;
  approvedAt?: string | null;
  settings?: {
    id: string;
    quietHoursEnabled: boolean;
    quietHoursStart: string;
    quietHoursEnd: string;
    viewingDurationMinutes: number;
    bufferMinutes: number;
    maxFollowUps: number;
    followUpDays: number[];
    autoAssign: boolean;
    hotLeadThreshold: number;
    consentText?: string | null;
  } | null;
  _count?: {
    properties: number;
    leads: number;
    members: number;
    conversations: number;
    viewings: number;
  };
}

export interface PublicViewing {
  id: string;
  reference: string;
  startsAt: string;
  endsAt: string;
  status: string;
  notes?: string | null;
  agency: { id: string; name: string; slug: string; brandColor: string; timezone: string };
  lead: { id: string; firstName: string; lastName?: string | null; email?: string | null };
  property: {
    id: string;
    title: string;
    community: string;
    priceMinor: string;
    images?: PropertyImage[];
  };
  agent: { id: string; name: string; email?: string };
}

// ── Buyer portal ─────────────────────────────────────────────────────────────

export interface BuyerProfile {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  createdAt?: string;
}

export interface BuyerAgency {
  id: string;
  name: string;
  slug: string;
  brandColor: string;
  phone?: string | null;
  email?: string | null;
}

export interface BuyerPropertySummary {
  id: string;
  title: string;
  community: string;
  priceMinor: string;
  purpose?: string;
  image: string | null;
}

export interface BuyerOverviewData {
  profile: BuyerProfile;
  counts: {
    favorites: number;
    enquiries: number;
    savedSearches: number;
    viewings: number;
  };
  nextViewing: {
    id: string;
    reference: string;
    startsAt: string;
    endsAt: string;
    status: string;
    manageToken: string;
    property: {
      id: string;
      title: string;
      community: string;
      image: string | null;
    } | null;
    agency: BuyerAgency;
    agent: { id: string; name: string } | null;
  } | null;
  recentEnquiries: BuyerEnquiry[];
}

export interface BuyerFavorite {
  id: string;
  propertyId: string;
  createdAt: string;
  available: boolean;
  property: {
    id: string;
    title: string;
    community: string;
    purpose: 'SALE' | 'RENT' | string;
    type: string;
    status: string;
    priceMinor: string;
    currency: string;
    bedrooms: number;
    bathrooms: number;
    sizeSqft: number;
    lastConfirmedAt: string | null;
    daysSinceConfirmed: number | null;
    verification: string;
    images: PropertyImage[];
    agency: { id: string; name: string; slug: string; brandColor: string };
  };
}

export interface BuyerEnquiry {
  id: string;
  reference: string;
  status: string;
  temperature: string;
  intent: string;
  createdAt: string;
  lastActivityAt: string;
  agency: BuyerAgency;
  property: {
    id: string;
    title: string;
    community: string;
    priceMinor: string;
    purpose: string;
    image: string | null;
  } | null;
  conversation: {
    id: string;
    mode: 'AI' | 'HUMAN' | 'CLOSED';
    lastMessageAt: string;
    lastMessage: {
      role: string;
      content: string;
      createdAt: string;
    } | null;
  } | null;
}

export interface BuyerEnquiryDetail {
  id: string;
  reference: string;
  status: string;
  temperature: string;
  intent: string;
  firstName: string;
  lastName?: string | null;
  email?: string | null;
  phone?: string | null;
  createdAt: string;
  lastActivityAt: string;
  agency: BuyerAgency;
  properties: Array<{
    id: string;
    title: string;
    community: string;
    priceMinor: string;
    images: Array<{ url: string; alt?: string | null }>;
  }>;
  conversations: Array<{
    id: string;
    mode: 'AI' | 'HUMAN' | 'CLOSED';
    lastMessageAt: string;
    assignedAgent: { id: string; name: string } | null;
    messages: Array<{
      id: string;
      role: string;
      content: string;
      createdAt: string;
      agentName: string | null;
    }>;
  }>;
  viewings: BuyerEnquiryViewing[];
}

export interface BuyerEnquiryViewing {
  id: string;
  reference: string;
  startsAt: string;
  endsAt: string;
  status: string;
  manageToken: string;
  property: {
    id: string;
    title: string;
    community: string;
    image: string | null;
  } | null;
  agent: { id: string; name: string } | null;
}

export interface BuyerViewing extends BuyerEnquiryViewing {
  notes?: string | null;
  agency: BuyerAgency;
  leadReference: string;
}

export interface BuyerSavedSearch {
  id: string;
  token: string;
  name: string | null;
  email: string;
  purpose: string | null;
  filters: Record<string, unknown>;
  alertsEnabled: boolean;
  createdAt: string;
  lastAlertAt: string | null;
}

