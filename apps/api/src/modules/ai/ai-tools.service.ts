import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';
import { SchedulingService } from '../scheduling/scheduling.service';
import { FollowUpsService } from '../follow-ups/follow-ups.service';
import { KnowledgeService } from '../knowledge/knowledge.service';
import { NotificationsService } from '../notifications/notifications.service';
import { EmailService } from '../email/email.service';
import { AuditService } from '../audit/audit.service';
import { reference, token } from '../../common/utils/reference';
import {
  calculateLeadScore,
  formatAed,
  formatDateTime,
  LEAD_INTENTS,
  PROPERTY_TYPES,
  TIMELINES,
  FINANCING_STATUSES,
  type Financing,
  type LeadIntent,
  type PropertyType,
  type Timeline,
} from '@propflow/shared';
import type { AiToolContext, ToolResult, ToolRunner } from './ai.types';

type JsonObject = Record<string, unknown>;

// A listing is only offered to buyers while it is live and has been confirmed
// by the agency within the public visibility window (30 days + 15 day grace).
const LISTING_VISIBILITY_DAYS = 45;
function listingVisibilityCutoff() {
  return new Date(Date.now() - LISTING_VISIBILITY_DAYS * 86_400_000);
}

function asString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function asNumber(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() && Number.isFinite(Number(value))) return Number(value);
  return undefined;
}

function asBoolean(value: unknown): boolean | undefined {
  return typeof value === 'boolean' ? value : undefined;
}

function asStringArray(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
}

function toJson(value: unknown): JsonObject {
  return JSON.parse(JSON.stringify(value)) as JsonObject;
}

@Injectable()
export class AiToolsService implements ToolRunner {
  private readonly logger = new Logger(AiToolsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly scheduling: SchedulingService,
    private readonly followUps: FollowUpsService,
    private readonly knowledge: KnowledgeService,
    private readonly notifications: NotificationsService,
    private readonly email: EmailService,
    private readonly audit: AuditService,
  ) {}

  async call(name: string, input: JsonObject, context: AiToolContext): Promise<ToolResult> {
    const started = Date.now();
    try {
      const data = await this.dispatch(name, input, context);
      await this.prisma.aiToolCall.create({
        data: {
          conversationId: context.conversationId,
          toolName: name,
          input: toJson(input) as unknown as Prisma.InputJsonValue,
          output: toJson(data) as unknown as Prisma.InputJsonValue,
          status: 'SUCCESS',
          durationMs: Date.now() - started,
        },
      });
      return { ok: true, data };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.warn(`AI tool ${name} failed: ${message}`);
      await this.prisma.aiToolCall.create({
        data: {
          conversationId: context.conversationId,
          toolName: name,
          input: toJson(input) as unknown as Prisma.InputJsonValue,
          status: 'ERROR',
          error: message,
          durationMs: Date.now() - started,
        },
      });
      return { ok: false, error: message };
    }
  }

  private async dispatch(
    name: string,
    input: JsonObject,
    context: AiToolContext,
  ): Promise<JsonObject> {
    switch (name) {
      case 'search_listings':
        return this.searchListings(input, context);
      case 'get_listing_details':
        return this.getListingDetails(input, context);
      case 'search_knowledge':
        return this.searchKnowledge(input, context);
      case 'save_lead_details':
        return this.saveLeadDetails(input, context);
      case 'calculate_lead_score':
        return this.calculateScore(input, context);
      case 'get_available_slots':
        return this.getAvailableSlots(input, context);
      case 'book_viewing':
        return this.bookViewing(input, context);
      case 'handover_to_agent':
        return this.handoverToAgent(input, context);
      case 'schedule_follow_up':
        return this.scheduleFollowUp(input, context);
      case 'stop_follow_up':
        return this.stopFollowUp(input, context);
      case 'create_support_ticket':
        return this.createSupportTicket(input, context);
      case 'reschedule_or_cancel_viewing':
        return this.rescheduleOrCancel(input, context);
      case 'opt_out_lead':
        return this.optOutLead(input, context);
      default:
        throw new Error(`Unknown AI tool: ${name}`);
    }
  }

