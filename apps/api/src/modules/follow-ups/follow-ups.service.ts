import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { JobLockService } from '../../common/jobs/job-lock.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { EmailService } from '../email/email.service';
import { NotificationsService } from '../notifications/notifications.service';
import { AuditService } from '../audit/audit.service';
import {
  DEFAULT_FOLLOW_UP_STEPS,
  formatAed,
  renderTemplate,
  type FollowUpStatus,
} from '@propflow/shared';
import { UpdateFollowUpStepsDto } from './follow-ups.dto';
import {
  addDays,
  isQuietHours,
  nextAllowedTime,
  zonedDateTimeToUtc,
  dateStringInZone,
} from '../../common/utils/time';

const FOLLOW_UP_DUE_LOCK_KEY = 'job:follow-ups-due';
// Covers the full batch even if every provider call hits its 10s timeout.
const FOLLOW_UP_DUE_LOCK_TTL_MS = 15 * 60_000;
const QUIET_ENROLLMENT_LOCK_KEY = 'job:follow-ups-quiet-enrollment';
const QUIET_ENROLLMENT_LOCK_TTL_MS = 10 * 60_000;

@Injectable()
export class FollowUpsService {
  private readonly logger = new Logger(FollowUpsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly email: EmailService,
    private readonly notifications: NotificationsService,
    private readonly audit: AuditService,
    private readonly jobLocks: JobLockService,
  ) {}

  async getSteps(agencyId: string) {
    let steps = await this.prisma.followUpStep.findMany({
      where: { agencyId },
      orderBy: { day: 'asc' },
    });
    if (steps.length === 0) {
      await this.prisma.followUpStep.createMany({
        data: DEFAULT_FOLLOW_UP_STEPS.map((step, index) => ({
          agencyId,
          day: step.day,
          name: step.name,
          subject: step.subject,
          body: step.body,
          sortOrder: index,
        })),
      });
      steps = await this.prisma.followUpStep.findMany({
        where: { agencyId },
        orderBy: { day: 'asc' },
      });
    }
    return steps;
  }

  async updateSteps(agencyId: string, dto: UpdateFollowUpStepsDto) {
    const days = new Set<number>();
    for (const step of dto.steps) {
      if (days.has(step.day)) {
        throw new BadRequestException('Each follow-up day can only appear once.');
      }
      days.add(step.day);
    }
    await this.prisma.$transaction(async (tx) => {
      await tx.followUpStep.deleteMany({ where: { agencyId } });
      await tx.followUpStep.createMany({
        data: dto.steps.map((step, index) => ({
          agencyId,
          day: step.day,
          name: step.name,
          subject: step.subject,
          body: step.body,
          channel: step.channel ?? 'EMAIL',
          isActive: step.isActive ?? true,
          sortOrder: index,
        })),
      });
    });
    return this.getSteps(agencyId);
  }

  async list(agencyId: string, status?: FollowUpStatus) {
    return this.prisma.followUpSequence.findMany({
      where: { agencyId, ...(status ? { status } : {}) },
      orderBy: { updatedAt: 'desc' },
      include: {
        lead: {
          select: {
            id: true,
            reference: true,
            firstName: true,
            lastName: true,
            email: true,
            status: true,
            temperature: true,
            score: true,
          },
        },
        messages: { orderBy: { day: 'asc' } },
      },
    });
  }

  async getForLead(leadId: string) {
    return this.prisma.followUpSequence.findUnique({
      where: { leadId },
      include: { messages: { orderBy: { day: 'asc' } }, lead: true },
    });
  }

