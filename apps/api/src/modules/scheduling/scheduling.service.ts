import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import type { Prisma } from '@prisma/client';
import { JobLockService } from '../../common/jobs/job-lock.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { EmailService } from '../email/email.service';
import { NotificationsService } from '../notifications/notifications.service';
import { AuditService } from '../audit/audit.service';
import type { AuthUser } from '../../common/auth/auth-user.interface';
import type { Role, ViewingStatus } from '@propflow/shared';
import { reference, token } from '../../common/utils/reference';
import {
  addDays,
  addMinutes,
  dateStringInZone,
  dayOfWeekInZone,
  timeStringInZone,
  zonedDateTimeToUtc,
} from '../../common/utils/time';
import { BookViewingDto, SetAvailabilityDto } from './scheduling.dto';
import { formatAed, formatDateTime } from '@propflow/shared';

export interface Slot {
  startsAt: string;
  endsAt: string;
  agentId: string;
  agentName: string;
}

const VIEWING_REMINDER_LOCK_KEY = 'job:viewing-reminders';
// Covers the full batch even if every provider call hits its 10s timeout.
const VIEWING_REMINDER_LOCK_TTL_MS = 15 * 60_000;

@Injectable()
export class SchedulingService {
  private readonly logger = new Logger(SchedulingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly email: EmailService,
    private readonly notifications: NotificationsService,
    private readonly audit: AuditService,
    private readonly jobLocks: JobLockService,
  ) {}