  private async searchListings(input: JsonObject, context: AiToolContext): Promise<JsonObject> {
    const lead = await this.prisma.lead.findFirst({
      where: { id: context.leadId, agencyId: context.agencyId },
      include: { preferences: true },
    });
    if (!lead) throw new Error('Lead not found.');

    const intent = (asString(input.intent) as LeadIntent | undefined) ?? lead.intent;
    const purpose = intent === 'RENT' ? 'RENT' : intent === 'BUY' || intent === 'INVEST' ? 'SALE' : undefined;
    const budgetMaxAed =
      asNumber(input.budgetMaxAed) ??
      (lead.preferences?.budgetMaxMinor ? Number(lead.preferences.budgetMaxMinor) / 100 : undefined);
    const budgetMinAed =
      asNumber(input.budgetMinAed) ??
      (lead.preferences?.budgetMinMinor ? Number(lead.preferences.budgetMinMinor) / 100 : undefined);
    const areas = asStringArray(input.areas) ?? lead.preferences?.areas ?? [];
    const propertyType =
      (asString(input.propertyType) as PropertyType | undefined) ??
      lead.preferences?.propertyType ??
      undefined;
    const bedrooms = asNumber(input.bedrooms) ?? lead.preferences?.bedrooms ?? undefined;

    const buildWhere = (opts: { useAreas: boolean; useType: boolean; useBudget: boolean }) => {
      const where: Record<string, unknown> = {
        agencyId: context.agencyId,
        status: { in: ['AVAILABLE', 'RESERVED'] },
        lastConfirmedAt: { gte: listingVisibilityCutoff() },
      };
      if (purpose) where.purpose = purpose;
      if (opts.useType) {
        if (propertyType) where.type = propertyType;
        if (bedrooms !== undefined) where.bedrooms = { gte: bedrooms };
      }
      if (opts.useAreas && areas.length > 0) {
        where.OR = areas.map((area) => ({ community: { contains: area, mode: 'insensitive' } }));
      }
      if (opts.useBudget && (budgetMaxAed !== undefined || budgetMinAed !== undefined)) {
        where.priceMinor = {
          ...(budgetMinAed !== undefined
            ? { gte: BigInt(Math.round(budgetMinAed * 100)) }
            : {}),
          ...(budgetMaxAed !== undefined
            ? { lte: BigInt(Math.round(budgetMaxAed * 100 * 1.08)) }
            : {}),
        };
      }
      return where;
    };

    let relaxed = false;
    let items = await this.prisma.property.findMany({
      where: buildWhere({ useAreas: true, useType: true, useBudget: true }),
      include: { images: { take: 1, orderBy: { sortOrder: 'asc' } } },
      orderBy: [{ featured: 'desc' }, { lastConfirmedAt: 'desc' }, { priceMinor: 'asc' }],
      take: 5,
    });

    if (items.length === 0) {
      relaxed = true;
      items = await this.prisma.property.findMany({
        where: buildWhere({ useAreas: true, useType: false, useBudget: true }),
        include: { images: { take: 1, orderBy: { sortOrder: 'asc' } } },
        orderBy: [{ featured: 'desc' }, { lastConfirmedAt: 'desc' }, { priceMinor: 'asc' }],
        take: 5,
      });
    }
    if (items.length === 0) {
      items = await this.prisma.property.findMany({
        where: buildWhere({ useAreas: false, useType: true, useBudget: true }),
        include: { images: { take: 1, orderBy: { sortOrder: 'asc' } } },
        orderBy: [{ featured: 'desc' }, { lastConfirmedAt: 'desc' }, { priceMinor: 'asc' }],
        take: 5,
      });
    }

    return {
      matches: items.map((property) => ({
        id: property.id,
        reference: property.reference,
        title: property.title,
        community: property.community,
        purpose: property.purpose,
        status: property.status,
        price: formatAed(property.priceMinor),
        priceMinor: property.priceMinor.toString(),
        bedrooms: property.bedrooms,
        bathrooms: property.bathrooms,
        sizeSqft: property.sizeSqft,
        image: property.images[0]?.url ?? null,
      })),
      total: items.length,
      relaxed,
      purpose: purpose ?? null,
      filters: { areas, budgetMaxAed, budgetMinAed, propertyType, bedrooms },
    };
  }

