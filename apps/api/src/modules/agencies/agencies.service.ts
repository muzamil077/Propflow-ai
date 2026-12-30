import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { EmailService } from '../email/email.service';
import { token } from '../../common/utils/reference';
import type { AuthUser } from '../../common/auth/auth-user.interface';
import type { Role } from '@propflow/shared';
import {
  InviteMemberDto,
  UpdateAgencyDto,
  UpdateAgencySettingsDto,
  UpdateMemberDto,
} from './agencies.dto';

@Injectable()
export class AgenciesService {
  private readonly logger = new Logger(AgenciesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly email: EmailService,
  ) {}

  async getProfile(agencyId: string) {
    const agency = await this.prisma.agency.findUnique({
      where: { id: agencyId },
      include: {
        settings: true,
        _count: {
          select: {
            properties: true,
            leads: true,
            members: true,
            conversations: true,
            viewings: true,
          },
        },
      },
    });
    if (!agency) throw new NotFoundException('Agency not found.');
    return agency;
  }

  async updateProfile(agencyId: string, userId: string, dto: UpdateAgencyDto) {
    const before = await this.prisma.agency.findUnique({ where: { id: agencyId } });
    if (!before) throw new NotFoundException('Agency not found.');
    const agency = await this.prisma.agency.update({
      where: { id: agencyId },
      data: {
        name: dto.name,
        description: dto.description,
        phone: dto.phone,
        email: dto.email,
        website: dto.website,
        address: dto.address,
        city: dto.city,
        areasServed: dto.areasServed,
        brandColor: dto.brandColor,
        logoUrl: dto.logoUrl,
      },
      include: { settings: true },
    });
    await this.audit.log({
      agencyId,
      actorId: userId,
      action: 'agency.profile_updated',
      entity: 'Agency',
      entityId: agencyId,
      before: { name: before.name, brandColor: before.brandColor },
      after: { name: agency.name, brandColor: agency.brandColor },
    });
    return agency;
  }

  async updateSettings(agencyId: string, userId: string, dto: UpdateAgencySettingsDto) {
    if (
      dto.quietHoursStart &&
      dto.quietHoursEnd &&
      dto.quietHoursStart === dto.quietHoursEnd
    ) {
      throw new BadRequestException('Quiet hours start and end cannot be the same.');
    }
    const before = await this.prisma.agencySettings.findUnique({ where: { agencyId } });
    const settings = await this.prisma.agencySettings.upsert({
      where: { agencyId },
      update: {
        quietHoursEnabled: dto.quietHoursEnabled,
        quietHoursStart: dto.quietHoursStart,
        quietHoursEnd: dto.quietHoursEnd,
        viewingDurationMinutes: dto.viewingDurationMinutes,
        bufferMinutes: dto.bufferMinutes,
        maxFollowUps: dto.maxFollowUps,
        followUpDays: dto.followUpDays,
        autoAssign: dto.autoAssign,
        hotLeadThreshold: dto.hotLeadThreshold,
        consentText: dto.consentText,
      },
      create: {
        agencyId,
        quietHoursEnabled: dto.quietHoursEnabled ?? true,
        quietHoursStart: dto.quietHoursStart ?? '21:00',
        quietHoursEnd: dto.quietHoursEnd ?? '08:00',
        viewingDurationMinutes: dto.viewingDurationMinutes ?? 45,
        bufferMinutes: dto.bufferMinutes ?? 15,
        maxFollowUps: dto.maxFollowUps ?? 4,
        followUpDays: dto.followUpDays ?? [1, 3, 7, 14],
        autoAssign: dto.autoAssign ?? true,
        hotLeadThreshold: dto.hotLeadThreshold ?? 70,
        consentText: dto.consentText,
      },
    });
    await this.audit.log({
      agencyId,
      actorId: userId,
      action: 'agency.settings_updated',
      entity: 'AgencySettings',
      entityId: settings.id,
      before: before as unknown as object,
      after: settings as unknown as object,
    });
    return settings;
  }

