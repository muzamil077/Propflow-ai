import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../common/prisma/prisma.service';
import { DEFAULT_FOLLOW_UP_STEPS, slugify, type Role } from '@propflow/shared';
import * as bcrypt from 'bcryptjs';
import { AcceptInvitationDto, RegisterAgencyDto, RegisterBuyerDto } from './auth.dto';
import type { AuthUser } from '../../common/auth/auth-user.interface';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  private async buildSession(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        memberships: {
          where: { isActive: true },
          include: { agency: true },
        },
      },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('This account is not active.');
    }

    let role: Role;
    let agencyId: string | null = null;
    let membershipId: string | null = null;
    let agency = null;

    if (user.isPlatformAdmin) {
      role = 'PLATFORM_ADMIN';
    } else if (user.isBuyer) {
      role = 'CLIENT';
    } else {
      const membership = user.memberships[0];
      if (!membership) {
        throw new ForbiddenException('Your account is not linked to an agency.');
      }
      if (membership.agency.status === 'SUSPENDED' || membership.agency.status === 'REJECTED') {
        throw new ForbiddenException('This agency account is not active.');
      }
      role = membership.role;
      agencyId = membership.agencyId;
      membershipId = membership.id;
      agency = membership.agency;
    }

    const payload: AuthUser = {
      sub: user.id,
      email: user.email,
      name: user.name,
      role,
      agencyId,
      membershipId,
    };

    const token = this.jwt.sign(payload);

    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        avatarUrl: user.avatarUrl,
        role,
        agencyId,
        isPlatformAdmin: user.isPlatformAdmin,
        isBuyer: user.isBuyer,
      },
      agency: agency
        ? {
            id: agency.id,
            name: agency.name,
            slug: agency.slug,
            status: agency.status,
            plan: agency.plan,
            brandColor: agency.brandColor,
            city: agency.city,
            timezone: agency.timezone,
            trialEndsAt: agency.trialEndsAt,
          }
        : null,
    };
  }

  async login(email: string, password: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Incorrect email or password.');
    }
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Incorrect email or password.');
    }
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });
    return this.buildSession(user.id);
  }

  async register(dto: RegisterAgencyDto) {
    const email = dto.email.toLowerCase().trim();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException('An account with this email already exists.');
    }

    const baseSlug = slugify(dto.agencyName) || 'agency';
    let slug = baseSlug;
    let attempt = 1;
    while (await this.prisma.agency.findUnique({ where: { slug } })) {
      slug = `${baseSlug}-${attempt++}`;
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const trialEndsAt = new Date();
    trialEndsAt.setDate(trialEndsAt.getDate() + 14);

    const user = await this.prisma.$transaction(async (tx) => {
      const agency = await tx.agency.create({
        data: {
          name: dto.agencyName.trim(),
          slug,
          status: 'PENDING',
          plan: 'TRIAL',
          email,
          phone: dto.phone,
          city: dto.city ?? 'Dubai',
          areasServed: [dto.city ?? 'Dubai'],
          trialEndsAt,
          settings: {
            create: {},
          },
          followUpSteps: {
            create: DEFAULT_FOLLOW_UP_STEPS.map((step, index) => ({
              day: step.day,
              name: step.name,
              subject: step.subject,
              body: step.body,
              sortOrder: index,
            })),
          },
        },
      });

      const created = await tx.user.create({
        data: {
          email,
          name: dto.name.trim(),
          phone: dto.phone,
          passwordHash,
        },
      });

      await tx.agencyMember.create({
        data: {
          agencyId: agency.id,
          userId: created.id,
          role: 'AGENCY_OWNER',
          title: 'Owner',
        },
      });

      await tx.auditLog.create({
        data: {
          agencyId: agency.id,
          actorId: created.id,
          action: 'agency.registered',
          entity: 'Agency',
          entityId: agency.id,
          after: { name: agency.name, status: agency.status },
        },
      });

      return created;
    });

    return this.buildSession(user.id);
  }

  async registerBuyer(dto: RegisterBuyerDto) {
    const email = dto.email.toLowerCase().trim();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException('An account with this email already exists. Sign in instead.');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const user = await this.prisma.user.create({
      data: {
        email,
        name: dto.name.trim(),
        phone: dto.phone?.trim() || null,
        passwordHash,
        isBuyer: true,
      },
    });

    return this.buildSession(user.id);
  }

  async invitation(tokenValue: string) {
    const invitation = await this.prisma.invitation.findUnique({
      where: { token: tokenValue },
      include: {
        agency: {
          select: { name: true, slug: true, status: true, brandColor: true, logoUrl: true },
        },
        invitedBy: { select: { name: true } },
      },
    });
    if (!invitation) {
      throw new NotFoundException('This invitation link is not valid.');
    }

    const expired =
      invitation.status === 'PENDING' && invitation.expiresAt.getTime() < Date.now();
    const agencyInactive =
      invitation.agency.status === 'SUSPENDED' || invitation.agency.status === 'REJECTED';

    return {
      email: invitation.email,
      role: invitation.role,
      status: expired ? 'EXPIRED' : invitation.status,
      expiresAt: invitation.expiresAt,
      agency: invitation.agency,
      invitedBy: invitation.invitedBy.name,
      canAccept:
        invitation.status === 'PENDING' && !expired && !agencyInactive,
    };
  }

  async acceptInvitation(tokenValue: string, dto: AcceptInvitationDto) {
    const invitation = await this.prisma.invitation.findUnique({
      where: { token: tokenValue },
      include: { agency: { select: { name: true, status: true } } },
    });
    if (!invitation) {
      throw new NotFoundException('This invitation link is not valid.');
    }
    if (invitation.status !== 'PENDING') {
      throw new ConflictException('This invitation has already been used.');
    }
    if (invitation.expiresAt.getTime() < Date.now()) {
      throw new BadRequestException(
        'This invitation has expired. Ask your agency owner to send a new one.',
      );
    }
    if (
      invitation.agency.status === 'SUSPENDED' ||
      invitation.agency.status === 'REJECTED'
    ) {
      throw new ForbiddenException('This agency account is not active.');
    }

    const existing = await this.prisma.user.findUnique({
      where: { email: invitation.email },
    });
    if (existing) {
      throw new ConflictException(
        'An account with this email already exists. Sign in to your account instead.',
      );
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const user = await this.prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email: invitation.email,
          name: dto.name.trim(),
          phone: dto.phone,
          passwordHash,
        },
      });

      await tx.agencyMember.create({
        data: {
          agencyId: invitation.agencyId,
          userId: created.id,
          role: invitation.role,
        },
      });

      await tx.invitation.update({
        where: { id: invitation.id },
        data: { status: 'ACCEPTED', acceptedAt: new Date() },
      });

      await tx.auditLog.create({
        data: {
          agencyId: invitation.agencyId,
          actorId: created.id,
          action: 'team.invitation_accepted',
          entity: 'Invitation',
          entityId: invitation.id,
          after: { email: invitation.email, role: invitation.role },
        },
      });

      return created;
    });

    return this.buildSession(user.id);
  }

  async me(userId: string) {
    return this.buildSession(userId);
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException();
    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) throw new UnauthorizedException('Current password is incorrect.');
    const passwordHash = await bcrypt.hash(newPassword, 12);
    await this.prisma.user.update({ where: { id: userId }, data: { passwordHash } });
    return { ok: true };
  }
}