  private async getListingDetails(input: JsonObject, context: AiToolContext): Promise<JsonObject> {
    const propertyId = asString(input.propertyId);
    const referenceCode = asString(input.reference);
    const property = await this.prisma.property.findFirst({
      where: {
        agencyId: context.agencyId,
        status: { in: ['AVAILABLE', 'RESERVED'] },
        lastConfirmedAt: { gte: listingVisibilityCutoff() },
        ...(propertyId ? { id: propertyId } : referenceCode ? { reference: referenceCode } : {}),
      },
      include: {
        images: { orderBy: { sortOrder: 'asc' } },
        features: true,
        agency: { select: { name: true, phone: true, email: true } },
      },
    });
    if (!property) throw new Error('Listing not found.');

    return {
      id: property.id,
      reference: property.reference,
      title: property.title,
      description: property.description,
      purpose: property.purpose,
      type: property.type,
      status: property.status,
      price: formatAed(property.priceMinor),
      priceMinor: property.priceMinor.toString(),
      bedrooms: property.bedrooms,
      bathrooms: property.bathrooms,
      sizeSqft: property.sizeSqft,
      community: property.community,
      address: property.address,
      city: property.city,
      features: property.features.map((feature) => feature.label),
      images: property.images.map((image) => image.url),
      available: property.status === 'AVAILABLE',
      agency: property.agency,
    };
  }

  private async searchKnowledge(input: JsonObject, context: AiToolContext): Promise<JsonObject> {
    const query = asString(input.query) ?? '';
    const results = await this.knowledge.search(context.agencyId, query, 3);
    return { query, results };
  }

