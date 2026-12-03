import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { FollowUpsService } from '../follow-ups/follow-ups.service';
import { AuditService } from '../audit/audit.service';
import { token } from '../../common/utils/reference';
import type { AuthUser } from '../../common/auth/auth-user.interface';
import type { LeadStatus } from '@propflow/shared';
import { LeadQueryDto } from './leads.dto';

@Injectable()
export class LeadsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly followUps: FollowUpsService,
    private readonly audit: AuditService,
  ) {}

  private scope(user: AuthUser) {
    return user.role === 'AGENT' ? { assignedToId: user.sub } : {};
  }

  private async findAccessible(agencyId: string, user: AuthUser, id: string) {
    const lead = await this.prisma.lead.findFirst({
      where: { id, agencyId, ...this.scope(user) },
    });
    if (!lead) throw new NotFoundException('Lead not found.');
    return lead;
  }

  async list(agencyId: string, user: AuthUser, query: LeadQueryDto) {
    const page = query.page ?? 1;
    const pageSize = Math.min(query.pageSize ?? 25, 100);
    const where: Record<string, unknown> = { agencyId, ...this.scope(user) };
    if (query.status) where.status = query.status;
    if (query.temperature) where.temperature = query.temperature;
    if (query.assignedToId) where.assignedToId = query.assignedToId;
    if (query.search) {
      where.OR = [
        { firstName: { contains: query.search, mode: 'insensitive' } },
        { lastName: { contains: query.search, mode: 'insensitive' } },
        { email: { contains: query.search, mode: 'insensitive' } },
        { phone: { contains: query.search, mode: 'insensitive' } },
        { reference: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.lead.findMany({
        where,
        orderBy:
          query.sort === 'recent'
            ? [{ lastActivityAt: 'desc' }]
            : [{ score: 'desc' }, { lastActivityAt: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          assignedTo: { select: { id: true, name: true, email: true, avatarUrl: true } },
          preferences: true,
          primaryProperty: {
            select: {
              id: true,
              title: true,
              community: true,
              priceMinor: true,
              images: { take: 1, orderBy: { sortOrder: 'asc' } },
            },
          },
          conversations: {
            orderBy: { lastMessageAt: 'desc' },
            take: 1,
            include: { messages: { orderBy: { createdAt: 'desc' }, take: 1 } },
          },
          followUpSequence: { select: { id: true, status: true } },
          _count: { select: { viewings: true } },
        },
      }),
      this.prisma.lead.count({ where }),
    ]);

    return {
      items: items.map((lead) => {
        const conversation = lead.conversations[0];
        const lastMessage = conversation?.messages[0] ?? null;
        return {
          ...lead,
          lastMessage,
          lastMessageRole: lastMessage?.role ?? null,
          conversationMode: conversation?.mode ?? null,
          conversationId: conversation?.id ?? null,
        };
      }),
      total,
      page,
      pageSize,
    };
  }

  async detail(agencyId: string, user: AuthUser, id: string) {
    const lead = await this.prisma.lead.findFirst({
      where: { id, agencyId, ...this.scope(user) },
      include: {
        assignedTo: { select: { id: true, name: true, email: true, avatarUrl: true } },
        primaryProperty: {
          include: { images: { orderBy: { sortOrder: 'asc' } } },
        },
        preferences: true,
        scores: { orderBy: { createdAt: 'desc' }, take: 8 },
        notes: {
          orderBy: { createdAt: 'desc' },
          include: { author: { select: { id: true, name: true, avatarUrl: true } } },
        },
        statusHistory: {
          orderBy: { createdAt: 'desc' },
          take: 30,
          include: { changedBy: { select: { id: true, name: true } } },
        },
        assignments: {
          orderBy: { createdAt: 'desc' },
          include: {
            agent: { select: { id: true, name: true } },
            assignedBy: { select: { id: true, name: true } },
          },
        },
        propertyLinks: {
          include: {
            property: {
              select: {
                id: true,
                title: true,
                community: true,
                priceMinor: true,
                status: true,
                images: { take: 1, orderBy: { sortOrder: 'asc' } },
              },
            },
          },
        },
        conversations: {
          orderBy: { lastMessageAt: 'desc' },
          include: {
            assignedAgent: { select: { id: true, name: true } },
            messages: { orderBy: { createdAt: 'asc' } },
            _count: { select: { toolCalls: true } },
          },
        },
        viewings: {
          orderBy: { startsAt: 'desc' },
          include: {
            property: { select: { id: true, title: true, community: true, images: { take: 1 } } },
            agent: { select: { id: true, name: true } },
          },
        },
        followUpSequence: {
          include: { messages: { orderBy: { day: 'asc' } } },
        },
        optOut: true,
        consentRecords: { orderBy: { createdAt: 'desc' }, take: 10 },
      },
    });
    if (!lead) throw new NotFoundException('Lead not found.');
    return lead;
  }

  async updateStatus(
    agencyId: string,
    user: AuthUser,
    id: string,
    status: LeadStatus,
    reason?: string,
  ) {
    const lead = await this.findAccessible(agencyId, user, id);
    if (lead.status === status) return lead;

    const updated = await this.prisma.$transaction(async (tx) => {
      const next = await tx.lead.update({
        where: { id },
        data: { status, lastActivityAt: new Date(), ...(status === 'OPTED_OUT' ? { nextFollowUpAt: null } : {}) },
      });
      await tx.leadStatusHistory.create({
        data: {
          leadId: id,
          fromStatus: lead.status,
          toStatus: status,
          changedById: user.sub,
          reason,
        },
      });
      return next;
    });

    if (['WON', 'LOST', 'OPTED_OUT'].includes(status)) {
      await this.followUps.stop(id, agencyId, `Lead marked ${status.toLowerCase()}`);
    }
    if (status === 'NURTURING' && updated.consentEmail && updated.email) {
      await this.followUps.enroll(id, agencyId, 'Marked as nurturing by agent');
    }

    await this.audit.log({
      agencyId,
      actorId: user.sub,
      action: 'lead.status_changed',
      entity: 'Lead',
      entityId: id,
      before: { status: lead.status },
      after: { status },
    });
    return updated;
  }

  async assign(agencyId: string, user: AuthUser, id: string, agentId: string, reason?: string) {
    const lead = await this.prisma.lead.findFirst({ where: { id, agencyId } });
    if (!lead) throw new NotFoundException('Lead not found.');
    const agent = await this.prisma.agencyMember.findFirst({
      where: { agencyId, userId: agentId, isActive: true },
      include: { user: true },
    });
    if (!agent) throw new NotFoundException('Agent not found in this agency.');

    await this.prisma.$transaction(async (tx) => {
      await tx.leadAssignment.updateMany({
        where: { leadId: id, isActive: true },
        data: { isActive: false, endedAt: new Date() },
      });
      await tx.leadAssignment.create({
        data: { leadId: id, agentId, assignedById: user.sub, reason },
      });
      await tx.lead.update({
        where: { id },
        data: { assignedToId: agentId, assignedAt: new Date(), lastActivityAt: new Date() },
      });
    });

    await this.notifications.create({
      agencyId,
      userId: agentId,
      leadId: id,
      type: 'NEW_LEAD',
      title: 'A lead was assigned to you',
      body: `${lead.firstName} ${lead.lastName ?? ''} (${lead.reference}) is now in your inbox.`,
    });

    await this.audit.log({
      agencyId,
      actorId: user.sub,
      action: 'lead.assigned',
      entity: 'Lead',
      entityId: id,
      before: { assignedToId: lead.assignedToId },
      after: { assignedToId: agentId, reason },
    });

    return this.detail(agencyId, user, id);
  }

  async addNote(agencyId: string, user: AuthUser, id: string, body: string) {
    await this.findAccessible(agencyId, user, id);
    return this.prisma.leadNote.create({
      data: { leadId: id, authorId: user.sub, body },
      include: { author: { select: { id: true, name: true, avatarUrl: true } } },
    });
  }

  async takeOver(agencyId: string, user: AuthUser, id: string) {
    const lead = await this.findAccessible(agencyId, user, id);
    let conversation = await this.prisma.aiConversation.findFirst({
      where: { leadId: id, agencyId },
      orderBy: { lastMessageAt: 'desc' },
    });
    if (!conversation) {
      conversation = await this.prisma.aiConversation.create({
        data: {
          agencyId,
          leadId: id,
          publicToken: token(32),
          mode: 'HUMAN',
          assignedAgentId: user.sub,
          state: { stage: 'QUALIFY' } as unknown as object,
          lastMessageAt: new Date(),
        },
      });
    } else {
      conversation = await this.prisma.aiConversation.update({
        where: { id: conversation.id },
        data: { mode: 'HUMAN', assignedAgentId: user.sub },
      });
    }

    await this.prisma.$transaction([
      this.prisma.lead.update({
        where: { id },
        data: {
          status: 'HANDED_OVER',
          assignedToId: user.sub,
          assignedAt: lead.assignedAt ?? new Date(),
          lastActivityAt: new Date(),
        },
      }),
      this.prisma.leadStatusHistory.create({
        data: {
          leadId: id,
          fromStatus: lead.status,
          toStatus: 'HANDED_OVER',
          changedById: user.sub,
          reason: 'Agent took over the conversation',
        },
      }),
    ]);

    return this.detail(agencyId, user, id);
  }

  async releaseToAi(agencyId: string, user: AuthUser, id: string) {
    const lead = await this.findAccessible(agencyId, user, id);
    const conversation = await this.prisma.aiConversation.findFirst({
      where: { leadId: id, agencyId },
      orderBy: { lastMessageAt: 'desc' },
    });
    if (!conversation) throw new NotFoundException('Conversation not found.');
    await this.prisma.aiConversation.update({
      where: { id: conversation.id },
      data: { mode: 'AI', assignedAgentId: null },
    });
    await this.prisma.lead.update({
      where: { id },
      data: { status: lead.status === 'HANDED_OVER' ? 'QUALIFYING' : lead.status },
    });
    return { ok: true };
  }

  async sendAgentMessage(agencyId: string, user: AuthUser, id: string, content: string) {
    const lead = await this.findAccessible(agencyId, user, id);
    let conversation = await this.prisma.aiConversation.findFirst({
      where: { leadId: id, agencyId },
      orderBy: { lastMessageAt: 'desc' },
    });
    if (!conversation) {
      conversation = await this.prisma.aiConversation.create({
        data: {
          agencyId,
          leadId: id,
          publicToken: token(32),
          mode: 'HUMAN',
          assignedAgentId: user.sub,
          state: { stage: 'QUALIFY' } as unknown as object,
          lastMessageAt: new Date(),
        },
      });
    } else if (conversation.mode !== 'HUMAN') {
      conversation = await this.prisma.aiConversation.update({
        where: { id: conversation.id },
        data: { mode: 'HUMAN', assignedAgentId: user.sub },
      });
      await this.prisma.lead.update({
        where: { id },
        data: { status: 'HANDED_OVER' },
      });
    }

    const message = await this.prisma.aiMessage.create({
      data: {
        conversationId: conversation.id,
        role: 'AGENT',
        agentId: user.sub,
        content,
      },
    });
    await this.prisma.aiConversation.update({
      where: { id: conversation.id },
      data: { lastMessageAt: new Date() },
    });
    await this.prisma.lead.update({
      where: { id },
      data: { lastActivityAt: new Date(), lastInboundAt: lead.lastInboundAt },
    });

    return {
      id: message.id,
      role: message.role,
      content: message.content,
      createdAt: message.createdAt.toISOString(),
    };
  }

  async optOut(agencyId: string, user: AuthUser, id: string, reason?: string) {
    const lead = await this.findAccessible(agencyId, user, id);
    await this.prisma.optOut.upsert({
      where: { leadId: id },
      update: { reason: reason ?? 'Added by staff' },
      create: {
        leadId: id,
        token: token(24),
        email: lead.email,
        reason: reason ?? 'Added by staff',
        source: 'STAFF',
      },
    });
    await this.prisma.lead.update({
      where: { id },
      data: { status: 'OPTED_OUT', nextFollowUpAt: null, consentEmail: false },
    });
    await this.followUps.stop(id, agencyId, 'Lead opted out');
    await this.prisma.consentRecord.create({
      data: { leadId: id, channel: 'EMAIL', granted: false, source: 'STAFF' },
    });
    return { ok: true };
  }

  async anonymize(agencyId: string, user: AuthUser, id: string) {
    const lead = await this.prisma.lead.findFirst({ where: { id, agencyId } });
    if (!lead) throw new NotFoundException('Lead not found.');
    await this.followUps.stop(id, agencyId, 'Lead data deleted');
    await this.prisma.$transaction([
      this.prisma.aiConversation.deleteMany({ where: { leadId: id } }),
      this.prisma.leadNote.deleteMany({ where: { leadId: id } }),
      this.prisma.optOut.deleteMany({ where: { leadId: id } }),
      this.prisma.lead.update({
        where: { id },
        data: {
          firstName: 'Deleted lead',
          lastName: null,
          email: null,
          phone: null,
          consentEmail: false,
          consentWhatsapp: false,
          status: 'LOST',
          unsubscribeToken: null,
        },
      }),
    ]);
    await this.audit.log({
      agencyId,
      actorId: user.sub,
      action: 'lead.anonymized',
      entity: 'Lead',
      entityId: id,
      after: { reason: 'Data deletion request' },
    });
    return { ok: true };
  }
}
