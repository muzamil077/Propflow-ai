import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { reference, token } from '../../common/utils/reference';
import { formatAed } from '@propflow/shared';
import type { AiProvider, AiState, AiTurn, ChatCard, ListingCard } from './ai.types';
import { AI_PROVIDER } from './ai.types';
import { AiToolsService } from './ai-tools.service';

interface PropertyContext {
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
}

@Injectable()
export class AiService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tools: AiToolsService,
    @Inject(AI_PROVIDER) private readonly provider: AiProvider,
  ) {}

  async createSession(agencySlug: string, propertyId?: string, source?: string, buyerId?: string) {
    const agency = await this.prisma.agency.findFirst({
      where: { slug: agencySlug, status: 'APPROVED' },
    });
    if (!agency) throw new NotFoundException('Agency not found or not approved.');

    const buyer = buyerId
      ? await this.prisma.user.findFirst({
          where: { id: buyerId, isBuyer: true, isActive: true },
          select: { id: true, name: true, email: true, phone: true },
        })
      : null;
    const buyerName = buyer?.name.trim().split(/\s+/) ?? [];
    const buyerFirstName = buyerName[0] || 'Buyer';
    const buyerLastName = buyerName.slice(1).join(' ') || null;

    let property = null;
    if (propertyId) {
      property = await this.prisma.property.findFirst({
        where: {
          id: propertyId,
          agencyId: agency.id,
          status: { in: ['AVAILABLE', 'RESERVED'] },
          lastConfirmedAt: { gte: new Date(Date.now() - 45 * 86_400_000) },
        },
        include: { images: { take: 1, orderBy: { sortOrder: 'asc' } } },
      });
    }

    const intent = property ? (property.purpose === 'RENT' ? 'RENT' : 'BUY') : 'UNKNOWN';

    const lead = await this.prisma.lead.create({
      data: {
        agencyId: agency.id,
        reference: reference('LD'),
        firstName: buyer ? buyerFirstName : 'Website visitor',
        lastName: buyer ? buyerLastName : null,
        email: buyer?.email ?? null,
        phone: buyer?.phone ?? null,
        buyerId: buyer?.id ?? null,
        source: source === 'WEBSITE_FORM' ? 'WEBSITE_FORM' : 'WEBSITE_CHAT',
        status: 'NEW',
        intent,
        primaryPropertyId: property?.id,
        unsubscribeToken: token(24),
        lastActivityAt: new Date(),
        ...(property
          ? {
              propertyLinks: {
                create: { propertyId: property.id },
              },
            }
          : {}),
      },
    });

    const state: AiState = {
      stage: 'GREETING',
      intent,
      pendingPropertyId: property?.id,
      messageCount: 0,
    };

    const conversation = await this.prisma.aiConversation.create({
      data: {
        agencyId: agency.id,
        leadId: lead.id,
        propertyId: property?.id,
        publicToken: token(32),
        state: state as unknown as object,
      },
    });

    const turn = await this.provider.run({
      agency: {
        id: agency.id,
        name: agency.name,
        timezone: agency.timezone,
        brandColor: agency.brandColor,
      },
      lead: {
        id: lead.id,
        firstName: lead.firstName,
        lastName: lead.lastName,
        email: lead.email,
        phone: lead.phone,
        intent: lead.intent,
        status: lead.status,
        temperature: lead.temperature,
        score: lead.score,
      },
      conversationId: conversation.id,
      state,
      message: null,
      history: [],
      communities: await this.communities(agency.id),
      propertyContext: property ? this.toPropertyContext(property) : null,
      tools: this.tools,
    });

    const messages = await this.saveTurn(conversation.id, turn);
    await this.prisma.aiConversation.update({
      where: { id: conversation.id },
      data: {
        state: turn.state as unknown as object,
        lastMessageAt: new Date(),
      },
    });
    await this.recordUsage(agency.id, conversation.id, '', turn);

    return {
      token: conversation.publicToken,
      conversationId: conversation.id,
      mode: 'AI' as const,
      agency: {
        id: agency.id,
        name: agency.name,
        slug: agency.slug,
        brandColor: agency.brandColor,
        logoUrl: agency.logoUrl,
        phone: agency.phone,
      },
      lead: { id: lead.id, firstName: lead.firstName, reference: lead.reference },
      messages,
      quickReplies: turn.quickReplies ?? [],
      cards: turn.cards ?? [],
    };
  }

  async sendMessage(publicToken: string, content: string) {
    const conversation = await this.prisma.aiConversation.findUnique({
      where: { publicToken },
      include: {
        agency: true,
        lead: true,
        property: { include: { images: { take: 1, orderBy: { sortOrder: 'asc' } } } },
        messages: { orderBy: { createdAt: 'asc' }, take: 40 },
      },
    });
    if (!conversation) throw new NotFoundException('Chat session not found.');

    const userMessage = await this.prisma.aiMessage.create({
      data: { conversationId: conversation.id, role: 'USER', content },
    });

    await this.prisma.lead.update({
      where: { id: conversation.leadId },
      data: {
        lastInboundAt: new Date(),
        lastActivityAt: new Date(),
        ...(conversation.lead.status === 'NURTURING' ? { status: 'QUALIFYING' } : {}),
      },
    });

    // A reply always stops an active follow-up sequence.
    const sequence = await this.prisma.followUpSequence.findUnique({
      where: { leadId: conversation.leadId },
    });
    if (sequence?.status === 'ACTIVE') {
      await this.prisma.followUpSequence.update({
        where: { id: sequence.id },
        data: { status: 'STOPPED', stoppedAt: new Date(), stopReason: 'Lead replied' },
      });
      await this.prisma.followUpMessage.updateMany({
        where: { sequenceId: sequence.id, status: 'PENDING' },
        data: { status: 'CANCELLED' },
      });
      await this.prisma.lead.update({
        where: { id: conversation.leadId },
        data: { nextFollowUpAt: null },
      });
    }

    if (conversation.mode !== 'AI') {
      return {
        mode: conversation.mode,
        messages: [this.mapMessage(userMessage)],
        quickReplies: [],
        cards: [],
      };
    }

    const state = (conversation.state as unknown as AiState) ?? { stage: 'GREETING' };
    const turn = await this.provider.run({
      agency: {
        id: conversation.agency.id,
        name: conversation.agency.name,
        timezone: conversation.agency.timezone,
        brandColor: conversation.agency.brandColor,
      },
      lead: {
        id: conversation.lead.id,
        firstName: conversation.lead.firstName,
        lastName: conversation.lead.lastName,
        email: conversation.lead.email,
        phone: conversation.lead.phone,
        intent: conversation.lead.intent,
        status: conversation.lead.status,
        temperature: conversation.lead.temperature,
        score: conversation.lead.score,
      },
      conversationId: conversation.id,
      state,
      message: content,
      history: conversation.messages.map((message) => ({
        role: message.role,
        content: message.content,
      })),
      communities: await this.communities(conversation.agencyId),
      propertyContext: conversation.property ? this.toPropertyContext(conversation.property) : null,
      tools: this.tools,
    });

    const messages = await this.saveTurn(conversation.id, turn);
    const mode = turn.mode ?? (turn.handover ? 'HUMAN' : 'AI');

    await this.prisma.aiConversation.update({
      where: { id: conversation.id },
      data: {
        state: turn.state as unknown as object,
        mode,
        lastMessageAt: new Date(),
        ...(mode === 'CLOSED' ? { summary: 'Lead opted out' } : {}),
      },
    });

    await this.recordUsage(conversation.agencyId, conversation.id, content, turn);

    return {
      mode,
      messages,
      quickReplies: turn.quickReplies ?? [],
      cards: turn.cards ?? [],
    };
  }

  async getConversation(publicToken: string, after?: string) {
    const conversation = await this.prisma.aiConversation.findUnique({
      where: { publicToken },
      include: {
        agency: { select: { id: true, name: true, slug: true, brandColor: true, logoUrl: true, phone: true, timezone: true } },
        lead: { select: { id: true, firstName: true, reference: true } },
        assignedAgent: { select: { id: true, name: true } },
        messages: {
          orderBy: { createdAt: 'asc' },
          ...(after ? { where: { createdAt: { gt: new Date(after) } } } : {}),
        },
      },
    });
    if (!conversation) throw new NotFoundException('Chat session not found.');

    const lastAssistant = [...conversation.messages]
      .reverse()
      .find((message) => message.role === 'ASSISTANT');
    const metadata = (lastAssistant?.metadata ?? {}) as {
      quickReplies?: string[];
      cards?: ChatCard[];
    };

    return {
      mode: conversation.mode,
      agency: conversation.agency,
      lead: conversation.lead,
      assignedAgent: conversation.assignedAgent,
      messages: conversation.messages.map((message) => this.mapMessage(message)),
      quickReplies: conversation.mode === 'AI' ? metadata.quickReplies ?? [] : [],
      cards: conversation.mode === 'AI' ? metadata.cards ?? [] : [],
    };
  }

  async communities(agencyId: string): Promise<string[]> {
    const rows = await this.prisma.property.findMany({
      where: {
        agencyId,
        status: { in: ['AVAILABLE', 'RESERVED'] },
        lastConfirmedAt: { gte: new Date(Date.now() - 45 * 86_400_000) },
      },
      select: { community: true },
      distinct: ['community'],
      orderBy: { community: 'asc' },
    });
    return rows.map((row) => row.community);
  }

  private toPropertyContext(property: {
    id: string;
    reference: string;
    title: string;
    community: string;
    priceMinor: bigint;
    purpose: string;
    status: string;
    bedrooms: number;
    bathrooms: number;
    sizeSqft: number;
  }): PropertyContext {
    return {
      id: property.id,
      reference: property.reference,
      title: property.title,
      community: property.community,
      price: formatAed(property.priceMinor),
      purpose: property.purpose,
      status: property.status,
      bedrooms: property.bedrooms,
      bathrooms: property.bathrooms,
      sizeSqft: property.sizeSqft,
    };
  }

  private async saveTurn(conversationId: string, turn: AiTurn) {
    const replies = turn.replies.filter((reply) => reply.trim().length > 0);
    const saved = [];
    for (let index = 0; index < replies.length; index += 1) {
      const isLast = index === replies.length - 1;
      const message = await this.prisma.aiMessage.create({
        data: {
          conversationId,
          role: 'ASSISTANT',
          content: replies[index],
          metadata: isLast
            ? ({
                quickReplies: turn.quickReplies ?? [],
                cards: turn.cards ?? [],
              } as unknown as object)
            : undefined,
        },
      });
      saved.push(this.mapMessage(message));
    }
    return saved;
  }

  private mapMessage(message: {
    id: string;
    role: string;
    content: string;
    createdAt: Date;
    metadata?: unknown;
  }) {
    return {
      id: message.id,
      role: message.role,
      content: message.content,
      createdAt: message.createdAt.toISOString(),
      metadata: message.metadata ?? null,
    };
  }

  private async recordUsage(
    agencyId: string,
    conversationId: string,
    input: string,
    turn: AiTurn,
  ) {
    const inputTokens = Math.ceil(input.length / 4);
    const outputTokens = Math.ceil(turn.replies.join(' ').length / 4);
    await this.prisma.aiUsageEvent.create({
      data: {
        agencyId,
        conversationId,
        provider: this.provider.name,
        model: process.env.AI_MODEL ?? 'mock-propflow-v1',
        inputTokens,
        outputTokens,
        costUsd: 0,
      },
    });
  }
}