  private async saveLeadDetails(input: JsonObject, context: AiToolContext): Promise<JsonObject> {
    const lead = await this.prisma.lead.findFirst({
      where: { id: context.leadId, agencyId: context.agencyId },
      include: { preferences: true },
    });
    if (!lead) throw new Error('Lead not found.');

    const intentRaw = asString(input.intent)?.toUpperCase();
    const intent = LEAD_INTENTS.includes(intentRaw as LeadIntent)
      ? (intentRaw as LeadIntent)
      : undefined;
    const propertyTypeRaw = asString(input.propertyType)?.toUpperCase();
    const propertyType = PROPERTY_TYPES.includes(propertyTypeRaw as PropertyType)
      ? (propertyTypeRaw as PropertyType)
      : undefined;
    const timelineRaw = asString(input.timeline)?.toUpperCase();
    const timeline = TIMELINES.includes(timelineRaw as Timeline) ? (timelineRaw as Timeline) : undefined;
    const financingRaw = asString(input.financing)?.toUpperCase();
    const financing = FINANCING_STATUSES.includes(financingRaw as Financing)
      ? (financingRaw as Financing)
      : undefined;

    const firstName = asString(input.firstName);
    const lastName = asString(input.lastName);
    const email = asString(input.email)?.toLowerCase();
    const phone = asString(input.phone);
    const budgetMinAed = asNumber(input.budgetMinAed);
    const budgetMaxAed = asNumber(input.budgetMaxAed);
    const areas = asStringArray(input.areas);
    const bedrooms = asNumber(input.bedrooms);
    const consentEmail = asBoolean(input.consentEmail);
    const consentSource = asString(input.consentSource) ?? 'AI_CHAT';
    const propertyId = asString(input.propertyId);

    const updated = await this.prisma.$transaction(async (tx) => {
      const data: Record<string, unknown> = { lastActivityAt: new Date() };
      if (firstName) data.firstName = firstName;
      if (lastName !== undefined) data.lastName = lastName;
      if (email) data.email = email;
      if (phone) data.phone = phone;
      if (intent) data.intent = intent;
      if (propertyId) data.primaryPropertyId = propertyId;
      if (email || phone) {
        data.unsubscribeToken = lead.unsubscribeToken ?? token(24);
      }
      if (consentEmail !== undefined) {
        data.consentEmail = consentEmail;
        data.consentAt = consentEmail ? new Date() : null;
        data.consentSource = consentSource;
      }
      if (lead.status === 'NEW') data.status = 'QUALIFYING';

      const next = await tx.lead.update({
        where: { id: lead.id },
        data,
      });

      const prefData = {
        ...(intent ? { intent } : {}),
        ...(budgetMinAed !== undefined
          ? { budgetMinMinor: BigInt(Math.round(budgetMinAed * 100)) }
          : {}),
        ...(budgetMaxAed !== undefined
          ? { budgetMaxMinor: BigInt(Math.round(budgetMaxAed * 100)) }
          : {}),
        ...(areas ? { areas } : {}),
        ...(propertyType ? { propertyType } : {}),
        ...(bedrooms !== undefined ? { bedrooms } : {}),
        ...(timeline ? { timeline } : {}),
        ...(financing ? { financing } : {}),
      };

      if (Object.keys(prefData).length > 0) {
        await tx.leadPreference.upsert({
          where: { leadId: lead.id },
          update: prefData,
          create: { leadId: lead.id, ...prefData },
        });
      }

      if (propertyId) {
        await tx.leadProperty.upsert({
          where: { leadId_propertyId: { leadId: lead.id, propertyId } },
          update: {},
          create: { leadId: lead.id, propertyId },
        });
      }

      if (consentEmail !== undefined) {
        await tx.consentRecord.create({
          data: {
            leadId: lead.id,
            channel: 'EMAIL',
            granted: consentEmail,
            source: consentSource,
          },
        });
      }

      return next;
    });

    return {
      lead: {
        id: updated.id,
        firstName: updated.firstName,
        lastName: updated.lastName,
        email: updated.email,
        phone: updated.phone,
        intent: updated.intent,
        status: updated.status,
      },
      saved: {
        intent: intent ?? null,
        budgetMinAed: budgetMinAed ?? null,
        budgetMaxAed: budgetMaxAed ?? null,
        areas: areas ?? null,
        propertyType: propertyType ?? null,
        bedrooms: bedrooms ?? null,
        timeline: timeline ?? null,
        financing: financing ?? null,
        consentEmail: consentEmail ?? null,
      },
    };
  }