  async enroll(leadId: string, agencyId: string, reason = 'Manual follow-up') {
    const lead = await this.prisma.lead.findFirst({
      where: { id: leadId, agencyId },
      include: { optOut: true, primaryProperty: true, agency: true },
    });
    if (!lead) throw new NotFoundException('Lead not found.');
    if (lead.optOut) throw new BadRequestException('This lead has opted out of messages.');
    if (!lead.email) throw new BadRequestException('Add an email address before starting follow-up.');

    const existing = await this.prisma.followUpSequence.findUnique({ where: { leadId } });
    if (existing && existing.status === 'ACTIVE') {
      return this.getForLead(leadId);
    }

    const steps = await this.getSteps(agencyId);
    if (steps.length === 0) throw new BadRequestException('No follow-up steps are configured.');

    const sequence = await this.prisma.$transaction(async (tx) => {
      if (existing) {
        await tx.followUpMessage.deleteMany({ where: { sequenceId: existing.id } });
        await tx.followUpSequence.delete({ where: { id: existing.id } });
      }

      const created = await tx.followUpSequence.create({
        data: {
          agencyId,
          leadId,
          status: 'ACTIVE',
          startedAt: new Date(),
          messages: {
            create: steps
              .filter((step) => step.isActive)
              .map((step) => {
                const date = addDays(new Date(), step.day);
                const dateString = dateStringInZone(date, lead.agency.timezone);
                return {
                  stepId: step.id,
                  day: step.day,
                  scheduledFor: zonedDateTimeToUtc(dateString, '10:00', lead.agency.timezone),
                  subject: step.subject,
                  body: step.body,
                  channel: step.channel,
                };
              }),
          },
        },
        include: { messages: { orderBy: { day: 'asc' } } },
      });

      await tx.lead.update({
        where: { id: leadId },
        data: {
          status: 'NURTURING',
          nextFollowUpAt: created.messages[0]?.scheduledFor ?? null,
          lastActivityAt: new Date(),
        },
      });

      return created;
    });

    await this.audit.log({
      agencyId,
      action: 'follow_up.started',
      entity: 'Lead',
      entityId: leadId,
      after: { reason, steps: steps.length },
    });

    return sequence;
  }

  async stop(leadId: string, agencyId: string, reason = 'Stopped manually') {
    const sequence = await this.prisma.followUpSequence.findFirst({
      where: { leadId, agencyId },
    });
    if (!sequence) return { ok: true };
    await this.prisma.$transaction([
      this.prisma.followUpSequence.update({
        where: { id: sequence.id },
        data: { status: 'STOPPED', stoppedAt: new Date(), stopReason: reason },
      }),
      this.prisma.followUpMessage.updateMany({
        where: { sequenceId: sequence.id, status: 'PENDING' },
        data: { status: 'CANCELLED' },
      }),
      this.prisma.lead.update({
        where: { id: leadId },
        data: { nextFollowUpAt: null },
      }),
    ]);
    await this.audit.log({
      agencyId,
      action: 'follow_up.stopped',
      entity: 'Lead',
      entityId: leadId,
      after: { reason },
    });
    return { ok: true };
  }

  async pause(leadId: string, agencyId: string) {
    const sequence = await this.prisma.followUpSequence.findFirst({
      where: { leadId, agencyId },
    });
    if (!sequence) throw new NotFoundException('This lead is not in a follow-up sequence.');
    return this.prisma.followUpSequence.update({
      where: { id: sequence.id },
      data: { status: 'PAUSED' },
    });
  }

  async resume(leadId: string, agencyId: string) {
    const sequence = await this.prisma.followUpSequence.findFirst({
      where: { leadId, agencyId },
    });
    if (!sequence) throw new NotFoundException('This lead is not in a follow-up sequence.');
    return this.prisma.followUpSequence.update({
      where: { id: sequence.id },
      data: { status: 'ACTIVE' },
    });
  }

  async runDue(agencyId?: string) {
    const outcome = await this.jobLocks.runExclusive(
      FOLLOW_UP_DUE_LOCK_KEY,
      FOLLOW_UP_DUE_LOCK_TTL_MS,
      () => this.processDue(agencyId),
    );
    if (!outcome.acquired || !outcome.result) {
      return { due: 0, sent: 0, stopped: 0, locked: true };
    }
    return outcome.result;
  }

