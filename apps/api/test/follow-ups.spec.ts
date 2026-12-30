import { NotFoundException } from '@nestjs/common';
import { FollowUpsService } from '../src/modules/follow-ups/follow-ups.service';
import type { PrismaService } from '../src/common/prisma/prisma.service';
import type { EmailService } from '../src/modules/email/email.service';
import type { NotificationsService } from '../src/modules/notifications/notifications.service';
import type { AuditService } from '../src/modules/audit/audit.service';
import type { JobLockService } from '../src/common/jobs/job-lock.service';

function createHarness() {
  const prisma = {
    followUpSequence: {
      findFirst: jest.fn().mockResolvedValue(null),
      update: jest.fn(),
    },
    followUpMessage: { findMany: jest.fn().mockResolvedValue([]) },
    $transaction: jest.fn(),
  };
  const jobLocks = { runExclusive: jest.fn() };
  const service = new FollowUpsService(
    prisma as unknown as PrismaService,
    { send: jest.fn() } as unknown as EmailService,
    { create: jest.fn() } as unknown as NotificationsService,
    { log: jest.fn() } as unknown as AuditService,
    jobLocks as unknown as JobLockService,
  );
  return { service, prisma, jobLocks };
}

describe('FollowUpsService tenant scoping and locks', () => {
  it('looks up sequences by lead and agency for stop/pause/resume', async () => {
    const { service, prisma } = createHarness();

    await expect(service.stop('lead-1', 'agency-2')).resolves.toEqual({ ok: true });
    await expect(service.pause('lead-1', 'agency-2')).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.resume('lead-1', 'agency-2')).rejects.toBeInstanceOf(NotFoundException);

    expect(prisma.followUpSequence.findFirst).toHaveBeenCalledTimes(3);
    for (const call of prisma.followUpSequence.findFirst.mock.calls) {
      expect(call[0]).toEqual({ where: { leadId: 'lead-1', agencyId: 'agency-2' } });
    }
    expect(prisma.followUpSequence.update).not.toHaveBeenCalled();
  });

  it('skips due processing while another instance holds the lease', async () => {
    const { service, prisma, jobLocks } = createHarness();
    jobLocks.runExclusive.mockResolvedValue({ acquired: false });

    await expect(service.runDue()).resolves.toEqual({
      due: 0,
      sent: 0,
      stopped: 0,
      locked: true,
    });
    expect(jobLocks.runExclusive).toHaveBeenCalledWith(
      'job:follow-ups-due',
      expect.any(Number),
      expect.any(Function),
    );
    expect(prisma.followUpMessage.findMany).not.toHaveBeenCalled();
  });
});
