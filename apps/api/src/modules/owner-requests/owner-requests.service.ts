import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import { UpdateOwnerRequestDto } from './owner-requests.dto';

@Injectable()
export class OwnerRequestsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  async list(agencyId: string, filters: { status?: string; search?: string } = {}) {
    const where: Record<string, unknown> = { agencyId };
    if (filters.status) where.status = filters.status;
    if (filters.search) {
      where.OR = [
        { name: { contains: filters.search, mode: 'insensitive' } },
        { email: { contains: filters.search, mode: 'insensitive' } },
        { community: { contains: filters.search, mode: 'insensitive' } },
        { reference: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    const [items, counts] = await Promise.all([
      this.prisma.ownerRequest.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }],
        include: {
          assignedTo: { select: { id: true, name: true, email: true, avatarUrl: true } },
        },
      }),
      this.prisma.ownerRequest.groupBy({
        by: ['status'],
        where: { agencyId },
        _count: { status: true },
      }),
    ]);

    return {
      items: items.map((item) => ({
        ...item,
        expectedPriceMinor: item.expectedPriceMinor?.toString() ?? null,
      })),
      counts: Object.fromEntries(
        counts.map((row) => [row.status, row._count.status]),
      ) as Record<string, number>,
    };
  }

  async update(agencyId: string, actorId: string, id: string, dto: UpdateOwnerRequestDto) {
    const existing = await this.prisma.ownerRequest.findFirst({ where: { id, agencyId } });
    if (!existing) throw new NotFoundException('Owner request not found.');

    if (dto.assignedToId) {
      const member = await this.prisma.agencyMember.findFirst({
        where: {
          agencyId,
          userId: dto.assignedToId,
          isActive: true,
          user: { isActive: true },
        },
        select: { userId: true },
      });
      if (!member) throw new NotFoundException('That team member is not part of this agency.');
    }

    const updated = await this.prisma.ownerRequest.update({
      where: { id },
      data: {
        status: dto.status,
        assignedToId:
          dto.assignedToId === undefined ? undefined : dto.assignedToId || null,
        notes: dto.notes?.trim() || undefined,
      },
      include: {
        assignedTo: { select: { id: true, name: true, email: true, avatarUrl: true } },
      },
    });

    await this.audit.log({
      agencyId,
      actorId,
      action: 'owner_request.updated',
      entity: 'OwnerRequest',
      entityId: id,
      before: {
        status: existing.status,
        assignedToId: existing.assignedToId,
      },
      after: {
        status: updated.status,
        assignedToId: updated.assignedToId,
      },
    });

    if (dto.assignedToId && dto.assignedToId !== existing.assignedToId) {
      await this.notifications.create({
        agencyId,
        userId: dto.assignedToId,
        type: 'NEW_LEAD',
        title: 'Owner request assigned to you',
        body: `${updated.name} · ${updated.community} · ${updated.reference}`,
        metadata: { ownerRequestId: updated.id },
      });
    }

    return {
      ...updated,
      expectedPriceMinor: updated.expectedPriceMinor?.toString() ?? null,
    };
  }
}