  private async processDue(agencyId?: string) {
    const now = new Date();
    const due = await this.prisma.followUpMessage.findMany({
      where: {
        status: 'PENDING',
        scheduledFor: { lte: now },
        sequence: { status: 'ACTIVE', ...(agencyId ? { agencyId } : {}) },
      },
      orderBy: { scheduledFor: 'asc' },
      take: 50,
      include: {
        sequence: {
          include: {
            lead: { include: { optOut: true, primaryProperty: true } },
            agency: { include: { settings: true } },
          },
        },
        step: true,
      },
    });

    let sent = 0;
    let stopped = 0;

    for (const message of due) {
      const { sequence } = message;
      const { lead, agency } = sequence;

      if (lead.optOut || ['OPTED_OUT', 'WON', 'LOST'].includes(lead.status)) {
        await this.prisma.followUpSequence.update({
          where: { id: sequence.id },
          data: { status: 'STOPPED', stoppedAt: new Date(), stopReason: 'Lead opted out or closed' },
        });
        await this.prisma.followUpMessage.updateMany({
          where: { sequenceId: sequence.id, status: 'PENDING' },
          data: { status: 'CANCELLED' },
        });
        stopped += 1;
        continue;
      }

      if (lead.lastInboundAt && lead.lastInboundAt > sequence.startedAt) {
        await this.prisma.followUpSequence.update({
          where: { id: sequence.id },
          data: { status: 'STOPPED', stoppedAt: new Date(), stopReason: 'Lead replied' },
        });
        await this.prisma.followUpMessage.updateMany({
          where: { sequenceId: sequence.id, status: 'PENDING' },
          data: { status: 'CANCELLED' },
        });
        stopped += 1;
        continue;
      }

      if (isQuietHours(agency.settings, agency.timezone, now)) {
        await this.prisma.followUpMessage.update({
          where: { id: message.id },
          data: { scheduledFor: nextAllowedTime(agency.settings, agency.timezone, now) },
        });
        continue;
      }

      const data = {
        firstName: lead.firstName,
        lastName: lead.lastName ?? '',
        agencyName: agency.name,
        propertyTitle: lead.primaryProperty?.title ?? 'your saved search',
        community: lead.primaryProperty?.community ?? 'Dubai',
        price: lead.primaryProperty ? formatAed(lead.primaryProperty.priceMinor) : '',
      };

      if (lead.email) {
        try {
          await this.email.send({
            agencyId: agency.id,
            leadId: lead.id,
            to: lead.email,
            subject: renderTemplate(message.subject, data),
            body: `${renderTemplate(message.body, data)}\n\n—\nYou can stop these messages at any time: ${process.env.WEB_URL ?? 'http://localhost:3001'}/unsubscribe/${lead.unsubscribeToken ?? lead.id}`,
          });
        } catch (error) {
          // Leave the message PENDING so the next run retries it, and keep
          // processing the rest of the batch.
          this.logger.warn(
            `Follow-up email for lead ${lead.id} failed; leaving message ${message.id} pending: ${
              error instanceof Error ? error.message : String(error)
            }`,
          );
          continue;
        }
      }

      await this.prisma.followUpMessage.update({
        where: { id: message.id },
        data: { status: 'SENT', sentAt: new Date() },
      });
      sent += 1;

      const next = await this.prisma.followUpMessage.findFirst({
        where: { sequenceId: sequence.id, status: 'PENDING' },
        orderBy: { scheduledFor: 'asc' },
      });

      if (next) {
        await this.prisma.lead.update({
          where: { id: lead.id },
          data: { nextFollowUpAt: next.scheduledFor },
        });
      } else {
        await this.prisma.$transaction([
          this.prisma.followUpSequence.update({
            where: { id: sequence.id },
            data: { status: 'COMPLETED', stoppedAt: new Date(), stopReason: 'Sequence completed' },
          }),
          this.prisma.lead.update({
            where: { id: lead.id },
            data: { nextFollowUpAt: null, temperature: 'COLD', lastActivityAt: new Date() },
          }),
        ]);
      }
    }

    if (sent > 0 || stopped > 0) {
      this.logger.log(`Follow-up run: ${sent} sent, ${stopped} stopped`);
    }
    return { due: due.length, sent, stopped };
  }

  @Cron(CronExpression.EVERY_MINUTE)
  async processDueMessages() {
    try {
      await this.runDue();
    } catch (error) {
      this.logger.error(
        `Follow-up cron failed: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  @Cron('0 */15 * * * *')
  async enrollQuietLeads() {
    try {
      await this.jobLocks.runExclusive(
        QUIET_ENROLLMENT_LOCK_KEY,
        QUIET_ENROLLMENT_LOCK_TTL_MS,
        () => this.enrollQuietLeadsUnlocked(),
      );
    } catch (error) {
      this.logger.error(
        `Quiet-lead enrollment cron failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }

  private async enrollQuietLeadsUnlocked() {
    const cutoff = new Date(Date.now() - 48 * 60 * 60 * 1000);
    const leads = await this.prisma.lead.findMany({
      where: {
        status: { in: ['QUALIFYING', 'QUALIFIED', 'VIEWING_OFFERED'] },
        lastActivityAt: { lt: cutoff },
        consentEmail: true,
        email: { not: null },
        optOut: null,
        followUpSequence: null,
      },
      take: 20,
    });

    for (const lead of leads) {
      try {
        await this.enroll(lead.id, lead.agencyId, 'Automatically enrolled after 48 hours of inactivity');
      } catch (error) {
        this.logger.warn(`Could not auto-enroll lead ${lead.id}: ${String(error)}`);
      }
    }
    return { enrolled: leads.length };
  }

  async runAll() {
    const followUps = await this.runDue();
    const reminders = { processed: 0 };
    return { followUps, reminders };
  }
}
