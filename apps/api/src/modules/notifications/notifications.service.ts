import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import type { NotificationType } from '@propflow/shared';

export interface CreateNotificationInput {
  agencyId: string;
  userId?: string | null;
  leadId?: string | null;
  type: NotificationType;
  title: string;
  body: string;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(input: CreateNotificationInput) {
    return this.prisma.notification.create({
      data: {
        agencyId: input.agencyId,
        userId: input.userId ?? null,
        leadId: input.leadId ?? null,
        type: input.type,
        title: input.title,
        body: input.body,
        metadata: (input.metadata ?? undefined) as object | undefined,
      },
    });
  }

  async createForManagers(
    agencyId: string,
    input: Omit<CreateNotificationInput, 'agencyId' | 'userId'>,
  ) {
    const managers = await this.prisma.agencyMember.findMany({
      where: { agencyId, isActive: true, role: { in: ['AGENCY_OWNER', 'MANAGER'] } },
      select: { userId: true },
    });
    if (managers.length === 0) return [];
    return this.prisma.notification.createManyAndReturn({
      data: managers.map((member) => ({
        agencyId,
        userId: member.userId,
        leadId: input.leadId ?? null,
        type: input.type,
        title: input.title,
        body: input.body,
        metadata: (input.metadata ?? undefined) as object | undefined,
      })),
    });
  }

  async list(agencyId: string, userId: string, unreadOnly = false) {
    return this.prisma.notification.findMany({
      where: {
        agencyId,
        OR: [{ userId }, { userId: null }],
        ...(unreadOnly ? { isRead: false } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: { lead: { select: { id: true, reference: true, firstName: true, lastName: true } } },
    });
  }

  async unreadCount(agencyId: string, userId: string) {
    return this.prisma.notification.count({
      where: { agencyId, OR: [{ userId }, { userId: null }], isRead: false },
    });
  }

  async markRead(id: string, agencyId: string, userId: string) {
    return this.prisma.notification.updateMany({
      where: { id, agencyId, OR: [{ userId }, { userId: null }] },
      data: { isRead: true, readAt: new Date() },
    });
  }

  async markAllRead(agencyId: string, userId: string) {
    return this.prisma.notification.updateMany({
      where: { agencyId, OR: [{ userId }, { userId: null }], isRead: false },
      data: { isRead: true, readAt: new Date() },
    });
  }
}
