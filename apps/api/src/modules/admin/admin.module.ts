import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import type { AuthUser } from '../../common/auth/auth-user.interface';
import type { AgencyStatus, Plan } from '@propflow/shared';
import { Roles } from '../../common/auth/roles.decorator';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async overview() {
    const [
      totalAgencies,
      pendingAgencies,
      approvedAgencies,
      suspendedAgencies,
      totalUsers,
      totalProperties,
      totalLeads,
      totalConversations,
      totalViewings,
      openTickets,
      recentAgencies,
      recentAudit,
    ] = await Promise.all([
      this.prisma.agency.count(),
      this.prisma.agency.count({ where: { status: 'PENDING' } }),
      this.prisma.agency.count({ where: { status: 'APPROVED' } }),
      this.prisma.agency.count({ where: { status: 'SUSPENDED' } }),
      this.prisma.user.count(),
      this.prisma.property.count(),
      this.prisma.lead.count(),
      this.prisma.aiConversation.count(),
      this.prisma.viewing.count(),
      this.prisma.supportTicket.count({ where: { status: 'OPEN' } }),
      this.prisma.agency.findMany({
        orderBy: { createdAt: 'desc' },
        take: 6,
        include: {
          _count: { select: { properties: true, leads: true, members: true } },
          members: {
            where: { role: 'AGENCY_OWNER' },
            take: 1,
            include: { user: { select: { name: true, email: true } } },
          },
        },
      }),
      this.prisma.auditLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 12,
        include: {
          actor: { select: { name: true, email: true } },
          agency: { select: { name: true, slug: true } },
        },
      }),
    ]);

    const plans = await this.prisma.agency.groupBy({
      by: ['plan'],
      _count: { _all: true },
    });

    return {
      kpis: {
        totalAgencies,
        pendingAgencies,
        approvedAgencies,
        suspendedAgencies,
        totalUsers,
        totalProperties,
        totalLeads,
        totalConversations,
        totalViewings,
        openTickets,
      },
      plans: plans.map((plan) => ({ plan: plan.plan, count: plan._count._all })),
      recentAgencies,
      recentAudit,
    };
  }

  async agencies(query: { status?: AgencyStatus; search?: string }) {
    const where: Record<string, unknown> = {};
    if (query.status) where.status = query.status;
    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { slug: { contains: query.search, mode: 'insensitive' } },
        { email: { contains: query.search, mode: 'insensitive' } },
      ];
    }
    const agencies = await this.prisma.agency.findMany({
      where,
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      include: {
        _count: {
          select: {
            properties: true,
            leads: true,
            members: true,
            conversations: true,
            viewings: true,
          },
        },
        members: {
          where: { role: 'AGENCY_OWNER' },
          take: 1,
          include: { user: { select: { id: true, name: true, email: true, lastLoginAt: true } } },
        },
        settings: { select: { quietHoursEnabled: true, autoAssign: true } },
      },
    });
    return agencies.map((agency) => ({
      ...agency,
      owner: agency.members[0]?.user ?? null,
    }));
  }

  async agency(id: string) {
    const agency = await this.prisma.agency.findUnique({
      where: { id },
      include: {
        settings: true,
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                lastLoginAt: true,
                isActive: true,
                createdAt: true,
              },
            },
          },
        },
        _count: {
          select: {
            properties: true,
            leads: true,
            conversations: true,
            viewings: true,
            followUpSequences: true,
          },
        },
        auditLogs: {
          orderBy: { createdAt: 'desc' },
          take: 20,
          include: { actor: { select: { name: true, email: true } } },
        },
      },
    });
    if (!agency) throw new NotFoundException('Agency not found.');
    return agency;
  }

  async setStatus(actor: AuthUser, id: string, status: AgencyStatus, reason?: string) {
    const agency = await this.prisma.agency.findUnique({ where: { id } });
    if (!agency) throw new NotFoundException('Agency not found.');
    if (agency.status === status) return agency;
    if (status === 'REJECTED' && !reason) {
      throw new BadRequestException('Please give a reason for rejecting this agency.');
    }

    const updated = await this.prisma.agency.update({
      where: { id },
      data: {
        status,
        approvedAt: status === 'APPROVED' ? new Date() : agency.approvedAt,
        rejectionReason: status === 'REJECTED' ? reason : null,
      },
    });

    if (status === 'APPROVED' && agency.status === 'PENDING') {
      await this.prisma.notification.createMany({
        data: (
          await this.prisma.agencyMember.findMany({
            where: { agencyId: id, role: 'AGENCY_OWNER' },
            select: { userId: true },
          })
        ).map((member) => ({
          agencyId: id,
          userId: member.userId,
          type: 'SYSTEM' as const,
          title: 'Your agency is approved',
          body: 'Your agency is now live on PropFlow AI. Your public listings page is ready to share.',
        })),
      });
    }

    await this.auditService.log({
      agencyId: id,
      actorId: actor.sub,
      action: `agency.${status.toLowerCase()}`,
      entity: 'Agency',
      entityId: id,
      before: { status: agency.status },
      after: { status, reason },
    });
    return updated;
  }

  async setPlan(actor: AuthUser, id: string, plan: Plan) {
    const agency = await this.prisma.agency.findUnique({ where: { id } });
    if (!agency) throw new NotFoundException('Agency not found.');
    const updated = await this.prisma.agency.update({ where: { id }, data: { plan } });
    await this.auditService.log({
      agencyId: id,
      actorId: actor.sub,
      action: 'agency.plan_changed',
      entity: 'Agency',
      entityId: id,
      before: { plan: agency.plan },
      after: { plan },
    });
    return updated;
  }

  async users(query: { search?: string; role?: string }) {
    const where: Record<string, unknown> = {};
    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { email: { contains: query.search, mode: 'insensitive' } },
      ];
    }
    if (query.role) {
      where.memberships = { some: { role: query.role as never } };
    }
    return this.prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: {
        id: true,
        name: true,
        email: true,
        isPlatformAdmin: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
        memberships: {
          include: { agency: { select: { id: true, name: true, slug: true, status: true } } },
        },
      },
    });
  }

  async tickets() {
    return this.prisma.supportTicket.findMany({
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      take: 100,
      include: {
        agency: { select: { id: true, name: true, slug: true } },
        lead: { select: { id: true, reference: true, firstName: true, lastName: true } },
        assignedTo: { select: { id: true, name: true } },
      },
    });
  }

  async setTicketStatus(actor: AuthUser, id: string, status: string) {
    const ticket = await this.prisma.supportTicket.findUnique({ where: { id } });
    if (!ticket) throw new NotFoundException('Ticket not found.');
    const updated = await this.prisma.supportTicket.update({
      where: { id },
      data: { status },
    });
    await this.auditService.log({
      agencyId: ticket.agencyId,
      actorId: actor.sub,
      action: 'support_ticket.status_changed',
      entity: 'SupportTicket',
      entityId: id,
      before: { status: ticket.status },
      after: { status },
    });
    return updated;
  }

  async auditLogs() {
    return this.prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 150,
      include: {
        actor: { select: { name: true, email: true } },
        agency: { select: { name: true, slug: true } },
      },
    });
  }
}