  private async lockAgentSchedule(tx: Prisma.TransactionClient, agentId: string) {
    // Transaction-scoped advisory lock serialises concurrent bookings for the
    // same agent across API instances. It is released automatically on commit
    // or rollback, so a failed transaction cannot leak the lock.
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${`viewing-schedule:${agentId}`}))`;
  }

  async getAvailability(agencyId: string, agentId: string) {
    const agent = await this.prisma.user.findFirst({
      where: { id: agentId, memberships: { some: { agencyId, isActive: true } } },
      select: { id: true, name: true, email: true },
    });
    if (!agent) throw new NotFoundException('Agent not found in this agency.');
    const slots = await this.prisma.agentAvailability.findMany({
      where: { agencyId, agentId },
      orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
    });
    return { agent, slots };
  }

  async setAvailability(agencyId: string, agentId: string, dto: SetAvailabilityDto) {
    await this.getAvailability(agencyId, agentId);
    for (const slot of dto.slots) {
      if (slot.startTime >= slot.endTime) {
        throw new BadRequestException('Availability end time must be after the start time.');
      }
    }
    await this.prisma.$transaction([
      this.prisma.agentAvailability.deleteMany({ where: { agencyId, agentId } }),
      this.prisma.agentAvailability.createMany({
        data: dto.slots.map((slot) => ({
          agencyId,
          agentId,
          dayOfWeek: slot.dayOfWeek,
          startTime: slot.startTime,
          endTime: slot.endTime,
        })),
      }),
    ]);
    return this.getAvailability(agencyId, agentId);
  }

  async pickAgent(agencyId: string, leadId?: string): Promise<string> {
    if (leadId) {
      const lead = await this.prisma.lead.findFirst({
        where: { id: leadId, agencyId },
        select: { assignedToId: true },
      });
      if (lead?.assignedToId) {
        const member = await this.prisma.agencyMember.findFirst({
          where: { agencyId, userId: lead.assignedToId, isActive: true },
          select: { userId: true },
        });
        if (member) return lead.assignedToId;
      }
    }

    const agents = await this.prisma.agencyMember.findMany({
      where: { agencyId, isActive: true, role: { in: ['AGENT', 'MANAGER', 'AGENCY_OWNER'] } },
      select: { userId: true },
    });
    if (agents.length === 0) throw new BadRequestException('This agency has no available agents yet.');

    const counts = await this.prisma.lead.groupBy({
      by: ['assignedToId'],
      where: {
        agencyId,
        assignedToId: { in: agents.map((agent) => agent.userId) },
        status: { notIn: ['WON', 'LOST', 'OPTED_OUT'] },
      },
      _count: { _all: true },
    });
    const countMap = new Map(counts.map((row) => [row.assignedToId, row._count._all]));
    const sorted = [...agents].sort(
      (a, b) => (countMap.get(a.userId) ?? 0) - (countMap.get(b.userId) ?? 0),
    );
    return sorted[0].userId;
  }

  async getSlots(params: {
    agencyId: string;
    agentId: string;
    days?: number;
    limit?: number;
  }): Promise<Slot[]> {
    const { agencyId, agentId } = params;
    const days = Math.min(params.days ?? 14, 30);
    const limit = params.limit ?? 30;

    const [agent, settings, availability, exceptions, viewings] = await Promise.all([
      this.prisma.user.findFirst({
        where: { id: agentId, memberships: { some: { agencyId, isActive: true } } },
        select: { id: true, name: true },
      }),
      this.prisma.agencySettings.findUnique({ where: { agencyId } }),
      this.prisma.agentAvailability.findMany({
        where: { agencyId, agentId, isActive: true },
        orderBy: { startTime: 'asc' },
      }),
      this.prisma.availabilityException.findMany({
        where: { agencyId, agentId, date: { gte: addDays(new Date(), -1) } },
      }),
      this.prisma.viewing.findMany({
        where: {
          agencyId,
          agentId,
          startsAt: { gte: new Date() },
          status: { notIn: ['CANCELLED', 'RESCHEDULED'] },
        },
        select: { startsAt: true, endsAt: true },
      }),
    ]);

    if (!agent) throw new NotFoundException('Agent not found in this agency.');
    const agency = await this.prisma.agency.findUnique({ where: { id: agencyId } });
    if (!agency) throw new NotFoundException('Agency not found.');

    const timeZone = agency.timezone;
    const duration = settings?.viewingDurationMinutes ?? 45;
    const buffer = settings?.bufferMinutes ?? 15;
    const now = new Date();
    const earliest = addMinutes(now, 120);
    const slots: Slot[] = [];

    for (let dayOffset = 0; dayOffset < days && slots.length < limit; dayOffset += 1) {
      const date = addDays(now, dayOffset);
      const dateString = dateStringInZone(date, timeZone);
      const dayOfWeek = dayOfWeekInZone(date, timeZone);
      const exception = exceptions.find(
        (item) => dateStringInZone(item.date, timeZone) === dateString,
      );

      if (exception && !exception.isAvailable) continue;

      let ranges = availability
        .filter((item) => item.dayOfWeek === dayOfWeek)
        .map((item) => ({ startTime: item.startTime, endTime: item.endTime }));

      if (exception?.isAvailable && exception.startTime && exception.endTime) {
        ranges = [{ startTime: exception.startTime, endTime: exception.endTime }];
      }

      for (const range of ranges) {
        const [startHour, startMinute] = range.startTime.split(':').map(Number);
        const [endHour, endMinute] = range.endTime.split(':').map(Number);
        const startMinutes = (startHour ?? 0) * 60 + (startMinute ?? 0);
        const endMinutes = (endHour ?? 0) * 60 + (endMinute ?? 0);

        for (let minutes = startMinutes; minutes + duration <= endMinutes; minutes += duration + buffer) {
          const timeString = `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
          const startsAt = zonedDateTimeToUtc(dateString, timeString, timeZone);
          const endsAt = addMinutes(startsAt, duration);

          if (startsAt < earliest) continue;
          if (slots.length >= limit) break;

          const conflict = viewings.some(
            (viewing) => startsAt < viewing.endsAt && endsAt > viewing.startsAt,
          );
          if (conflict) continue;

          slots.push({
            startsAt: startsAt.toISOString(),
            endsAt: endsAt.toISOString(),
            agentId,
            agentName: agent.name,
          });
        }
      }
    }

    return slots;
  }

  async book(input: BookViewingDto & { agencyId: string; createdById?: string }) {
    const { agencyId, leadId, propertyId } = input;

    const [lead, property, agency, settings] = await Promise.all([
      this.prisma.lead.findFirst({ where: { id: leadId, agencyId } }),
      this.prisma.property.findFirst({ where: { id: propertyId, agencyId } }),
      this.prisma.agency.findUnique({ where: { id: agencyId } }),
      this.prisma.agencySettings.findUnique({ where: { agencyId } }),
    ]);
    if (!lead) throw new NotFoundException('Lead not found.');
    if (!property) throw new NotFoundException('Property not found.');
    if (!agency) throw new NotFoundException('Agency not found.');

    if (['SOLD', 'RENTED', 'ARCHIVED'].includes(property.status)) {
      throw new BadRequestException('This property is no longer available for viewings.');
    }
    if (
      !property.lastConfirmedAt ||
      property.lastConfirmedAt.getTime() < Date.now() - 45 * 86_400_000
    ) {
      throw new BadRequestException(
        'The agency has not confirmed this property recently, so viewings are paused. Please choose another home.',
      );
    }

    const agentId = input.agentId ?? (await this.pickAgent(agencyId, leadId));
    const agentMember = await this.prisma.agencyMember.findFirst({
      where: { agencyId, userId: agentId, isActive: true },
      select: { userId: true },
    });
    if (!agentMember) {
      throw new BadRequestException('Selected agent is not active in this agency.');
    }
    const startsAt = new Date(input.startsAt);
    if (Number.isNaN(startsAt.getTime())) throw new BadRequestException('Invalid viewing time.');
    if (startsAt <= new Date()) throw new BadRequestException('Please choose a future time.');

    const duration = settings?.viewingDurationMinutes ?? 45;
    const endsAt = addMinutes(startsAt, duration);

    const manageToken = token(28);
    const viewing = await this.prisma.$transaction(async (tx) => {
      await this.lockAgentSchedule(tx, agentId);
      const conflict = await tx.viewing.findFirst({
        where: {
          agentId,
          status: { notIn: ['CANCELLED', 'RESCHEDULED'] },
          startsAt: { lt: endsAt },
          endsAt: { gt: startsAt },
        },
      });
      if (conflict) {
        throw new ConflictException('That time was just booked. Please choose another slot.');
      }

      const created = await tx.viewing.create({
        data: {
          agencyId,
          reference: reference('VW'),
          leadId,
          propertyId,
          agentId,
          createdById: input.createdById,
          manageToken,
          startsAt,
          endsAt,
          notes: input.notes,
          status: 'SCHEDULED',
        },
        include: {
          lead: true,
          property: true,
          agent: { select: { id: true, name: true, email: true } },
        },
      });

      const reminderTimes: Array<{ type: 'H24' | 'H2'; scheduledFor: Date }> = [
        { type: 'H24', scheduledFor: addMinutes(startsAt, -24 * 60) },
        { type: 'H2', scheduledFor: addMinutes(startsAt, -2 * 60) },
      ];
      await tx.viewingReminder.createMany({
        data: reminderTimes.map((reminder) => ({
          viewingId: created.id,
          type: reminder.type,
          scheduledFor: reminder.scheduledFor,
        })),
      });

      await tx.lead.update({
        where: { id: leadId },
        data: {
          status: 'VIEWING_BOOKED',
          assignedToId: agentId,
          assignedAt: lead.assignedAt ?? new Date(),
          lastActivityAt: new Date(),
          nextFollowUpAt: null,
        },
      });

      const activeAssignment = await tx.leadAssignment.findFirst({
        where: { leadId, isActive: true },
      });
      if (activeAssignment && activeAssignment.agentId !== agentId) {
        await tx.leadAssignment.update({
          where: { id: activeAssignment.id },
          data: { isActive: false, endedAt: new Date() },
        });
      }
      if (!activeAssignment || activeAssignment.agentId !== agentId) {
        await tx.leadAssignment.create({
          data: { leadId, agentId, assignedById: input.createdById, reason: 'Viewing booked' },
        });
      }

      const sequence = await tx.followUpSequence.findUnique({ where: { leadId } });
      if (sequence && sequence.status === 'ACTIVE') {
        await tx.followUpSequence.update({
          where: { id: sequence.id },
          data: { status: 'STOPPED', stoppedAt: new Date(), stopReason: 'Viewing booked' },
        });
        await tx.followUpMessage.updateMany({
          where: { sequenceId: sequence.id, status: 'PENDING' },
          data: { status: 'CANCELLED' },
        });
      }

      await tx.leadStatusHistory.create({
        data: {
          leadId,
          fromStatus: lead.status,
          toStatus: 'VIEWING_BOOKED',
          changedById: input.createdById,
          reason: 'Viewing booked',
        },
      });

      return created;
    });

    await this.notifications.create({
      agencyId,
      userId: agentId,
      leadId,
      type: 'VIEWING_BOOKED',
      title: `Viewing booked: ${property.title}`,
      body: `${lead.firstName} ${lead.lastName ?? ''} is viewing ${property.title} on ${formatDateTime(startsAt, agency.timezone)}.`,
      metadata: { viewingId: viewing.id },
    });

    if (lead.email) {
      try {
        await this.email.send({
          agencyId,
          leadId,
          viewingId: viewing.id,
          to: lead.email,
          subject: `Your viewing is confirmed — ${property.title}`,
          body: `Hi ${lead.firstName},\n\nYour viewing of ${property.title} in ${property.community} is confirmed for ${formatDateTime(startsAt, agency.timezone)}.\n\nReference: ${viewing.reference}\nPrice: ${formatAed(property.priceMinor)}\n\nNeed to change it? Use this link: ${process.env.WEB_URL ?? 'http://localhost:3001'}/viewing/${manageToken}\n\nBest,\n${agency.name}`,
        });
      } catch (error) {
        // The viewing is already committed; a notification/outbox failure must
        // not turn a successful booking into an error for the caller.
        this.logger.warn(
          `Could not send booking confirmation for viewing ${viewing.id}: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }

    await this.audit.log({
      agencyId,
      actorId: input.createdById,
      action: 'viewing.booked',
      entity: 'Viewing',
      entityId: viewing.id,
      after: { startsAt, agentId, leadId, propertyId },
    });

    return viewing;
  }

  async listViewings(
    agencyId: string,
    user: AuthUser,
    filters: { from?: string; to?: string; status?: ViewingStatus } = {},
  ) {
    const where: Record<string, unknown> = { agencyId };
    if (user.role === 'AGENT') where.agentId = user.sub;
    if (filters.status) where.status = filters.status;
    if (filters.from || filters.to) {
      where.startsAt = {
        ...(filters.from ? { gte: new Date(filters.from) } : {}),
        ...(filters.to ? { lte: new Date(filters.to) } : {}),
      };
    }
    return this.prisma.viewing.findMany({
      where,
      orderBy: { startsAt: 'asc' },
      include: {
        lead: {
          select: {
            id: true,
            reference: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
            temperature: true,
            score: true,
          },
        },
        property: {
          select: {
            id: true,
            title: true,
            community: true,
            priceMinor: true,
            images: { take: 1, orderBy: { sortOrder: 'asc' } },
          },
        },
        agent: { select: { id: true, name: true, email: true } },
      },
    });
  }

  async today(agencyId: string, user: AuthUser) {
    const agency = await this.prisma.agency.findUnique({ where: { id: agencyId } });
    if (!agency) throw new NotFoundException('Agency not found.');
    const dateString = dateStringInZone(new Date(), agency.timezone);
    const start = zonedDateTimeToUtc(dateString, '00:00', agency.timezone);
    const end = zonedDateTimeToUtc(dateString, '23:59', agency.timezone);
    return this.prisma.viewing.findMany({
      where: {
        agencyId,
        ...(user.role === 'AGENT' ? { agentId: user.sub } : {}),
        startsAt: { gte: start, lte: end },
        status: { notIn: ['CANCELLED'] },
      },
      orderBy: { startsAt: 'asc' },
      include: {
        lead: { select: { id: true, firstName: true, lastName: true, phone: true, temperature: true, score: true } },
        property: {
          select: { id: true, title: true, community: true, priceMinor: true, images: { take: 1 } },
        },
        agent: { select: { id: true, name: true } },
      },
    });
  }

  async getViewing(agencyId: string, id: string, user?: AuthUser) {
    const viewing = await this.prisma.viewing.findFirst({
      where: {
        id,
        agencyId,
        ...(user?.role === 'AGENT' ? { agentId: user.sub } : {}),
      },
      include: {
        lead: true,
        property: { include: { images: { orderBy: { sortOrder: 'asc' } } } },
        agent: { select: { id: true, name: true, email: true } },
        reminders: true,
      },
    });
    if (!viewing) throw new NotFoundException('Viewing not found.');
    return viewing;
  }

  async updateStatus(
    agencyId: string,
    user: AuthUser,
    id: string,
    status: ViewingStatus,
    notes?: string,
  ) {
    const viewing = await this.getViewing(agencyId, id, user);
    const updated = await this.prisma.viewing.update({
      where: { id },
      data: {
        status,
        notes: notes ?? viewing.notes,
        ...(status === 'CANCELLED' || status === 'RESCHEDULED'
          ? { reminders: { updateMany: { where: { status: 'PENDING' }, data: { status: 'CANCELLED' } } } }
          : {}),
      },
      include: { lead: true, property: true, agent: { select: { id: true, name: true } } },
    });

    if (status === 'COMPLETED') {
      await this.prisma.lead.update({
        where: { id: viewing.leadId },
        data: { status: 'NEGOTIATING', lastActivityAt: new Date() },
      });
    } else if (status === 'NO_SHOW') {
      await this.prisma.lead.update({
        where: { id: viewing.leadId },
        data: { status: 'NURTURING', lastActivityAt: new Date() },
      });
    }

    await this.audit.log({
      agencyId,
      actorId: user.sub,
      action: `viewing.${status.toLowerCase()}`,
      entity: 'Viewing',
      entityId: id,
      before: { status: viewing.status },
      after: { status },
    });

    return updated;
  }

  async reschedule(agencyId: string, id: string, startsAtInput: string, actorId?: string) {
    const viewing = await this.prisma.viewing.findFirst({ where: { id, agencyId } });
    if (!viewing) throw new NotFoundException('Viewing not found.');
    const startsAt = new Date(startsAtInput);
    if (Number.isNaN(startsAt.getTime())) throw new BadRequestException('Invalid viewing time.');
    if (startsAt <= new Date()) throw new BadRequestException('Please choose a future time.');

    const settings = await this.prisma.agencySettings.findUnique({ where: { agencyId } });
    const endsAt = addMinutes(startsAt, settings?.viewingDurationMinutes ?? 45);

    const updated = await this.prisma.$transaction(async (tx) => {
      await this.lockAgentSchedule(tx, viewing.agentId);
      const conflict = await tx.viewing.findFirst({
        where: {
          id: { not: id },
          agentId: viewing.agentId,
          status: { notIn: ['CANCELLED', 'RESCHEDULED'] },
          startsAt: { lt: endsAt },
          endsAt: { gt: startsAt },
        },
      });
      if (conflict) {
        throw new ConflictException('That time is already booked. Please choose another slot.');
      }

      await tx.viewingReminder.deleteMany({ where: { viewingId: id } });
      const result = await tx.viewing.update({
        where: { id },
        data: {
          startsAt,
          endsAt,
          status: 'SCHEDULED',
          reminders: {
            create: [
              { type: 'H24', scheduledFor: addMinutes(startsAt, -24 * 60) },
              { type: 'H2', scheduledFor: addMinutes(startsAt, -2 * 60) },
            ],
          },
        },
        include: { lead: true, property: true, agent: { select: { id: true, name: true } } },
      });
      await tx.leadStatusHistory.create({
        data: {
          leadId: viewing.leadId,
          fromStatus: 'VIEWING_BOOKED',
          toStatus: 'VIEWING_BOOKED',
          changedById: actorId,
          reason: 'Viewing rescheduled',
        },
      });
      return result;
    });

    await this.audit.log({
      agencyId,
      actorId,
      action: 'viewing.rescheduled',
      entity: 'Viewing',
      entityId: id,
      before: { startsAt: viewing.startsAt },
      after: { startsAt },
    });

    return updated;
  }

  async cancel(agencyId: string, id: string, actorId?: string, reason?: string) {
    const viewing = await this.prisma.viewing.findFirst({
      where: { id, agencyId },
      include: { lead: true, property: true },
    });
    if (!viewing) throw new NotFoundException('Viewing not found.');

    const updated = await this.prisma.viewing.update({
      where: { id },
      data: {
        status: 'CANCELLED',
        notes: reason ?? viewing.notes,
        reminders: { updateMany: { where: { status: 'PENDING' }, data: { status: 'CANCELLED' } } },
      },
      include: { lead: true, property: true, agent: { select: { id: true, name: true } } },
    });

    await this.prisma.lead.update({
      where: { id: viewing.leadId },
      data: { status: 'NURTURING', lastActivityAt: new Date() },
    });

    await this.notifications.create({
      agencyId,
      userId: viewing.agentId,
      leadId: viewing.leadId,
      type: 'VIEWING_CANCELLED',
      title: `Viewing cancelled: ${viewing.property.title}`,
      body: `${viewing.lead.firstName} cancelled the viewing scheduled for ${formatDateTime(viewing.startsAt)}.`,
      metadata: { viewingId: viewing.id },
    });

    if (viewing.lead.email) {
      try {
        await this.email.send({
          agencyId,
          leadId: viewing.leadId,
          viewingId: viewing.id,
          to: viewing.lead.email,
          subject: `Viewing cancelled — ${viewing.property.title}`,
          body: `Hi ${viewing.lead.firstName},\n\nYour viewing of ${viewing.property.title} has been cancelled. Reply to this email if you would like to rebook.\n\nBest,\nPropFlow`,
        });
      } catch (error) {
        this.logger.warn(
          `Could not send cancellation email for viewing ${viewing.id}: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }

    await this.audit.log({
      agencyId,
      actorId,
      action: 'viewing.cancelled',
      entity: 'Viewing',
      entityId: id,
      before: { status: viewing.status },
      after: { status: 'CANCELLED' },
    });

    return updated;
  }

  async getByToken(tokenValue: string) {
    const viewing = await this.prisma.viewing.findUnique({
      where: { manageToken: tokenValue },
      include: {
        agency: { select: { id: true, name: true, slug: true, brandColor: true, timezone: true } },
        lead: { select: { id: true, firstName: true, lastName: true, email: true } },
        property: {
          select: {
            id: true,
            title: true,
            community: true,
            priceMinor: true,
            images: { take: 1, orderBy: { sortOrder: 'asc' } },
          },
        },
        agent: { select: { id: true, name: true, email: true } },
      },
    });
    if (!viewing) throw new NotFoundException('Viewing not found.');
    return viewing;
  }

  async cancelByToken(tokenValue: string) {
    const viewing = await this.getByToken(tokenValue);
    return this.cancel(viewing.agencyId, viewing.id, undefined, 'Cancelled by lead');
  }

  async rescheduleByToken(tokenValue: string, startsAt: string) {
    const viewing = await this.getByToken(tokenValue);
    return this.reschedule(viewing.agencyId, viewing.id, startsAt);
  }

  @Cron(CronExpression.EVERY_MINUTE)
  async reminderCron() {
    try {
      await this.sendDueReminders();
    } catch (error) {
      this.logger.error(
        `Viewing reminder cron failed: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  async sendDueReminders() {
    const outcome = await this.jobLocks.runExclusive(
      VIEWING_REMINDER_LOCK_KEY,
      VIEWING_REMINDER_LOCK_TTL_MS,
      () => this.processDueReminders(),
    );
    if (!outcome.acquired || !outcome.result) {
      return { processed: 0, skipped: true };
    }
    return outcome.result;
  }

  private async processDueReminders() {
    const now = new Date();
    const reminders = await this.prisma.viewingReminder.findMany({
      where: { status: 'PENDING', scheduledFor: { lte: now } },
      include: {
        viewing: {
          include: {
            agency: true,
            lead: true,
            property: true,
            agent: { select: { id: true, name: true } },
          },
        },
      },
      take: 25,
    });

    for (const reminder of reminders) {
      const { viewing } = reminder;
      if (['CANCELLED', 'COMPLETED', 'NO_SHOW'].includes(viewing.status)) {
        await this.prisma.viewingReminder.update({
          where: { id: reminder.id },
          data: { status: 'SKIPPED' },
        });
        continue;
      }
      if (viewing.startsAt < now) {
        await this.prisma.viewingReminder.update({
          where: { id: reminder.id },
          data: { status: 'SKIPPED' },
        });
        continue;
      }

      if (viewing.lead.email) {
        try {
          await this.email.send({
            agencyId: viewing.agencyId,
            leadId: viewing.leadId,
            viewingId: viewing.id,
            to: viewing.lead.email,
            subject: `Reminder: viewing ${viewing.property.title} ${reminder.type === 'H24' ? 'tomorrow' : 'in 2 hours'}`,
            body: `Hi ${viewing.lead.firstName},\n\nA quick reminder that your viewing of ${viewing.property.title} is scheduled for ${formatDateTime(viewing.startsAt, viewing.agency.timezone)}.\n\nReference: ${viewing.reference}\nManage: ${process.env.WEB_URL ?? 'http://localhost:3001'}/viewing/${viewing.manageToken}\n\nBest,\n${viewing.agency.name}`,
          });
        } catch (error) {
          // Leave the reminder PENDING for retry and keep processing the batch.
          this.logger.warn(
            `Reminder email for viewing ${viewing.id} failed; leaving reminder ${reminder.id} pending: ${
              error instanceof Error ? error.message : String(error)
            }`,
          );
          continue;
        }
      }

      await this.notifications.create({
        agencyId: viewing.agencyId,
        userId: viewing.agentId,
        leadId: viewing.leadId,
        type: 'VIEWING_REMINDER',
        title: `Upcoming viewing: ${viewing.property.title}`,
        body: `${viewing.lead.firstName} ${viewing.lead.lastName ?? ''} at ${formatDateTime(viewing.startsAt, viewing.agency.timezone)}.`,
        metadata: { viewingId: viewing.id, reminder: reminder.type },
      });

      await this.prisma.viewingReminder.update({
        where: { id: reminder.id },
        data: { status: 'SENT', sentAt: new Date() },
      });
    }

    return { processed: reminders.length };
  }

  async runReminders() {
    return this.sendDueReminders();
  }
}
