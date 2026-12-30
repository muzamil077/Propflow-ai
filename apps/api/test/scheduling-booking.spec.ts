import { BadRequestException, ConflictException, Logger } from '@nestjs/common';

// nanoid v5 is ESM-only and is not transformed by ts-jest; stub it for unit tests.
jest.mock('nanoid', () => ({
  customAlphabet: (alphabet: string, size: number) => () =>
    alphabet.slice(0, 1).repeat(size),
}));

import { SchedulingService } from '../src/modules/scheduling/scheduling.service';
import type { PrismaService } from '../src/common/prisma/prisma.service';
import type { EmailService } from '../src/modules/email/email.service';
import type { NotificationsService } from '../src/modules/notifications/notifications.service';
import type { AuditService } from '../src/modules/audit/audit.service';
import type { JobLockService } from '../src/common/jobs/job-lock.service';

function createHarness() {
  const tx = {
    $queryRaw: jest.fn().mockResolvedValue([{ pg_advisory_xact_lock: null }]),
    viewing: {
      findFirst: jest.fn().mockResolvedValue({ id: 'existing-viewing' }),
      create: jest.fn(),
      update: jest.fn(),
    },
    viewingReminder: { createMany: jest.fn(), deleteMany: jest.fn() },
    lead: { update: jest.fn() },
    leadAssignment: { findFirst: jest.fn(), update: jest.fn(), create: jest.fn() },
    followUpSequence: { findUnique: jest.fn() },
    followUpMessage: { updateMany: jest.fn() },
    leadStatusHistory: { create: jest.fn() },
  };
  const prisma = {
    lead: {
      findFirst: jest.fn().mockResolvedValue({
        id: 'lead-1',
        firstName: 'Aisha',
        lastName: 'Khan',
        email: 'aisha@example.com',
        status: 'QUALIFIED',
        assignedToId: 'agent-1',
        assignedAt: null,
      }),
    },
    property: {
      findFirst: jest.fn().mockResolvedValue({
        id: 'property-1',
        title: 'Marina Home',
        community: 'Dubai Marina',
        status: 'AVAILABLE',
        lastConfirmedAt: new Date(),
        priceMinor: BigInt(100_000_00),
      }),
    },
    agency: {
      findUnique: jest.fn().mockResolvedValue({
        id: 'agency-1',
        name: 'Agency',
        timezone: 'Asia/Dubai',
      }),
    },
    agencySettings: {
      findUnique: jest.fn().mockResolvedValue({ viewingDurationMinutes: 45 }),
    },
    agencyMember: {
      findFirst: jest.fn().mockResolvedValue({ userId: 'agent-1' }),
    },
    viewing: {
      findFirst: jest.fn().mockResolvedValue({
        id: 'viewing-1',
        agencyId: 'agency-1',
        agentId: 'agent-1',
        leadId: 'lead-1',
        startsAt: new Date(),
      }),
    },
    viewingReminder: {
      findMany: jest.fn().mockResolvedValue([]),
      update: jest.fn(),
    },
    $transaction: jest.fn(async (callback: (client: typeof tx) => Promise<unknown>) =>
      callback(tx),
    ),
  };

  const email = { send: jest.fn() };
  const notifications = { create: jest.fn() };
  const jobLocks = {
    runExclusive: jest.fn(
      async (_key: string, _ttlMs: number, task: () => Promise<unknown>) => ({
        acquired: true,
        result: await task(),
      }),
    ),
  };

  const service = new SchedulingService(
    prisma as unknown as PrismaService,
    email as unknown as EmailService,
    notifications as unknown as NotificationsService,
    { log: jest.fn() } as unknown as AuditService,
    jobLocks as unknown as JobLockService,
  );

  return { service, prisma, tx, email, notifications, jobLocks };
}

const FUTURE_START = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

describe('SchedulingService booking conflict protection', () => {
  it('checks conflicts inside the transaction after taking the agent advisory lock', async () => {
    const { service, prisma, tx } = createHarness();

    await expect(
      service.book({
        agencyId: 'agency-1',
        leadId: 'lead-1',
        propertyId: 'property-1',
        agentId: 'agent-1',
        startsAt: FUTURE_START,
      }),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(tx.$queryRaw).toHaveBeenCalledTimes(1);
    const lockOrder = tx.$queryRaw.mock.invocationCallOrder[0];
    const conflictOrder = tx.viewing.findFirst.mock.invocationCallOrder[0];
    expect(lockOrder).toBeLessThan(conflictOrder);
    expect(tx.viewing.create).not.toHaveBeenCalled();
  });

  it('rejects an agent who is not an active member of the agency', async () => {
    const { service, prisma } = createHarness();
    prisma.agencyMember.findFirst.mockResolvedValue(null);

    await expect(
      service.book({
        agencyId: 'agency-1',
        leadId: 'lead-1',
        propertyId: 'property-1',
        agentId: 'outside-agent',
        startsAt: FUTURE_START,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('checks reschedule conflicts inside the transaction after taking the lock', async () => {
    const { service, tx } = createHarness();

    await expect(
      service.reschedule('agency-1', 'viewing-1', FUTURE_START, 'user-1'),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(tx.$queryRaw).toHaveBeenCalledTimes(1);
    const lockOrder = tx.$queryRaw.mock.invocationCallOrder[0];
    const conflictOrder = tx.viewing.findFirst.mock.invocationCallOrder[0];
    expect(lockOrder).toBeLessThan(conflictOrder);
    expect(tx.viewing.update).not.toHaveBeenCalled();
  });

  it('keeps a reminder pending when its email fails and still processes the next one', async () => {
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const { service, prisma, email, notifications, jobLocks } = createHarness();
    const future = new Date(Date.now() + 60 * 60 * 1000);
    const viewing = {
      id: 'viewing-1',
      agencyId: 'agency-1',
      leadId: 'lead-1',
      agentId: 'agent-1',
      reference: 'VW-ABC123',
      manageToken: 'manage-token',
      startsAt: future,
      status: 'CONFIRMED',
      agency: { name: 'Agency', timezone: 'Asia/Dubai' },
      lead: { id: 'lead-1', firstName: 'Aisha', lastName: 'Khan', email: 'aisha@example.com' },
      property: { title: 'Marina Home' },
      agent: { id: 'agent-1', name: 'Agent' },
    };
    prisma.viewingReminder.findMany.mockResolvedValue([
      { id: 'rem-1', type: 'H24', viewing },
      { id: 'rem-2', type: 'H2', viewing },
    ]);
    email.send
      .mockRejectedValueOnce(new Error('provider down'))
      .mockResolvedValueOnce({ status: 'SENT' });

    const result = await service.sendDueReminders();

    expect(jobLocks.runExclusive).toHaveBeenCalledWith(
      'job:viewing-reminders',
      expect.any(Number),
      expect.any(Function),
    );
    expect(result).toEqual({ processed: 2 });
    expect(prisma.viewingReminder.update).toHaveBeenCalledTimes(1);
    expect(prisma.viewingReminder.update).toHaveBeenCalledWith({
      where: { id: 'rem-2' },
      data: expect.objectContaining({ status: 'SENT' }),
    });
    expect(notifications.create).toHaveBeenCalledTimes(1);
    jest.restoreAllMocks();
  });
});