  private async calculateScore(input: JsonObject, context: AiToolContext): Promise<JsonObject> {
    const lead = await this.prisma.lead.findFirst({
      where: { id: context.leadId, agencyId: context.agencyId },
      include: {
        preferences: true,
        viewings: { select: { id: true } },
        conversations: { include: { _count: { select: { messages: true } } } },
      },
    });
    if (!lead) throw new Error('Lead not found.');

    const budgetMaxAed = lead.preferences?.budgetMaxMinor
      ? Number(lead.preferences.budgetMaxMinor) / 100
      : undefined;
    const areas = lead.preferences?.areas ?? [];
    const budgetMatchesListing =
      budgetMaxAed !== undefined || areas.length > 0
        ? (await this.prisma.property.count({
            where: {
              agencyId: context.agencyId,
              status: 'AVAILABLE',
              lastConfirmedAt: { gte: listingVisibilityCutoff() },
              ...(budgetMaxAed !== undefined
                ? { priceMinor: { lte: BigInt(Math.round(budgetMaxAed * 100 * 1.08)) } }
                : {}),
              ...(areas.length > 0
                ? { OR: areas.map((area) => ({ community: { contains: area, mode: 'insensitive' } })) }
                : {}),
            },
          })) > 0
        : false;

    const messageCount = lead.conversations.reduce(
      (total, conversation) => total + conversation._count.messages,
      0,
    );

    const result = calculateLeadScore({
      budgetMatchesListing,
      timeline: lead.preferences?.timeline ?? null,
      financing: lead.preferences?.financing ?? null,
      viewingRequested: asBoolean(input.viewingRequested) ?? lead.viewings.length > 0,
      hasContactDetails: Boolean(lead.email || lead.phone),
      vagueIntent:
        !lead.preferences?.timeline ||
        lead.preferences.timeline === 'UNKNOWN' ||
        lead.intent === 'UNKNOWN',
      repeatedEngagement: messageCount > 6 || lead.conversations.length > 1,
      intentKnown: lead.intent !== 'UNKNOWN',
    });

    await this.prisma.$transaction([
      this.prisma.leadScore.create({
        data: {
          leadId: lead.id,
          score: result.score,
          temperature: result.temperature,
          reasons: result.reasons as unknown as object,
        },
      }),
      this.prisma.lead.update({
        where: { id: lead.id },
        data: {
          score: result.score,
          temperature: result.temperature,
          scoreReasons: result.reasons as unknown as object,
          ...(lead.status === 'QUALIFYING' || lead.status === 'NEW'
            ? { status: 'QUALIFIED' }
            : {}),
        },
      }),
    ]);

    if (result.temperature === 'HOT') {
      const agentId = lead.assignedToId ?? (await this.scheduling.pickAgent(context.agencyId, lead.id));
      await this.notifications.create({
        agencyId: context.agencyId,
        userId: agentId,
        leadId: lead.id,
        type: 'HOT_LEAD',
        title: 'Hot lead detected',
        body: `${lead.firstName} ${lead.lastName ?? ''} scored ${result.score}/100. ${result.reasons
          .slice(0, 2)
          .map((reason) => reason.label)
          .join(' · ')}`,
        metadata: { score: result.score, reasons: result.reasons },
      });
    }

    return {
      score: result.score,
      temperature: result.temperature,
      reasons: result.reasons,
    };
  }

  private async getAvailableSlots(input: JsonObject, context: AiToolContext): Promise<JsonObject> {
    const propertyId = asString(input.propertyId);
    const requestedAgentId = asString(input.agentId);
    const days = asNumber(input.days) ?? 10;

    let agentId = requestedAgentId;
    let agentName = '';
    let slots: Awaited<ReturnType<SchedulingService['getSlots']>> = [];

    if (agentId) {
      const agent = await this.prisma.user.findFirst({
        where: { id: agentId, memberships: { some: { agencyId: context.agencyId, isActive: true } } },
        select: { id: true, name: true },
      });
      if (agent) {
        agentName = agent.name;
        slots = await this.scheduling.getSlots({ agencyId: context.agencyId, agentId, days });
      }
    }

    if (slots.length === 0) {
      const agents = await this.prisma.agencyMember.findMany({
        where: { agencyId: context.agencyId, isActive: true, role: { in: ['AGENT', 'MANAGER'] } },
        select: { userId: true, user: { select: { name: true } } },
      });
      for (const agent of agents) {
        if (agent.userId === agentId) continue;
        const candidate = await this.scheduling.getSlots({
          agencyId: context.agencyId,
          agentId: agent.userId,
          days,
        });
        if (candidate.length > 0) {
          agentId = agent.userId;
          agentName = agent.user.name;
          slots = candidate;
          break;
        }
      }
    }

    if (slots.length === 0) {
      return { slots: [], reason: 'No viewing slots are available in the next few days.' };
    }

    return {
      slots: slots.slice(0, 6),
      agentId,
      agentName,
      propertyId: propertyId ?? null,
    };
  }