@Controller('admin')
@Roles('PLATFORM_ADMIN')
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get('overview')
  async overview() {
    return this.admin.overview();
  }

  @Get('agencies')
  async agencies(
    @Query('status') status?: AgencyStatus,
    @Query('search') search?: string,
  ) {
    return this.admin.agencies({ status, search });
  }

  @Get('agencies/:id')
  async agency(@Param('id') id: string) {
    return this.admin.agency(id);
  }

  @Post('agencies/:id/approve')
  async approve(@CurrentUser() actor: AuthUser, @Param('id') id: string) {
    return this.admin.setStatus(actor, id, 'APPROVED');
  }

  @Post('agencies/:id/suspend')
  async suspend(@CurrentUser() actor: AuthUser, @Param('id') id: string) {
    return this.admin.setStatus(actor, id, 'SUSPENDED');
  }

  @Post('agencies/:id/reactivate')
  async reactivate(@CurrentUser() actor: AuthUser, @Param('id') id: string) {
    return this.admin.setStatus(actor, id, 'APPROVED');
  }

  @Post('agencies/:id/reject')
  async reject(
    @CurrentUser() actor: AuthUser,
    @Param('id') id: string,
    @Body() body: { reason: string },
  ) {
    return this.admin.setStatus(actor, id, 'REJECTED', body?.reason);
  }

  @Patch('agencies/:id/plan')
  async plan(
    @CurrentUser() actor: AuthUser,
    @Param('id') id: string,
    @Body() body: { plan: Plan },
  ) {
    return this.admin.setPlan(actor, id, body.plan);
  }

  @Get('users')
  async users(@Query('search') search?: string, @Query('role') role?: string) {
    return this.admin.users({ search, role });
  }

  @Get('tickets')
  async tickets() {
    return this.admin.tickets();
  }

  @Patch('tickets/:id')
  async ticketStatus(
    @CurrentUser() actor: AuthUser,
    @Param('id') id: string,
    @Body() body: { status: string },
  ) {
    return this.admin.setTicketStatus(actor, id, body.status);
  }

  @Get('audit')
  async auditLogs() {
    return this.admin.auditLogs();
  }
}

@Module({
  imports: [AuditModule],
  providers: [AdminService],
  controllers: [AdminController],
})
export class AdminModule {}