  async team(agencyId: string) {
    const members = await this.prisma.agencyMember.findMany({
      where: { agencyId },
      orderBy: [{ role: 'asc' }, { createdAt: 'asc' }],
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            avatarUrl: true,
            lastLoginAt: true,
            isActive: true,
          },
        },
      },
    });

    const leadCounts = await this.prisma.lead.groupBy({
      by: ['assignedToId'],
      where: {
        agencyId,
        assignedToId: { not: null },
        status: { notIn: ['WON', 'LOST', 'OPTED_OUT'] },
      },
      _count: { _all: true },
    });
    const countMap = new Map(leadCounts.map((row) => [row.assignedToId, row._count._all]));

    const viewingCounts = await this.prisma.viewing.groupBy({
      by: ['agentId'],
      where: {
        agencyId,
        status: { in: ['SCHEDULED', 'CONFIRMED'] },
        startsAt: { gte: new Date() },
      },
      _count: { _all: true },
    });
    const viewingMap = new Map(viewingCounts.map((row) => [row.agentId, row._count._all]));

    return members.map((member) => ({
      ...member,
      activeLeads: countMap.get(member.userId) ?? 0,
      upcomingViewings: viewingMap.get(member.userId) ?? 0,
    }));
  }

  async invite(agencyId: string, actor: AuthUser, dto: InviteMemberDto) {
    const email = dto.email.toLowerCase().trim();
    const existingUser = await this.prisma.user.findUnique({ where: { email } });

    if (existingUser) {
      const existingMembership = await this.prisma.agencyMember.findUnique({
        where: { agencyId_userId: { agencyId, userId: existingUser.id } },
      });
      if (existingMembership) {
        throw new ConflictException('That person is already on your team.');
      }
      await this.prisma.agencyMember.create({
        data: { agencyId, userId: existingUser.id, role: dto.role, title: dto.title },
      });
      await this.audit.log({
        agencyId,
        actorId: actor.sub,
        action: 'team.member_added',
        entity: 'AgencyMember',
        entityId: existingUser.id,
        after: { email, role: dto.role },
      });
      return { invited: true, existingUser: true, email, role: dto.role };
    }

    const invitation = await this.prisma.invitation.create({
      data: {
        agencyId,
        email,
        role: dto.role,
        token: token(24),
        invitedById: actor.sub,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    try {
      await this.email.send({
        agencyId,
        to: email,
        subject: `You're invited to join ${actor.name}'s agency on PropFlow AI`,
        body: `Hi,\n\n${actor.name} invited you to join their team on PropFlow AI as ${dto.role.toLowerCase().replace('_', ' ')}.\n\nAccept your invitation: ${process.env.WEB_URL ?? 'http://localhost:3001'}/invite/${invitation.token}\n\nThis invitation expires in 7 days.\n\n— PropFlow AI`,
      });
    } catch (error) {
      // The invitation already exists; failure to email it must not hide the
      // invite link returned to the inviter.
      this.logger.warn(
        `Invitation email for ${email} failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }

    await this.audit.log({
      agencyId,
      actorId: actor.sub,
      action: 'team.invited',
      entity: 'Invitation',
      entityId: invitation.id,
      after: { email, role: dto.role },
    });

    return {
      invited: true,
      existingUser: false,
      email,
      role: dto.role,
      inviteUrl: `${process.env.WEB_URL ?? 'http://localhost:3001'}/invite/${invitation.token}`,
    };
  }

  async updateMember(
    agencyId: string,
    actor: AuthUser,
    memberId: string,
    dto: UpdateMemberDto,
  ) {
    const member = await this.prisma.agencyMember.findFirst({
      where: { id: memberId, agencyId },
      include: { user: true },
    });
    if (!member) throw new NotFoundException('Team member not found.');
    if (member.userId === actor.sub && dto.isActive === false) {
      throw new BadRequestException('You cannot deactivate your own account.');
    }
    if (member.role === 'AGENCY_OWNER' && dto.role && dto.role !== 'AGENCY_OWNER') {
      const owners = await this.prisma.agencyMember.count({
        where: { agencyId, role: 'AGENCY_OWNER', isActive: true },
      });
      if (owners <= 1) {
        throw new BadRequestException('An agency must keep at least one owner.');
      }
    }

    const updated = await this.prisma.agencyMember.update({
      where: { id: memberId },
      data: { role: dto.role, isActive: dto.isActive, title: dto.title },
      include: { user: { select: { id: true, name: true, email: true } } },
    });
    await this.audit.log({
      agencyId,
      actorId: actor.sub,
      action: 'team.member_updated',
      entity: 'AgencyMember',
      entityId: memberId,
      before: { role: member.role, isActive: member.isActive },
      after: { role: updated.role, isActive: updated.isActive },
    });
    return updated;
  }

  async invitations(agencyId: string) {
    return this.prisma.invitation.findMany({
      where: { agencyId, status: 'PENDING' },
      orderBy: { createdAt: 'desc' },
      include: { invitedBy: { select: { id: true, name: true } } },
    });
  }

  async emails(agencyId: string, status?: string) {
    return this.email.list(agencyId, status);
  }

  async auditLogs(agencyId: string) {
    return this.audit.list(agencyId, 100);
  }

  async agentOptions(agencyId: string) {
    const members = await this.prisma.agencyMember.findMany({
      where: { agencyId, isActive: true },
      include: {
        user: {
          select: { id: true, name: true, email: true, avatarUrl: true, isActive: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
    return members
      .filter((member) => member.user.isActive)
      .map((member) => ({
        id: member.user.id,
        name: member.user.name,
        email: member.user.email,
        avatarUrl: member.user.avatarUrl,
        role: member.role as Role,
        title: member.title,
      }));
  }
}