  private async bookViewing(input: JsonObject, context: AiToolContext): Promise<JsonObject> {
    const propertyId = asString(input.propertyId);
    const startsAt = asString(input.startsAt);
    if (!propertyId) throw new Error('A property is required to book a viewing.');
    if (!startsAt) throw new Error('A viewing time is required.');

    const viewing = await this.scheduling.book({
      agencyId: context.agencyId,
      leadId: context.leadId,
      propertyId,
      agentId: asString(input.agentId),
      startsAt,
      notes: asString(input.notes),
    });

    const agency = await this.prisma.agency.findUnique({ where: { id: context.agencyId } });
    return {
      viewing: {
        id: viewing.id,
        reference: viewing.reference,
        startsAt: viewing.startsAt.toISOString(),
        endsAt: viewing.endsAt.toISOString(),
        status: viewing.status,
        propertyTitle: viewing.property.title,
        propertyCommunity: viewing.property.community,
        propertyPrice: formatAed(viewing.property.priceMinor),
        agentName: viewing.agent.name,
        agentEmail: viewing.agent.email,
        manageUrl: `${process.env.WEB_URL ?? 'http://localhost:3001'}/viewing/${viewing.manageToken}`,
        confirmation: formatDateTime(viewing.startsAt, agency?.timezone ?? 'Asia/Dubai'),
      },
    };
  }

  private async handoverToAgent(input: JsonObject, context: AiToolContext): Promise<JsonObject> {
    const conversation = await this.prisma.aiConversation.findUnique({
      where: { id: context.conversationId },
      include: { lead: true },
    });
    if (!conversation) throw new Error('Conversation not found.');

    const agentId =
      conversation.assignedAgentId ??
      conversation.lead.assignedToId ??
      (await this.scheduling.pickAgent(context.agencyId, conversation.leadId));
    const agent = await this.prisma.user.findUnique({
      where: { id: agentId },
      select: { id: true, name: true, email: true },
    });
    if (!agent) throw new Error('No agent is available.');

    const reason = asString(input.reason) ?? 'Lead requested a human agent';
    const summary = asString(input.summary) ?? conversation.summary;

    await this.prisma.$transaction([
      this.prisma.aiConversation.update({
        where: { id: conversation.id },
        data: {
          mode: 'HUMAN',
          assignedAgentId: agentId,
          summary: summary ?? null,
        },
      }),
      this.prisma.lead.update({
        where: { id: conversation.leadId },
        data: {
          status: 'HANDED_OVER',
          assignedToId: agentId,
          assignedAt: conversation.lead.assignedAt ?? new Date(),
          lastActivityAt: new Date(),
        },
      }),
      this.prisma.leadStatusHistory.create({
        data: {
          leadId: conversation.leadId,
          fromStatus: conversation.lead.status,
          toStatus: 'HANDED_OVER',
          reason,
        },
      }),
      this.prisma.leadAssignment.create({
        data: { leadId: conversation.leadId, agentId, reason },
      }),
    ]);

    await this.notifications.create({
      agencyId: context.agencyId,
      userId: agentId,
      leadId: conversation.leadId,
      type: 'HANDOVER',
      title: 'Conversation handed to you',
      body: `${conversation.lead.firstName} ${conversation.lead.lastName ?? ''} asked for a human. ${reason}`,
      metadata: { conversationId: conversation.id },
    });

    return {
      agentName: agent.name,
      agentEmail: agent.email,
      mode: 'HUMAN',
      reason,
    };
  }

  private async scheduleFollowUp(input: JsonObject, context: AiToolContext): Promise<JsonObject> {
    const lead = await this.prisma.lead.findFirst({
      where: { id: context.leadId, agencyId: context.agencyId },
    });
    if (!lead) throw new Error('Lead not found.');
    if (!lead.consentEmail) {
      throw new Error('The lead has not given consent for follow-up messages.');
    }
    const sequence = await this.followUps.enroll(
      lead.id,
      context.agencyId,
      asString(input.reason) ?? 'Scheduled by AI assistant',
    );
    return {
      sequenceId: sequence?.id ?? null,
      status: sequence?.status ?? 'ACTIVE',
      messages: sequence?.messages?.length ?? 0,
    };
  }

  private async stopFollowUp(input: JsonObject, context: AiToolContext): Promise<JsonObject> {
    await this.followUps.stop(
      context.leadId,
      context.agencyId,
      asString(input.reason) ?? 'Stopped by AI assistant',
    );
    return { stopped: true };
  }

  private async createSupportTicket(input: JsonObject, context: AiToolContext): Promise<JsonObject> {
    const subject = asString(input.subject) ?? 'Question needs a human answer';
    const description = asString(input.description) ?? subject;
    const ticket = await this.prisma.supportTicket.create({
      data: {
        agencyId: context.agencyId,
        leadId: context.leadId,
        conversationId: context.conversationId,
        subject,
        description,
      },
    });
    await this.notifications.createForManagers(context.agencyId, {
      leadId: context.leadId,
      type: 'SYSTEM',
      title: `Support ticket: ${subject}`,
      body: description,
      metadata: { ticketId: ticket.id },
    });
    return { ticketId: ticket.id, status: ticket.status };
  }

  private async rescheduleOrCancel(input: JsonObject, context: AiToolContext): Promise<JsonObject> {
    const action = (asString(input.action) ?? '').toUpperCase();
    const viewingId = asString(input.viewingId);
    const manageToken = asString(input.manageToken);
    let viewing = viewingId
      ? await this.prisma.viewing.findFirst({
          where: { id: viewingId, agencyId: context.agencyId },
        })
      : manageToken
        ? await this.prisma.viewing.findUnique({ where: { manageToken } })
        : await this.prisma.viewing.findFirst({
            where: { leadId: context.leadId, agencyId: context.agencyId },
            orderBy: { startsAt: 'desc' },
          });
    if (!viewing) throw new Error('No viewing found to change.');

    if (action === 'CANCEL') {
      await this.scheduling.cancel(context.agencyId, viewing.id, undefined, 'Cancelled by lead in chat');
      return { cancelled: true, reference: viewing.reference };
    }

    const startsAt = asString(input.startsAt);
    if (!startsAt) throw new Error('A new time is required to reschedule.');
    const updated = await this.scheduling.reschedule(
      context.agencyId,
      viewing.id,
      startsAt,
      undefined,
    );
    const agency = await this.prisma.agency.findUnique({ where: { id: context.agencyId } });
    return {
      rescheduled: true,
      reference: updated.reference,
      startsAt: updated.startsAt.toISOString(),
      confirmation: formatDateTime(updated.startsAt, agency?.timezone ?? 'Asia/Dubai'),
    };
  }

  private async optOutLead(input: JsonObject, context: AiToolContext): Promise<JsonObject> {
    const lead = await this.prisma.lead.findFirst({
      where: { id: context.leadId, agencyId: context.agencyId },
    });
    if (!lead) throw new Error('Lead not found.');

    const optOut = await this.prisma.optOut.upsert({
      where: { leadId: lead.id },
      update: { reason: asString(input.reason) ?? 'Requested in chat' },
      create: {
        leadId: lead.id,
        token: token(24),
        email: lead.email,
        reason: asString(input.reason) ?? 'Requested in chat',
        source: 'AI_CHAT',
      },
    });

    await this.prisma.lead.update({
      where: { id: lead.id },
      data: {
        status: 'OPTED_OUT',
        nextFollowUpAt: null,
        lastActivityAt: new Date(),
        consentEmail: false,
      },
    });
    await this.followUps.stop(lead.id, context.agencyId, 'Lead opted out');
    await this.prisma.consentRecord.create({
      data: { leadId: lead.id, channel: 'EMAIL', granted: false, source: 'AI_CHAT' },
    });
    await this.audit.log({
      agencyId: context.agencyId,
      action: 'lead.opted_out',
      entity: 'Lead',
      entityId: lead.id,
      after: { optOutId: optOut.id },
    });
    return { optedOut: true };
  }
}
